import { ChevronLeft, ChevronRight } from "lucide-react";
import type { MouseEvent } from "react";
import { cn } from "@/utils/cn";

interface PaginationProps {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
  /** Called for a plain click; new-tab clicks follow the link as usual. */
  onNavigate: (page: number) => void;
  label: string;
}

/** Page numbers to show; `null` marks a gap. */
export function pageItems(page: number, pageCount: number): (number | null)[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const wanted = [1, page - 1, page, page + 1, pageCount].filter((n) => n >= 1 && n <= pageCount);
  const items: (number | null)[] = [];
  for (const n of [...new Set(wanted)]) {
    const last = items.at(-1);
    if (typeof last === "number" && n - last === 2) items.push(n - 1);
    else if (typeof last === "number" && n - last > 2) items.push(null);
    items.push(n);
  }
  return items;
}

const base =
  "inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-medium pointer-coarse:h-11 pointer-coarse:min-w-11 transition-[background-color,color,border-color] duration-200 focus-visible:ring-4 focus-visible:ring-accent-soft focus-visible:outline-none";
const idle = "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground";

export function Pagination({ page, pageCount, hrefFor, onNavigate, label }: PaginationProps) {
  if (pageCount < 2) return null;

  const link = (target: number) => ({
    href: hrefFor(target),
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      if (target !== page) onNavigate(target);
    },
  });

  const step = (target: number, text: string, icon: "left" | "right") => {
    const content = (
      <>
        {icon === "left" ? <ChevronLeft aria-hidden className="size-4" /> : null}
        <span className="sr-only sm:not-sr-only">{text}</span>
        {icon === "right" ? <ChevronRight aria-hidden className="size-4" /> : null}
      </>
    );
    return target < 1 || target > pageCount ? (
      <span aria-hidden className={cn(base, "border-border text-muted opacity-45")}>
        {content}
      </span>
    ) : (
      <a {...link(target)} rel={icon === "left" ? "prev" : "next"} className={cn(base, idle)}>
        {content}
      </a>
    );
  };

  return (
    <nav aria-label={label} className="mt-12 flex justify-center">
      <ul className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        <li>{step(page - 1, "Previous", "left")}</li>
        {pageItems(page, pageCount).map((item, index) => (
          <li key={item ?? `gap-${index}`}>
            {item === null ? (
              <span className="px-1 text-muted">…</span>
            ) : (
              <a
                {...link(item)}
                aria-current={item === page ? "page" : undefined}
                className={cn(base, "font-mono", item === page ? "border-foreground bg-foreground text-background" : idle)}
              >
                <span className="sr-only">Page </span>
                {item}
              </a>
            )}
          </li>
        ))}
        <li>{step(page + 1, "Next", "right")}</li>
      </ul>
    </nav>
  );
}
