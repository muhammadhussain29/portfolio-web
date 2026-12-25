import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import type { Post, PostMeta } from "@/types";
import { parseFrontmatter, type Frontmatter } from "./frontmatter";
import { estimateReading, renderMarkdown } from "./markdown";
import { normalise, type ArticleIndex } from "./search";

/**
 * Articles live in src/content/blog/<slug>.md. The file name is the slug.
 *
 * Both loaders are `use cache` functions, so every blog route is prerendered at
 * build time. Content only changes with a deploy; `max` keeps any background
 * revalidation rare (the files are traced into the server output via
 * `outputFileTracingIncludes` in next.config.ts).
 */
const BLOG_DIR = path.join(process.cwd(), "src", "content", "blog");
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function toMeta(slug: string, frontmatter: Frontmatter, body: string): PostMeta {
  const reading = estimateReading(body);
  return {
    slug,
    title: frontmatter.title,
    subtitle: frontmatter.subtitle,
    description: frontmatter.description,
    publishedAt: frontmatter.publishedAt,
    ...(frontmatter.updatedAt ? { updatedAt: frontmatter.updatedAt } : {}),
    category: frontmatter.category,
    tags: frontmatter.tags,
    featured: frontmatter.featured,
    cover: frontmatter.cover,
    ...(frontmatter.coverImage && frontmatter.coverAlt && frontmatter.coverWidth && frontmatter.coverHeight
      ? {
          coverImage: {
            src: frontmatter.coverImage,
            alt: frontmatter.coverAlt,
            width: frontmatter.coverWidth,
            height: frontmatter.coverHeight,
          },
        }
      : {}),
    readingMinutes: reading.minutes,
    wordCount: reading.words,
  };
}

async function readSource(slug: string) {
  const file = `${slug}.md`;
  const source = await readFile(path.join(BLOG_DIR, file), "utf8");
  return { file, ...parseFrontmatter(source, file) };
}

/** Published posts, newest first (ties broken by title for stable order). */
export async function getAllPosts(): Promise<PostMeta[]> {
  "use cache";
  cacheLife("max");

  const files = (await readdir(BLOG_DIR)).filter((file) => file.endsWith(".md")).sort();
  const posts: PostMeta[] = [];

  for (const file of files) {
    const slug = file.slice(0, -3);
    if (!SLUG_PATTERN.test(slug)) {
      throw new Error(`[blog] ${file}: file names must be lowercase-kebab-case slugs`);
    }
    const { frontmatter, body } = await readSource(slug);
    if (frontmatter.draft) continue;
    posts.push(toMeta(slug, frontmatter, body));
  }

  return posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.title.localeCompare(b.title));
}

export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("max");

  // The slug is only ever used as a file name after this allow-list check.
  if (!SLUG_PATTERN.test(slug)) return null;

  const published = await getAllPosts();
  if (!published.some((post) => post.slug === slug)) return null;

  const { file, frontmatter, body } = await readSource(slug);
  const { html, headings } = await renderMarkdown(body, file);
  return { ...toMeta(slug, frontmatter, body), html, headings };
}

/** Search index of the published articles: headings plus each distinct word once. */
export async function getArticleIndex(): Promise<ArticleIndex> {
  "use cache";
  cacheLife("max");

  const index: ArticleIndex = {};
  for (const { slug } of await getAllPosts()) {
    const { body } = await readSource(slug);
    const prose = body.replace(/^```.*$/gm, "");
    index[slug] = {
      headings: [...prose.matchAll(/^#{2,3}\s+(.+)$/gm)].map(([, text]) => text.replace(/[`*]/g, "").trim()),
      words: [...new Set(normalise(prose).split(" "))].filter((word) => word.length > 1).join(" "),
    };
  }
  return index;
}
