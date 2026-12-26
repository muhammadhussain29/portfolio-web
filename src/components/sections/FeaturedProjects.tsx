import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { FEATURED_PROJECTS, TOTAL_PROJECT_COUNT } from "@/data/projects";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ProjectLinks } from "@/components/projects/ProjectLinks";
import { ProjectVisual } from "@/components/projects/ProjectVisual";
import type { Project } from "@/types";
import { cn } from "@/utils/cn";

export function FeaturedProjects() {
  const [lead, ...rest] = FEATURED_PROJECTS;

  return (
    <section id="projects" aria-labelledby="projects-title" className="relative py-20 sm:py-28">
      <Container>
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <SectionHeading
            id="projects-title"
            title="Selected projects"
            description="Three I would show first: a trade-in marketplace, a time tracker and a load balancer."
          />
          <ButtonLink href="/projects" variant="secondary" className="self-start md:self-auto" data-reveal>
            All {TOTAL_PROJECT_COUNT} projects
            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
          </ButtonLink>
        </div>

        <div data-reveal-group className="mt-14 grid gap-5 lg:grid-cols-2 lg:gap-6">
          {lead ? <ProjectCard project={lead} featured /> : null}
          {rest.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </Container>
    </section>
  );
}

interface ProjectCardProps {
  project: Project;
  featured?: boolean;
}

function ProjectCard({ project, featured = false }: ProjectCardProps) {
  const titleId = `project-${project.slug}`;

  return (
    <div
      data-reveal-item
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface card-shadow transition-colors duration-300 hover:border-border-strong",
        featured && "lg:col-span-2 lg:grid lg:grid-cols-[1.05fr_1fr]",
      )}
    >
      <article aria-labelledby={titleId} className="contents">
        {/* Visual */}
        <div className={cn("p-2.5", featured && "lg:order-2")}>
          <ProjectVisual
            kind={project.visual}
            className={cn(
              "h-64 sm:h-72",
              featured && "lg:h-full lg:min-h-[26rem]",
            )}
          />
        </div>

        {/* Content */}
        <div className={cn("flex flex-1 flex-col p-6 pt-4 sm:p-8 sm:pt-5", featured && "lg:pt-8")}>
          <p className="text-sm font-medium text-accent">{project.category}</p>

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
            <ProjectLinks project={project} demoVariant="secondary" className="contents" />
          </div>
        </div>
      </article>
    </div>
  );
}
