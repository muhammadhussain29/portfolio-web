import { PROFILE } from "@/data/profile";
import { BLOG_INTRO } from "@/data/blog";
import { getAllPosts } from "@/lib/blog/posts";
import { escapeHtml } from "@/lib/blog/markdown";
import { SITE_CONFIG } from "@/lib/config";
import { absoluteUrl } from "@/lib/seo";

/** RSS 2.0 feed of published articles, generated at build time. */
export async function GET() {
  const posts = await getAllPosts();
  const toRfc822 = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`).toUTCString();

  const items = posts
    .map((post) => {
      const url = absoluteUrl(`/blog/${post.slug}`);
      return [
        "    <item>",
        `      <title>${escapeHtml(post.title)}</title>`,
        `      <link>${escapeHtml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeHtml(url)}</guid>`,
        `      <description>${escapeHtml(post.description)}</description>`,
        `      <pubDate>${toRfc822(post.publishedAt)}</pubDate>`,
        `      <category>${escapeHtml(post.category)}</category>`,
        ...post.tags.map((tag) => `      <category>${escapeHtml(tag)}</category>`),
        `      <author>${escapeHtml(`${PROFILE.email} (${PROFILE.name})`)}</author>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeHtml(`${SITE_CONFIG.name} — Blog`)}</title>
    <link>${escapeHtml(absoluteUrl("/blog"))}</link>
    <description>${escapeHtml(BLOG_INTRO.description)}</description>
    <language>en</language>
    <atom:link href="${escapeHtml(absoluteUrl("/rss.xml"))}" rel="self" type="application/rss+xml" />
${posts[0] ? `    <lastBuildDate>${toRfc822(posts[0].updatedAt ?? posts[0].publishedAt)}</lastBuildDate>\n` : ""}${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
