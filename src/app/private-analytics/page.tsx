import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/layout/BrandMark";
import { AnalyticsGate } from "@/components/analytics/AnalyticsGate";
import { Container } from "@/components/ui/Container";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PROJECTS } from "@/data/projects";
import { getAllPosts } from "@/lib/blog/posts";

/**
 * Not linked from anywhere and left out of the sitemap. It isn't listed in
 * robots.txt either: that file is public, and a blocked crawler would never see
 * the noindex below. next.config.ts sends the same rule as a header.
 */
export const metadata: Metadata = {
  title: { absolute: "Private page" },
  description: null,
  keywords: null,
  alternates: null,
  openGraph: null,
  twitter: null,
  robots: { index: false, follow: false, noarchive: true, nosnippet: true, googleBot: { index: false, follow: false } },
};

export default async function PrivateAnalyticsPage() {
  const posts = await getAllPosts();
  const titles = {
    projects: Object.fromEntries(PROJECTS.map((project) => [`/projects/${project.slug}`, project.name])),
    posts: Object.fromEntries(posts.map((post) => [`/blog/${post.slug}`, post.title])),
  };

  return (
    <>
      <header className="border-b border-border">
        <Container className="flex h-16 items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg text-sm font-medium text-foreground">
            <BrandMark />
            Back to the site
          </Link>
          <ThemeToggle />
        </Container>
      </header>
      <main id="main" className="flex-1">
        <AnalyticsGate titles={titles} />
      </main>
    </>
  );
}
