import type { BlogCategory, BlogCover } from "@/types";

export const BLOG_CATEGORIES = [
  "Next.js & React",
  "Identity & Security",
  "Engineering Practice",
  "Developer Tooling",
] as const satisfies readonly BlogCategory[];

export const BLOG_COVERS = [
  "architecture",
  "identity",
  "keycloak",
  "auth-flow",
  "enterprise",
  "ai-tooling",
] as const satisfies readonly BlogCover[];

/** Articles shown before "Load more" on /blog. */
export const BLOG_PAGE_SIZE = 6;

export const BLOG_INTRO = {
  title: "Notes on building secure, scalable web applications",
  description:
    "Practical articles on Next.js architecture, identity and access management, authentication workflows and the engineering habits behind maintainable frontends.",
} as const;
