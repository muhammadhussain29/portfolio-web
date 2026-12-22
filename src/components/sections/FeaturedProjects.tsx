import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { FEATURED_PROJECTS, TOTAL_PROJECT_COUNT } from "@/data/projects";
import { Container } from "@/components/ui/Container";
import { Accent, SectionHeading } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { GitHubIcon } from "@/components/ui/BrandIcons";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { ProjectVisual } from "@/components/sections/projects/ProjectVisual";
import type { Project } from "@/types";
import { cn } from "@/utils/cn";

export function FeaturedProjects() {
  const [lead, ...rest] = FEATURED_PROJECTS;

  return (
    <section id="projects" aria-labelledby="projects-title" className="relative py-24 sm:py-32">
      <Container>
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <SectionHeading
            id="projects-title"
            eyebrow="03 — Featured Projects"
            title={
              <>
                Selected work, built <Accent>end to end.</Accent>
              </>
            }
            description="Three projects that best show how I think about architecture, product workflows and interface craft."
          />
          <ButtonLink href="/projects" variant="secondary" className="self-start md:self-auto" data-reveal>
            All {TOTAL_PROJECT_COUNT} projects
            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
          </ButtonLink>
        </div>

        <div data-reveal-group className="mt-14 grid gap-5 lg:grid-cols-2 lg:gap-6">
          {lead ? <ProjectCard project={lead} index={0} featured /> : null}
          {rest.map((project, i) => (
            <ProjectCard key={project.slug} project={project} index={i + 1} />
          ))}
        </div>

        {/* Explore all CTA */}
        <div
          data-reveal
          className="relative mt-14 overflow-hidden rounded-3xl border border-border bg-foreground px-6 py-10 text-background sm:px-12 sm:py-12"
        >
          <div aria-hidden className="glow absolute -right-20 -bottom-24 h-72 w-[30rem] opacity-70" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] opacity-60">Project archive</p>
              <p className="mt-3 max-w-xl text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
                {TOTAL_PROJECT_COUNT} projects — from full-stack SaaS platforms to GSAP-driven interfaces.
              </p>
            </div>
            <ButtonLink
              href="/projects"
              size="lg"
              variant="inverse"
            >
              Explore All Projects
              <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  );
}

interface ProjectCardProps {
  project: Project;
  index: number;
  featured?: boolean;
}

function ProjectCard({ project, index, featured = false }: ProjectCardProps) {
  const titleId = `project-${project.slug}`;

  return (
    <SpotlightCard
      data-reveal-item
      className={cn(
        "group ring-gradient flex flex-col overflow-hidden rounded-3xl border border-border bg-surface card-shadow transition-[transform,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5",
        featured && "lg:col-span-2 lg:grid lg:grid-cols-[1.05fr_1fr]",
      )}
    >
      <article aria-labelledby={titleId} className="contents">
        {/* Visual */}
        <div className={cn("p-2.5", featured && "lg:order-2")}>
          <ProjectVisual
            kind={project.visual}
            className={cn(
              "tilt-visual h-64 [--tilt:4deg] sm:h-72",
              featured && "lg:h-full lg:min-h-[26rem]",
            )}
          />
        </div>

        {/* Content */}
        <div className={cn("flex flex-1 flex-col p-6 pt-4 sm:p-8 sm:pt-5", featured && "lg:pt-8")}>
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">{project.category}</p>
            <span className="font-mono text-xs text-muted">0{index + 1}</span>
          </div>

          <h3 id={titleId} className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-[1.7rem]">
            {project.name}
          </h3>
          <p className="mt-1 text-sm font-medium text-muted-foreground">{project.title}</p>

          <p className="mt-4 text-pretty text-[0.95rem] leading-relaxed text-muted">{project.description}</p>

          <ul className="mt-5 space-y-2.5">
            {project.highlights.map((highlight) => (
              <li key={highlight} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-2" />
                {highlight}
              </li>
            ))}
          </ul>

          <p className="mt-5 border-l-2 border-accent/40 pl-3 text-sm leading-relaxed text-muted">
            <span className="font-medium text-foreground">My role: </span>
            {project.role}
          </p>

          <div className="mt-6 flex flex-wrap gap-1.5">
            {project.stack.map((tech) => (
              <Badge key={tech}>{tech}</Badge>
            ))}
            {project.tags.map((tag) => (
              <Badge key={tag} tone="accent">
                {tag}
              </Badge>
            ))}
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-7">
            <Link
              href={`/projects/${project.slug}`}
              className="group/button inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-sm font-medium text-background transition-colors duration-300 hover:bg-accent hover:text-accent-foreground"
            >
              Case study
              <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
              <span className="sr-only">: {project.name}</span>
            </Link>
            {project.links.map((link) => (
                <ButtonLink
                  key={link.href}
                  href={link.href}
                  external
                  variant="secondary"
                  size="sm"
                  aria-label={`${link.label} — ${project.name} (opens in a new tab)`}
                >
                  {link.kind === "source" ? <GitHubIcon className="size-3.5" /> : null}
                  {link.kind === "demo" ? "Live Demo" : link.label}
                  {link.kind === "demo" ? (
                    <ArrowUpRight
                      aria-hidden
                      className="size-4 transition-transform duration-300 group-hover/button:translate-x-0.5 group-hover/button:-translate-y-0.5"
                    />
                  ) : null}
                </ButtonLink>
            ))}
          </div>
        </div>
      </article>
    </SpotlightCard>
  );
}
