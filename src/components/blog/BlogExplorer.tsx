"use client";

import { Search, X } from "lucide-react";
import { useDeferredValue, useId, useMemo, useState } from "react";
import { PostCard, type PostCardData } from "@/components/blog/PostCard";
import { cn } from "@/utils/cn";

interface BlogExplorerProps {
  posts: PostCardData[];
  categories: { name: string; count: number }[];
  tags: { tag: string; count: number }[];
  pageSize: number;
  /** Shown above the explorer; hidden from the grid until a filter is active. */
  featuredSlug?: string;
}

const ALL = "All";

function normalise(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
}

export function BlogExplorer({ posts, categories, tags, pageSize, featuredSlug }: BlogExplorerProps) {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL);
  const [tag, setTag] = useState<string | null>(null);
  const [visible, setVisible] = useState(pageSize);
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const terms = normalise(deferredQuery).split(/\s+/).filter(Boolean);
    return posts.filter((post) => {
      if (category !== ALL && post.category !== category) return false;
      if (tag && !post.tags.includes(tag)) return false;
      if (terms.length === 0) return true;
      const haystack = normalise([post.title, post.description, post.category, ...post.tags].join(" "));
      return terms.every((term) => haystack.includes(term));
    });
  }, [posts, category, tag, deferredQuery]);

  const hasFilters = query !== "" || category !== ALL || tag !== null;
  const listed = hasFilters ? filtered : filtered.filter((post) => post.slug !== featuredSlug);
  const shown = listed.slice(0, visible);

  const reset = () => {
    setQuery("");
    setCategory(ALL);
    setTag(null);
    setVisible(pageSize);
  };

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-[background-color,color,border-color] duration-200 focus-visible:ring-4 focus-visible:ring-accent-soft focus-visible:outline-none",
      active
        ? "border-foreground bg-foreground text-background"
        : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground",
    );

  return (
    <div>
      <div className="flex flex-col gap-5">
        <div className="relative max-w-xl">
          <label htmlFor={searchId} className="sr-only">
            Search articles
          </label>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setVisible(pageSize);
            }}
            placeholder="Search by title, topic or tag"
            autoComplete="off"
            className="h-12 w-full rounded-full border border-border bg-surface pr-11 pl-11 text-[0.95rem] text-foreground placeholder:text-muted transition-[border-color,box-shadow] hover:border-border-strong focus:border-accent/60 focus:ring-4 focus:ring-accent-soft focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-3 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
            >
              <X aria-hidden className="size-4" />
              <span className="sr-only">Clear search</span>
            </button>
          ) : null}
        </div>

        <div role="group" aria-label="Filter by category" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
          {[{ name: ALL, count: posts.length }, ...categories].map((item) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={category === item.name}
              onClick={() => {
                setCategory(item.name);
                setVisible(pageSize);
              }}
              className={chip(category === item.name)}
            >
              {item.name}
              <span className={cn("font-mono text-xs", category === item.name ? "opacity-70" : "text-muted")}>
                {item.count}
              </span>
            </button>
          ))}
        </div>

        <div role="group" aria-label="Filter by tag" className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm text-muted">Tags</span>
          {tags.map(({ tag: name }) => (
            <button
              key={name}
              type="button"
              aria-pressed={tag === name}
              onClick={() => {
                setTag((current) => (current === name ? null : name));
                setVisible(pageSize);
              }}
              className={cn(
                "min-h-6 rounded-full border px-2.5 py-1 font-mono pointer-coarse:min-h-9 pointer-coarse:px-3.5 text-[0.72rem] leading-none transition-colors duration-200 focus-visible:ring-4 focus-visible:ring-accent-soft focus-visible:outline-none",
                tag === name
                  ? "border-accent/40 bg-accent-soft text-accent"
                  : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
              )}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between gap-4 border-b border-border pb-4">
        <p aria-live="polite" className="text-sm text-muted">
          {filtered.length === posts.length
            ? `${posts.length} ${posts.length === 1 ? "article" : "articles"}`
            : `${filtered.length} of ${posts.length} articles`}
        </p>
        {hasFilters ? (
          <button
            type="button"
            onClick={reset}
            className="min-h-6 text-sm font-medium text-foreground underline-offset-4 pointer-coarse:min-h-9 hover:text-accent hover:underline"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {shown.length > 0 ? (
        <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {shown.map((post) => (
            <li key={post.slug}>
              <PostCard post={post} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 flex flex-col items-start gap-4 rounded-3xl border border-dashed border-border-strong px-6 py-12 sm:items-center sm:text-center">
          <p className="text-lg font-semibold tracking-tight text-foreground">No articles match those filters</p>
          <p className="max-w-md text-sm leading-relaxed text-muted">
            Try a broader search term or another category. Every article is listed when no filter is active.
          </p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-10 items-center rounded-full bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Show all articles
          </button>
        </div>
      )}

      {listed.length > visible ? (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => setVisible((count) => count + pageSize)}
            className="inline-flex h-11 items-center rounded-full border border-border bg-surface px-5 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-muted"
          >
            Load more articles
            <span className="ml-2 font-mono text-xs text-muted">{listed.length - visible} left</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
