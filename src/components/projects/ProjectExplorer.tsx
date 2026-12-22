"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SearchX, Search, X } from "lucide-react";
import { useDeferredValue, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { ProjectCard } from "@/components/projects/ProjectCard";
import type { ProjectCategory, ProjectSummary } from "@/types";
import { cn } from "@/utils/cn";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type CategoryFilter = ProjectCategory | "All";

interface ProjectExplorerProps {
  projects: ProjectSummary[];
  categories: { name: ProjectCategory; count: number }[];
  technologies: string[];
}

function normalise(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
}

function searchableText(project: ProjectSummary): string {
  return normalise(
    [
      project.name,
      project.title,
      project.category,
      project.group,
      project.tagline,
      project.description,
      ...project.stack,
      ...project.technologies,
      ...project.tags,
    ].join(" "),
  );
}

export function ProjectExplorer({ projects, categories, technologies }: ProjectExplorerProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [tech, setTech] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);

  const gridRef = useRef<HTMLUListElement>(null);
  const hasAnimated = useRef(false);
  const searchId = useId();

  const index = useMemo(() => projects.map((project) => ({ project, text: searchableText(project) })), [projects]);

  const results = useMemo(() => {
    const terms = normalise(deferredQuery).split(/\s+/).filter(Boolean);
    return index
      .filter(({ project, text }) => {
        if (category !== "All" && project.group !== category) return false;
        if (tech && !project.technologies.includes(tech)) return false;
        return terms.every((term) => text.includes(term));
      })
      .map(({ project }) => project);
  }, [index, deferredQuery, category, tech]);

  const resultKey = results.map((project) => project.slug).join("|");
  const isFiltered = query.trim() !== "" || category !== "All" || tech !== null;

  const clearFilters = () => {
    setQuery("");
    setCategory("All");
    setTech(null);
  };

  // Animate result changes (not the initial server-rendered state).
  useGSAP(
    () => {
      if (!hasAnimated.current) {
        hasAnimated.current = true;
        return;
      }
      const items = gridRef.current?.querySelectorAll<HTMLElement>("[data-explorer-item]");
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (items && items.length > 0 && !reduceMotion) {
        gsap.fromTo(
          items,
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            ease: "power3.out",
            stagger: 0.05,
            overwrite: true,
            clearProps: "opacity,visibility,transform",
          },
        );
      }
      // Page height changed — keep any ScrollTriggers below in sync.
      ScrollTrigger.refresh();
    },
    { dependencies: [resultKey], scope: gridRef },
  );

  return (
    <div>
      {/* Toolbar */}
      <div className="rounded-3xl border border-border bg-surface/80 p-4 card-shadow backdrop-blur sm:p-5">
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            Search projects
          </label>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-[1.1rem] -translate-y-1/2 text-muted" />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, technology or feature…"
            autoComplete="off"
            spellCheck={false}
            className="h-12 w-full rounded-2xl border border-border bg-background pr-12 pl-11 text-[0.95rem] text-foreground placeholder:text-muted transition-[border-color,box-shadow] duration-300 [&::-webkit-search-cancel-button]:hidden focus:border-accent/60 focus:ring-4 focus:ring-accent-soft focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
            >
              <X aria-hidden className="size-4" />
            </button>
          ) : null}
        </div>

        <div className="mt-4 flex flex-col gap-4">
          <FilterRow label="Category">
            <FilterChip active={category === "All"} onClick={() => setCategory("All")} count={projects.length}>
              All
            </FilterChip>
            {categories.map(({ name, count }) => (
              <FilterChip key={name} active={category === name} onClick={() => setCategory(name)} count={count}>
                {name}
              </FilterChip>
            ))}
          </FilterRow>

          <FilterRow label="Technology">
            {technologies.map((name) => (
              <FilterChip
                key={name}
                size="sm"
                active={tech === name}
                onClick={() => setTech((current) => (current === name ? null : name))}
              >
                {name}
              </FilterChip>
            ))}
          </FilterRow>
        </div>
      </div>

      {/* Result summary */}
      <div className="mt-8 flex min-h-9 flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted">
          Showing <span className="font-semibold text-foreground">{results.length}</span> of {projects.length} projects
          {tech ? (
            <>
              {" "}
              using <span className="font-medium text-foreground">{tech}</span>
            </>
          ) : null}
        </p>
        {isFiltered ? (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
          >
            <X aria-hidden className="size-3.5" />
            Clear filters
          </button>
        ) : null}
      </div>

      {/* Grid */}
      <ul ref={gridRef} className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {results.map((project) => (
          <li key={project.slug} data-explorer-item>
            <ProjectCard project={project} />
          </li>
        ))}
      </ul>

      {results.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-border-strong px-6 py-16 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-surface-muted text-muted">
            <SearchX aria-hidden className="size-6" />
          </span>
          <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">No projects match those filters</h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Try a different search term, or broaden the category and technology filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Clear filters
          </button>
        </div>
      ) : null}
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={`Filter by ${label.toLowerCase()}`} className="flex flex-col gap-2.5 md:flex-row md:items-start md:gap-4">
      <span className="shrink-0 pt-2 font-mono text-[0.68rem] uppercase tracking-[0.18em] text-muted md:w-24">{label}</span>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,transparent,#000_1rem,#000_calc(100%-1.5rem),transparent)] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:[mask-image:none]">{children}</div>
    </div>
  );
}

interface FilterChipProps {
  active: boolean;
  onClick: () => void;
  count?: number;
  size?: "sm" | "md";
  children: ReactNode;
}

function FilterChip({ active, onClick, count, size = "md", children }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border font-medium whitespace-nowrap transition-[background-color,color,border-color] duration-300",
        size === "md" ? "h-9 px-3.5 text-sm" : "h-8 px-3 text-[0.8rem]",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground",
      )}
    >
      {children}
      {count !== undefined ? (
        <span
          className={cn(
            "rounded-full px-1.5 py-0.5 font-mono text-[0.65rem] leading-none",
            active ? "bg-background/20 text-background" : "bg-surface-muted text-muted",
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}
