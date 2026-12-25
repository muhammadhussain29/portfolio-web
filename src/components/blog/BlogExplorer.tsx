"use client";

import { Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { PostCard, type PostCardData } from "@/components/blog/PostCard";
import { Pagination } from "@/components/ui/Pagination";
import { matchPost, normalise, searchTerms, type ArticleIndex } from "@/lib/blog/search";
import { cn } from "@/utils/cn";

interface BlogExplorerProps {
  posts: PostCardData[];
  categories: { name: string; count: number }[];
  /** All tags, most used first. */
  tags: { tag: string; count: number }[];
  pageSize: number;
  /** Shown on the first page while no filter is active, and left out of the list there. */
  featured?: { slug: string; card: ReactNode };
}

const PATH = "/blog";
const TAGS_SHOWN = 12;
const URL_DELAY_MS = 250;

/** "Next.js & React" → "next-js-react", for readable URLs. */
const toParam = (name: string) => normalise(name).replace(/ /g, "-");

interface Filters {
  q: string;
  category: string | null;
  tag: string | null;
  page: number;
}

function toHref({ q, category, tag, page }: Filters): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", toParam(category));
  if (tag) params.set("tag", toParam(tag));
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `${PATH}?${search}` : PATH;
}

/**
 * Search, filters and pages all live in the URL, so a view can be shared and
 * back/forward work. The first page is also the prerendered fallback.
 */
export function BlogExplorer(props: BlogExplorerProps) {
  return (
    <Suspense fallback={<ExplorerView {...props} search="" />}>
      <ExplorerFromUrl {...props} />
    </Suspense>
  );
}

function ExplorerFromUrl(props: BlogExplorerProps) {
  return <ExplorerView {...props} search={useSearchParams().toString()} />;
}

function ExplorerView({ posts, categories, tags, pageSize, featured, search }: BlogExplorerProps & { search: string }) {
  const searchId = useId();
  const resultsRef = useRef<HTMLDivElement>(null);
  const moveToResults = useRef(false);

  const url = useMemo(() => {
    const params = new URLSearchParams(search);
    const page = Number(params.get("page"));
    return {
      q: (params.get("q") ?? "").slice(0, 100),
      category: categories.find(({ name }) => toParam(name) === params.get("category"))?.name ?? null,
      tag: tags.find(({ tag }) => toParam(tag) === params.get("tag"))?.tag ?? null,
      page: Number.isInteger(page) && page > 0 ? page : 1,
    };
  }, [search, categories, tags]);

  // The box updates at once and the URL follows. `written` tells our own URL updates
  // apart from back/forward or a link, which replace what is in the box.
  const [text, setText] = useState(url.q);
  const [written, setWritten] = useState<string | null>(null);
  const [seen, setSeen] = useState(url.q);
  if (url.q !== seen) {
    setSeen(url.q);
    if (url.q !== written) {
      setText(url.q);
      setWritten(null);
    }
  }

  const query = text.trim();
  useEffect(() => {
    if (query === url.q) return;
    const write = () => {
      if (window.location.pathname !== PATH) return;
      setWritten(query);
      window.history.replaceState(null, "", toHref({ ...url, q: query, page: 1 }));
    };
    const timer = setTimeout(write, URL_DELAY_MS);
    // Write before a link is followed: a later update would cancel that navigation.
    const beforeLink = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("a")) return;
      clearTimeout(timer);
      write();
    };
    document.addEventListener("click", beforeLink, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", beforeLink, true);
    };
  }, [query, url]);

  const [articles, setArticles] = useState<ArticleIndex>();
  const loading = useRef(false);
  const loadArticles = useCallback(() => {
    if (loading.current) return;
    loading.current = true;
    fetch("/api/blog-index")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((index: ArticleIndex) => setArticles(index))
      .catch(() => {
        // Titles, descriptions and tags still work; the next focus tries again.
        loading.current = false;
      });
  }, []);
  useEffect(() => {
    if (query) loadArticles();
  }, [query, loadArticles]);

  const deferredQuery = useDeferredValue(query);
  const terms = useMemo(() => searchTerms(deferredQuery), [deferredQuery]);
  const results = useMemo(() => {
    const matching = posts.filter(
      (post) => (!url.category || post.category === url.category) && (!url.tag || post.tags.includes(url.tag)),
    );
    if (terms.length === 0) return matching.map((post) => ({ post, note: undefined }));
    return matching
      .flatMap((post) => {
        const hit = matchPost(post, articles?.[post.slug], terms);
        return hit ? [{ post, ...hit }] : [];
      })
      .sort((a, b) => b.score - a.score);
  }, [posts, url.category, url.tag, terms, articles]);

  const hasFilters = query !== "" || url.category !== null || url.tag !== null;
  const listed = hasFilters ? results : results.filter(({ post }) => post.slug !== featured?.slug);
  const pageCount = Math.max(1, Math.ceil(listed.length / pageSize));
  const page = Math.min(query === url.q ? url.page : 1, pageCount);
  const shown = listed.slice((page - 1) * pageSize, page * pageSize);

  const update = (change: Partial<Filters>) => {
    const next: Filters = { q: query, category: url.category, tag: url.tag, page: 1, ...change };
    setText(next.q);
    setWritten(next.q);
    window.history.pushState(null, "", toHref(next));
  };
  const reset = () => update({ q: "", category: null, tag: null });

  // Runs once the new page is on screen, when the featured article above has gone.
  useEffect(() => {
    if (!moveToResults.current) return;
    moveToResults.current = false;
    resultsRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    resultsRef.current?.focus({ preventScroll: true });
  }, [page]);

  const top = tags.slice(0, TAGS_SHOWN);
  const active = url.tag && !top.some(({ tag }) => tag === url.tag) ? tags.filter(({ tag }) => tag === url.tag) : [];

  const chip = (selected: boolean) =>
    cn(
      "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-[background-color,color,border-color] duration-200 focus-visible:ring-4 focus-visible:ring-accent-soft focus-visible:outline-none",
      selected
        ? "border-foreground bg-foreground text-background"
        : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground",
    );

  return (
    <div>
      <div className="flex flex-col gap-5">
        <search className="relative block max-w-2xl">
          <label htmlFor={searchId} className="sr-only">
            Search articles
          </label>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted" />
          <input
            id={searchId}
            type="search"
            value={text}
            maxLength={100}
            onFocus={loadArticles}
            onChange={(event) => setText(event.target.value)}
            placeholder="Search all articles"
            autoComplete="off"
            enterKeyHint="search"
            className="h-14 w-full scroll-mt-28 rounded-full border border-border-strong bg-surface pr-13 pl-13 text-base text-foreground card-shadow placeholder:text-muted transition-[border-color,box-shadow] hover:border-muted focus:border-accent/60 focus:ring-4 focus:ring-accent-soft focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {text ? (
            <button
              type="button"
              onClick={() => {
                update({ q: "" });
                document.getElementById(searchId)?.focus();
              }}
              className="absolute top-1/2 right-3 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
            >
              <X aria-hidden className="size-4" />
              <span className="sr-only">Clear search</span>
            </button>
          ) : null}
        </search>

        <div role="group" aria-label="Filter by category" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
          {[{ name: null, count: posts.length }, ...categories].map((item) => (
            <button
              key={item.name ?? "all"}
              type="button"
              aria-pressed={url.category === item.name}
              onClick={() => update({ category: item.name })}
              className={chip(url.category === item.name)}
            >
              {item.name ?? "All"}
              <span className={cn("font-mono text-xs", url.category === item.name ? "opacity-70" : "text-muted")}>
                {item.count}
              </span>
            </button>
          ))}
        </div>

        <div role="group" aria-label="Filter by tag" className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm text-muted">Tags</span>
          {[...top, ...active].map(({ tag: name }) => (
            <button
              key={name}
              type="button"
              aria-pressed={url.tag === name}
              onClick={() => update({ tag: url.tag === name ? null : name })}
              className={cn(
                "min-h-6 rounded-full border px-2.5 py-1 font-mono pointer-coarse:min-h-9 pointer-coarse:px-3.5 text-[0.72rem] leading-none transition-colors duration-200 focus-visible:ring-4 focus-visible:ring-accent-soft focus-visible:outline-none",
                url.tag === name
                  ? "border-accent/40 bg-accent-soft text-accent"
                  : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
              )}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {featured && !hasFilters && page === 1 ? <div className="mt-10 sm:mt-12">{featured.card}</div> : null}

      <div
        ref={resultsRef}
        tabIndex={-1}
        className="mt-10 flex scroll-mt-28 flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-border pb-4 focus:outline-none sm:mt-12"
      >
        <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {hasFilters ? "Results" : "All articles"}
        </h2>
        <div className="flex items-center gap-4 text-sm">
          <p aria-live="polite" className="text-muted">
            {hasFilters
              ? `${results.length} of ${posts.length} articles`
              : `${posts.length} ${posts.length === 1 ? "article" : "articles"}`}
            {pageCount > 1 ? `, page ${page} of ${pageCount}` : null}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={reset}
              className="min-h-6 font-medium text-foreground underline-offset-4 pointer-coarse:min-h-9 hover:text-accent hover:underline"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {shown.length > 0 ? (
        <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {shown.map(({ post, note }) => (
            <li key={post.slug}>
              <PostCard post={post} terms={terms} note={note} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 flex flex-col items-start gap-4 rounded-3xl border border-dashed border-border-strong px-6 py-12 sm:items-center sm:text-center">
          <p className="text-lg font-semibold tracking-tight text-foreground">
            {query ? <>Nothing found for “{query}”</> : "No articles match those filters"}
          </p>
          <p className="max-w-md text-sm leading-relaxed text-muted">
            Try fewer or shorter words, or remove the category and tag filters.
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

      <Pagination
        label="Article pages"
        page={page}
        pageCount={pageCount}
        hrefFor={(target) => toHref({ q: query, category: url.category, tag: url.tag, page: target })}
        onNavigate={(target) => {
          moveToResults.current = true;
          update({ page: target });
        }}
      />
    </div>
  );
}
