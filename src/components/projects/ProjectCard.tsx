import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { GitHubIcon } from "@/components/ui/BrandIcons";
import { ProjectVisual } from "@/components/sections/projects/ProjectVisual";
import { StatusBadge } from "@/components/projects/StatusBadge";
import type { ProjectSummary } from "@/types";
import { cn } from "@/utils/cn";

interface ProjectCardProps {
  project: ProjectSummary;
  /** Heading level of the card title within the page outline. */
  headingLevel?: "h2" | "h3";
  className?: string;
}

const MAX_STACK = 4;

/**
 * Archive card. The title link is stretched over the whole card, while the
 * external demo/source icons sit above it and stay independently clickable.
 */
export function ProjectCard({ project, headingLevel = "h3", className }: ProjectCardProps) {
  const Heading = headingLevel;
  const extraStack = project.stack.length - MAX_STACK;
  const demo = project.links.find((link) => link.kind === "demo");
  const source = project.links.find((link) => link.kind === "source");

  return (
    <article
      className={cn(
        "group ring-gradient relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface card-shadow transition-[transform,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:-translate-y-1 hover:-translate-y-1.5",
        className,
      )}
    >
      <div className="p-2">
        <ProjectVisual
          kind={project.visual}
          className="tilt-visual h-48 sm:h-52"
        />
      </div>

      <div className="flex flex-1 flex-col p-5 pt-3 sm:p-6 sm:pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-accent">{project.category}</p>
          <StatusBadge status={project.status} />
        </div>

        <Heading className="mt-3 text-xl font-semibold tracking-tight text-foreground">
          <Link
            href={`/projects/${project.slug}`}
            className="rounded-sm after:absolute after:inset-0 after:rounded-3xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-accent"
          >
            {project.name}
          </Link>
        </Heading>
        <p className="mt-1 text-sm font-medium text-muted-foreground">{project.title}</p>
        <p className="mt-3 line-clamp-3 text-pretty text-sm leading-relaxed text-muted">{project.description}</p>

        <ul className="mt-5 mb-6 flex flex-wrap gap-1.5" aria-label="Technologies">
          {project.stack.slice(0, MAX_STACK).map((tech) => (
            <li key={tech}>
              <Badge>{tech}</Badge>
            </li>
          ))}
          {extraStack > 0 ? (
            <li>
              <Badge tone="accent">+{extraStack}</Badge>
            </li>
          ) : null}
        </ul>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
            Read case study
            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
          <div className="relative z-10 flex items-center gap-1.5">
            {demo ? (
              <a
                href={demo.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Live demo — ${project.name} (opens in a new tab)`}
                title="Live demo"
                className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
              >
                <ArrowUpRight aria-hidden className="size-4" />
              </a>
            ) : null}
            {source ? (
              <a
                href={source.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Source code — ${project.name} (opens in a new tab)`}
                title="Source code"
                className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
              >
                <GitHubIcon className="size-3.5" />
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
