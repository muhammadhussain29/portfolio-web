import type { PostMeta } from "@/types";

/** Featured article: the newest post flagged `featured`, else the newest post. */
export function getFeaturedPost(posts: PostMeta[]): PostMeta | undefined {
  return posts.find((post) => post.featured) ?? posts[0];
}

/** Same category first, then shared tags; ties keep publication order. */
export function getRelatedPosts(posts: PostMeta[], slug: string, limit = 3): PostMeta[] {
  const current = posts.find((post) => post.slug === slug);
  if (!current) return [];
  const tags = new Set(current.tags.map((tag) => tag.toLowerCase()));

  return posts
    .map((post, index) => ({
      post,
      index,
      score:
        (post.category === current.category ? 10 : 0) +
        post.tags.filter((tag) => tags.has(tag.toLowerCase())).length * 2,
    }))
    .filter(({ post }) => post.slug !== slug)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(({ post }) => post);
}

/** Older/newer neighbours in publication order. */
export function getAdjacentPosts(posts: PostMeta[], slug: string): { newer?: PostMeta; older?: PostMeta } {
  const index = posts.findIndex((post) => post.slug === slug);
  if (index === -1) return {};
  return { newer: posts[index - 1], older: posts[index + 1] };
}

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

const SHORT_DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** Formats a YYYY-MM-DD date deterministically (UTC) for server and client. */
export function formatDate(isoDate: string, style: "long" | "short" = "long"): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return (style === "long" ? DATE_FORMAT : SHORT_DATE_FORMAT).format(date);
}

export function uniqueTags(posts: PostMeta[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const post of posts) for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag, count]) => ({ tag, count }));
}
