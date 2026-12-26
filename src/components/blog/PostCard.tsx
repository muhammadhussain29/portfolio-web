import Link from "next/link";
import { BlogCover } from "@/components/blog/BlogCover";
import { highlightParts } from "@/lib/blog/search";
import type { PostMeta } from "@/types";
import { cn } from "@/utils/cn";

export type PostCardData = Pick<
  PostMeta,
  "slug" | "title" | "description" | "category" | "tags" | "cover" | "coverImage" | "readingMinutes" | "publishedAt"
> & { date: string };

interface PostCardProps {
  post: PostCardData;
  headingLevel?: "h2" | "h3";
  className?: string;
  /** Search terms to highlight in the title and description. */
  terms?: string[];
  /** Why a search matched, when the card's own text doesn't show it. */
  note?: string;
}

function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  return highlightParts(text, terms).map((part, index) =>
    part.match ? (
      <mark key={index} className="rounded-sm bg-accent-soft text-accent">
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}

/** Article card; the title link is stretched over the whole card. */
export function PostCard({ post, headingLevel = "h3", className, terms = [], note }: PostCardProps) {
  const Heading = headingLevel;
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface p-2 card-shadow transition-[transform,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:-translate-y-1 hover:-translate-y-1.5 hover:border-border-strong",
        className,
      )}
    >
      <BlogCover post={post} className="h-44 sm:h-48" />
      <div className="flex flex-1 flex-col px-4 pt-5 pb-4">
        <p className="text-sm text-muted">
          <span className="font-medium text-accent">{post.category}</span>
        </p>
        <Heading className="mt-2 text-lg leading-snug font-semibold tracking-tight text-balance text-foreground">
          <Link
            href={`/blog/${post.slug}`}
            className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none group-focus-within:underline group-focus-within:underline-offset-4"
          >
            <Highlighted text={post.title} terms={terms} />
          </Link>
        </Heading>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
          <Highlighted text={post.description} terms={terms} />
        </p>
        {note ? <p className="mt-3 text-xs text-accent">{note}</p> : null}
        <p className="mt-auto flex flex-wrap gap-x-3 pt-5 text-xs text-muted">
          <time dateTime={post.publishedAt}>{post.date}</time>
          <span aria-hidden className="text-border-strong">
            /
          </span>
          <span>{post.readingMinutes} min read</span>
        </p>
      </div>
    </article>
  );
}
