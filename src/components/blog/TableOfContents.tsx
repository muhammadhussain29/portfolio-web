"use client";

import { useEffect, useState } from "react";
import type { PostHeading } from "@/types";
import { cn } from "@/utils/cn";

/** "On this page" navigation with the current section highlighted. */
export function TableOfContents({ headings }: { headings: PostHeading[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const elements = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((element): element is HTMLElement => element !== null);
    if (elements.length === 0) return;

    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        // The topmost visible heading wins; otherwise keep the last one passed.
        const first = elements.find((element) => visible.has(element.id));
        if (first) {
          setActive(first.id);
        } else {
          const passed = elements.filter((element) => element.getBoundingClientRect().top < 120);
          setActive(passed.at(-1)?.id ?? null);
        }
      },
      { rootMargin: "-96px 0px -60% 0px" },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [headings]);

  return (
    <nav aria-labelledby="toc-title">
      <h2 id="toc-title" className="text-sm font-semibold text-foreground">
        On this page
      </h2>
      <ol className="mt-4 space-y-1 border-l border-border text-sm">
        {headings.map((heading) => (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              aria-current={active === heading.id ? "location" : undefined}
              className={cn(
                "-ml-px block border-l py-1.5 leading-snug transition-colors duration-200",
                heading.depth === 3 ? "pl-7" : "pl-4",
                active === heading.id
                  ? "border-accent font-medium text-foreground"
                  : "border-transparent text-muted hover:border-border-strong hover:text-foreground",
              )}
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
