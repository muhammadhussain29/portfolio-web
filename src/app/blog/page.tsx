import Link from "next/link";
import { ArrowRight, Rss } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { PageHero } from "@/components/layout/PageHero";
import { ScrollAnimations } from "@/components/motion/ScrollAnimations";
import { Container } from "@/components/ui/Container";
import { Accent } from "@/components/ui/SectionHeading";
import { BlogCover } from "@/components/blog/BlogCover";
import { BlogExplorer } from "@/components/blog/BlogExplorer";
import type { PostCardData } from "@/components/blog/PostCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { BLOG_CATEGORIES, BLOG_INTRO, BLOG_PAGE_SIZE } from "@/data/blog";
import { getAllPosts } from "@/lib/blog/posts";
import { formatDate, getFeaturedPost, uniqueTags } from "@/lib/blog/utils";
import { PERSON_ID, WEBSITE_ID, absoluteUrl, jsonLdGraph, pageMetadata } from "@/lib/seo";
import { delay } from "@/utils/style";

export const metadata = pageMetadata({
  title: "Blog",
  description:
    "Articles by Muhammad Hussain on Next.js architecture, IAM, RBAC, SSO, MFA, Keycloak, secure authentication workflows and modern developer tooling.",
  path: "/blog",
});

export default async function BlogPage() {
  const posts = await getAllPosts();
  const featured = getFeaturedPost(posts);
  const cards: PostCardData[] = posts.map((post) => ({
    slug: post.slug,
    title: post.title,
    description: post.description,
    category: post.category,
    tags: post.tags,
    cover: post.cover,
    ...(post.coverImage ? { coverImage: post.coverImage } : {}),
    readingMinutes: post.readingMinutes,
    publishedAt: post.publishedAt,
    date: formatDate(post.publishedAt, "short"),
  }));
  const categories = BLOG_CATEGORIES.map((name) => ({
    name,
    count: posts.filter((post) => post.category === name).length,
  })).filter((item) => item.count > 0);

  return (
    <>
      <Navbar active="blog" />
      <main id="main" className="flex-1">
        <PageHero
          titleId="blog-title"
          breadcrumbs={[
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
          ]}
          title={
            <>
              Notes on building <Accent>secure, scalable</Accent> web applications
            </>
          }
          description={BLOG_INTRO.description}
          className="pb-10 sm:pb-12"
        />

        <Container className="pb-20 sm:pb-28">
          {featured ? (
            <section aria-labelledby="featured-title" className="motion-rise" style={delay(300)}>
              <h2 id="featured-title" className="sr-only">
                Featured article
              </h2>
              <article className="group relative grid grid-cols-1 gap-2 overflow-hidden rounded-3xl border border-border bg-surface p-2 card-shadow transition-[border-color] duration-500 hover:border-border-strong lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <BlogCover post={featured} size="feature" priority className="h-60 sm:h-72 lg:h-full lg:min-h-[22rem]" />
                <div className="flex flex-col p-5 sm:p-8">
                  <p className="text-sm text-muted">
                    <span className="font-medium text-accent">Featured</span>
                    <span aria-hidden className="mx-2 text-border-strong">
                      /
                    </span>
                    {featured.category}
                  </p>
                  <h3 className="mt-3 text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
                    <Link
                      href={`/blog/${featured.slug}`}
                      className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none group-focus-within:underline group-focus-within:underline-offset-4"
                    >
                      {featured.title}
                    </Link>
                  </h3>
                  <p className="mt-4 leading-relaxed text-muted">{featured.subtitle}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-8">
                    <p className="flex flex-wrap gap-x-3 text-sm text-muted">
                      <time dateTime={featured.publishedAt}>{formatDate(featured.publishedAt)}</time>
                      <span aria-hidden className="text-border-strong">
                        /
                      </span>
                      <span>{featured.readingMinutes} min read</span>
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                      Read article
                      <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </article>
            </section>
          ) : null}

          <section aria-labelledby="all-articles-title" className="mt-16 sm:mt-20">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <h2 id="all-articles-title" className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                All articles
              </h2>
              <a
                href="/rss.xml"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <Rss aria-hidden className="size-4" />
                RSS feed
              </a>
            </div>
            {posts.length > 0 ? (
              <BlogExplorer
                posts={cards}
                categories={categories}
                tags={uniqueTags(posts).slice(0, 12)}
                pageSize={BLOG_PAGE_SIZE}
                {...(featured ? { featuredSlug: featured.slug } : {})}
              />
            ) : (
              <p className="rounded-3xl border border-dashed border-border-strong px-6 py-12 text-center text-muted">
                The first articles are on their way.
              </p>
            )}
          </section>
        </Container>
      </main>
      <Footer />
      <ScrollAnimations />
      <JsonLd
        data={jsonLdGraph({
          "@type": "Blog",
          "@id": absoluteUrl("/blog#blog"),
          url: absoluteUrl("/blog"),
          name: `Blog — ${BLOG_INTRO.title}`,
          description: BLOG_INTRO.description,
          isPartOf: { "@id": WEBSITE_ID },
          author: { "@id": PERSON_ID },
          blogPost: posts.map((post) => ({
            "@type": "BlogPosting",
            "@id": absoluteUrl(`/blog/${post.slug}#article`),
            headline: post.title,
            url: absoluteUrl(`/blog/${post.slug}`),
            datePublished: post.publishedAt,
          })),
        })}
      />
    </>
  );
}
