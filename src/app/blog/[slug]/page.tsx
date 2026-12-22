import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ScrollAnimations } from "@/components/motion/ScrollAnimations";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { BlogCover } from "@/components/blog/BlogCover";
import { PostCard } from "@/components/blog/PostCard";
import { ArticleEnhancements } from "@/components/blog/ArticleEnhancements";
import { TableOfContents } from "@/components/blog/TableOfContents";
import { ShareButtons } from "@/components/blog/ShareButtons";
import { JsonLd } from "@/components/seo/JsonLd";
import { PROFILE } from "@/data/profile";
import { getAllPosts, getPost } from "@/lib/blog/posts";
import { formatDate, getAdjacentPosts, getRelatedPosts } from "@/lib/blog/utils";
import { PERSON_ID, WEBSITE_ID, absoluteUrl, jsonLdGraph, pageMetadata, personSchema } from "@/lib/seo";
import { delay } from "@/utils/style";

export async function generateStaticParams() {
  return (await getAllPosts()).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Article not found", robots: { index: false, follow: true } };

  return pageMetadata({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
    type: "article",
    hasOwnImage: true,
    keywords: post.tags,
    article: {
      publishedTime: post.publishedAt,
      ...(post.updatedAt ? { modifiedTime: post.updatedAt } : {}),
      tags: post.tags,
      section: post.category,
    },
  });
}

const ARTICLE_ID = "article-body";

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const [post, posts] = await Promise.all([getPost(slug), getAllPosts()]);
  if (!post) notFound();

  const related = getRelatedPosts(posts, post.slug).map((item) => ({
    ...item,
    date: formatDate(item.publishedAt, "short"),
  }));
  const { newer, older } = getAdjacentPosts(posts, post.slug);
  const path = `/blog/${post.slug}`;
  const hasToc = post.headings.length >= 3;

  return (
    <>
      <Navbar active="blog" />
      <ArticleEnhancements articleId={ARTICLE_ID} />
      <main id="main" className="flex-1">
        <article aria-labelledby="post-title">
          <header className="relative isolate overflow-hidden pt-32 pb-10 sm:pt-40 sm:pb-12">
            <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
              <div className="bg-grid absolute inset-0" />
              <div className="glow absolute -top-24 left-1/2 h-[30rem] w-[min(56rem,100%)] -translate-x-1/2 opacity-60" />
            </div>
            <Container>
              <Breadcrumbs
                className="motion-rise"
                items={[
                  { name: "Home", path: "/" },
                  { name: "Blog", path: "/blog" },
                  { name: post.title, path },
                ]}
              />
              <div className={hasToc ? "mt-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-12 xl:gap-16" : "mt-10"}>
                <div className="mx-auto w-full max-w-[44rem]">
                  <p className="motion-rise text-sm font-medium text-accent" style={delay(40)}>
                    {post.category}
                  </p>
                  <h1
                    id="post-title"
                    className="motion-rise mt-4 text-balance text-[2.25rem] leading-[1.08] font-semibold tracking-[-0.03em] text-foreground sm:text-5xl lg:text-[3.4rem]"
                    style={delay(80)}
                  >
                    {post.title}
                  </h1>
                  <p className="motion-rise mt-5 text-pretty text-lg leading-relaxed text-muted sm:text-xl" style={delay(140)}>
                    {post.subtitle}
                  </p>
                  <div
                    className="motion-rise mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-y border-border py-5"
                    style={delay(200)}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden
                        className="inline-flex size-10 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background"
                      >
                        MH
                      </span>
                      <div className="text-sm">
                        <p className="font-medium text-foreground">
                          <Link href="/#about" rel="author" className="hover:text-accent">
                            {PROFILE.name}
                          </Link>
                        </p>
                        <p className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-muted">
                          <span>
                            Published <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
                          </span>
                          {post.updatedAt && post.updatedAt !== post.publishedAt ? (
                            <span className="border-l border-border pl-2.5">
                              Updated <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time>
                            </span>
                          ) : null}
                          <span className="border-l border-border pl-2.5">{post.readingMinutes} min read</span>
                        </p>
                      </div>
                    </div>
                    <ShareButtons title={post.title} path={path} />
                  </div>
                  <div className="motion-rise mt-10" style={delay(260)}>
                    <BlogCover post={post} size="hero" priority className="h-56 sm:h-72" />
                  </div>
                </div>
              </div>
            </Container>
          </header>

          <Container className="pb-16">
            <div
              className={
                hasToc
                  ? "grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-12 xl:gap-16"
                  : "grid grid-cols-1"
              }
            >
              <div className="min-w-0">
                {hasToc ? (
                  <details className="mb-10 rounded-2xl border border-border bg-surface p-5 lg:hidden">
                    <summary className="cursor-pointer text-sm font-semibold text-foreground">On this page</summary>
                    <ol className="mt-3 space-y-2 text-sm">
                      {post.headings.map((heading) => (
                        <li key={heading.id} className={heading.depth === 3 ? "pl-4" : undefined}>
                          <a href={`#${heading.id}`} className="text-muted hover:text-foreground">
                            {heading.text}
                          </a>
                        </li>
                      ))}
                    </ol>
                  </details>
                ) : null}
                <div
                  id={ARTICLE_ID}
                  className="prose-article mx-auto max-w-[44rem]"
                  dangerouslySetInnerHTML={{ __html: post.html }}
                />

                <footer className="mx-auto mt-14 max-w-[44rem] border-t border-border pt-8">
                  <h2 className="sr-only">Article details</h2>
                  <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
                    {post.tags.map((tag) => (
                      <li key={tag}>
                        <Badge>{tag}</Badge>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                    <p className="text-sm font-medium text-foreground">Share this article</p>
                    <ShareButtons title={post.title} path={path} />
                  </div>
                  <div className="mt-10 rounded-3xl border border-border bg-surface p-6 sm:p-8">
                    <p className="text-sm text-muted">Written by</p>
                    <p className="mt-1 text-lg font-semibold tracking-tight text-foreground">{PROFILE.name}</p>
                    <p className="mt-2 leading-relaxed text-muted">
                      {PROFILE.currentTitle} at {PROFILE.currentCompany}, building web applications with Next.js, React
                      and TypeScript.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <ButtonLink href="/contact" size="sm">
                        Get in touch
                        <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
                      </ButtonLink>
                      <ButtonLink href="/projects" size="sm" variant="secondary">
                        See my projects
                      </ButtonLink>
                    </div>
                  </div>
                </footer>
              </div>
              {hasToc ? (
                <aside className="hidden lg:block">
                  <div className="sticky top-28">
                    <TableOfContents headings={post.headings} />
                  </div>
                </aside>
              ) : null}
            </div>
          </Container>
        </article>

        {newer || older ? (
          <nav aria-label="More articles" className="border-t border-border">
            <Container className="grid grid-cols-1 gap-4 py-10 sm:grid-cols-2">
              {newer ? (
                <Link
                  href={`/blog/${newer.slug}`}
                  className="group rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-border-strong"
                >
                  <span className="flex items-center gap-1.5 text-sm text-muted">
                    <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-1" />
                    Newer article
                  </span>
                  <span className="mt-2 block font-medium text-foreground">{newer.title}</span>
                </Link>
              ) : (
                <span className="hidden sm:block" />
              )}
              {older ? (
                <Link
                  href={`/blog/${older.slug}`}
                  className="group rounded-2xl border border-border bg-surface p-5 text-right transition-colors hover:border-border-strong"
                >
                  <span className="flex items-center justify-end gap-1.5 text-sm text-muted">
                    Older article
                    <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                  <span className="mt-2 block font-medium text-foreground">{older.title}</span>
                </Link>
              ) : null}
            </Container>
          </nav>
        ) : null}

        {related.length > 0 ? (
          <section aria-labelledby="related-title" className="border-t border-border bg-surface-muted/40 py-16 sm:py-20">
            <Container>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 id="related-title" className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Related articles
                </h2>
                <Link
                  href="/blog"
                  className="group inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-4 hover:underline"
                >
                  <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-1" />
                  Back to the blog
                </Link>
              </div>
              <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                {related.map((item) => (
                  <li key={item.slug}>
                    <PostCard post={item} />
                  </li>
                ))}
              </ul>
            </Container>
          </section>
        ) : null}
      </main>
      <Footer />
      <ScrollAnimations />
      <JsonLd
        data={jsonLdGraph(
          {
            "@type": "BlogPosting",
            "@id": absoluteUrl(`${path}#article`),
            headline: post.title,
            alternativeHeadline: post.subtitle,
            description: post.description,
            datePublished: post.publishedAt,
            dateModified: post.updatedAt ?? post.publishedAt,
            author: { "@id": PERSON_ID },
            publisher: { "@id": PERSON_ID },
            isPartOf: { "@id": WEBSITE_ID },
            mainEntityOfPage: absoluteUrl(path),
            url: absoluteUrl(path),
            image: absoluteUrl(`${path}/opengraph-image`),
            articleSection: post.category,
            keywords: post.tags.join(", "),
            wordCount: post.wordCount,
            inLanguage: "en",
          },
          personSchema(),
        )}
      />
    </>
  );
}
