import type { BlogCategory, BlogCover } from "@/types";

export const BLOG_CATEGORIES = [
  "Next.js & React",
  "Identity & Security",
  "Backend & Infrastructure",
  "AI & Data",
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
  "components",
  "design-system",
  "performance",
  "permissions",
  "cookies",
  "api",
  "containers",
  "decision-trees",
  "rtl",
  "accessibility",
  "balancing",
  "circuit",
  "rate-limit",
  "cache",
  "streams",
  "webhooks",
  "transactions",
  "graph",
  "testing",
  "pipeline",
] as const satisfies readonly BlogCover[];

/** Articles per page on /blog. */
export const BLOG_PAGE_SIZE = 9;

export const BLOG_INTRO = {
  title: "Notes on building secure, scalable web applications",
  description:
    "Practical articles on Next.js and React, identity and access management, APIs and containers, applied machine learning and accessible, multilingual interfaces.",
} as const;
