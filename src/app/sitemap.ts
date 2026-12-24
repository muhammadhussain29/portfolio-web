import type { MetadataRoute } from "next";
import { PROJECTS } from "@/data/projects";
import { getAllPosts } from "@/lib/blog/posts";
import { absoluteUrl } from "@/lib/seo";

/**
 * Static pages carry no lastModified (no real date to report); articles use
 * their frontmatter dates. URLs are absolute, so set NEXT_PUBLIC_SITE_URL
 * before `next build` in production.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAllPosts();

  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    { url: absoluteUrl("/projects"), changeFrequency: "monthly", priority: 0.9 },
    { url: absoluteUrl("/services"), changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/rbac-playground"), changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/games"), changeFrequency: "yearly", priority: 0.4 },
    { url: absoluteUrl("/games/2048"), changeFrequency: "yearly", priority: 0.4 },
    { url: absoluteUrl("/play"), changeFrequency: "yearly", priority: 0.4 },
    { url: absoluteUrl("/blog"), changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/contact"), changeFrequency: "yearly", priority: 0.7 },
    ...PROJECTS.map((project) => ({
      url: absoluteUrl(`/projects/${project.slug}`),
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
    ...posts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      lastModified: post.updatedAt ?? post.publishedAt,
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
  ];
}
