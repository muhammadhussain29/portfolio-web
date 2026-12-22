import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ScrollAnimations } from "@/components/motion/ScrollAnimations";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Badge } from "@/components/ui/Badge";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { Accent, SectionHeading } from "@/components/ui/SectionHeading";
import { ProjectVisual } from "@/components/sections/projects/ProjectVisual";
import { ProjectExplorer } from "@/components/projects/ProjectExplorer";
import { ProjectLinks } from "@/components/projects/ProjectLinks";
import { StatusBadge } from "@/components/projects/StatusBadge";
import { SOCIAL_LINKS } from "@/data/profile";
import {
  FEATURED_PROJECTS,
  PROJECTS,
  PROJECT_CATEGORIES,
  TOTAL_PROJECT_COUNT,
  getCategoryCounts,
  getTopTechnologies,
  toSummary,
} from "@/data/projects";
import { breadcrumbSchema, jsonLdGraph, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import type { Project } from "@/types";
import { cn } from "@/utils/cn";
import { delay } from "@/utils/style";

const DESCRIPTION =
  "Projects by Muhammad Hussain: full-stack SaaS platforms, a trade-in marketplace, GSAP interfaces, React apps and PHP/MySQL systems, each with a case study.";

export const metadata: Metadata = pageMetadata({ title: "Projects", description: DESCRIPTION, path: "/projects" });

const github = SOCIAL_LINKS.find((link) => link.platform === "github");

export default function ProjectsPage() {
  const counts = getCategoryCounts();
  const categories = PROJECT_CATEGORIES.map((name) => ({ name, count: counts[name] }));
  const liveDemos = PROJECTS.filter((p) => p.links.some((l) => l.kind === "demo")).length;
  const publicRepos = PROJECTS.filter((p) => p.links.some((l) => l.kind === "source")).length;

  const facts = [
    { value: TOTAL_PROJECT_COUNT, label: "Projects documented" },
    { value: categories.length, label: "Categories" },
    { value: liveDemos, label: "Live demos" },
    { value: publicRepos, label: "Public repositories" },
  ];

  return (
    <>
      <Navbar active="projects" />
      <main id="main" className="flex-1">
        {/* Header */}
        <section aria-labelledby="projects-page-title" className="relative isolate overflow-hidden pt-36 pb-16 sm:pt-44 sm:pb-20">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="bg-grid absolute inset-0" />
            <div data-parallax="0.2" className="glow absolute -top-24 left-1/2 h-[34rem] w-[min(60rem,100%)] -translate-x-1/2 opacity-70" />
          </div>
          <Container>
            <p className="motion-rise inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-muted" style={delay(0)}>
              <span aria-hidden className="h-px w-6 bg-accent" />
              Project archive
            </p>
            <h1
              id="projects-page-title"
              className="motion-rise mt-5 max-w-4xl text-balance text-[2.6rem] leading-[1.05] font-semibold tracking-[-0.03em] text-foreground sm:text-6xl lg:text-[4.25rem]"
              style={delay(80)}
            >
              Every project, built and <Accent>documented.</Accent>
            </h1>
            <p className="motion-rise mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-muted" style={delay(160)}>
              From production-structured full-stack platforms to motion-heavy interfaces and the academic
              systems where I started. Each project has a case study covering the problem, architecture,
              my contributions and an honest note on what is and isn&apos;t implemented.
            </p>

            <dl className="motion-rise mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4" style={delay(240)}>
              {facts.map((fact) => (
                <div key={fact.label} className="flex flex-col gap-1 bg-surface px-5 py-5 sm:px-6">
                  <dt className="order-2 text-xs text-muted sm:text-sm">{fact.label}</dt>
                  <dd className="order-1 text-3xl font-semibold tracking-tight text-foreground">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </Container>
        </section>

        {/* Featured */}
        <section aria-labelledby="featured-title" className="relative py-16 sm:py-20">
          <Container>
            <SectionHeading
              id="featured-title"
              eyebrow="Featured case studies"
              title={
                <>
                  Where engineering <Accent>meets craft.</Accent>
                </>
              }
              description="The three projects that best represent how I approach architecture, product workflows and interface quality."
            />
            <div data-reveal-group className="mt-12 flex flex-col gap-5 lg:gap-6">
              {FEATURED_PROJECTS.map((project, index) => (
                <FeaturedRow key={project.slug} project={project} index={index} />
              ))}
            </div>
          </Container>
        </section>

        {/* Explorer */}
        <section
          id="all-projects"
          aria-labelledby="all-projects-title"
          className="relative border-y border-border bg-surface-muted/40 py-20 sm:py-28"
        >
          <Container>
            <SectionHeading
              id="all-projects-title"
              eyebrow={`All ${TOTAL_PROJECT_COUNT} projects`}
              title={
                <>
                  Explore the <Accent>full archive.</Accent>
                </>
              }
              description="Search by name, technology or feature, or narrow the list by category and stack."
            />
            <div className="mt-10">
              <ProjectExplorer
                projects={PROJECTS.map(toSummary)}
                categories={categories}
                technologies={getTopTechnologies(10)}
              />
            </div>
          </Container>
        </section>

        {/* CTA */}
        <section aria-labelledby="projects-cta-title" className="py-20 sm:py-28">
          <Container>
            <div data-reveal className="relative overflow-hidden rounded-3xl border border-border bg-foreground px-6 py-12 text-background sm:px-12 sm:py-14">
              <div aria-hidden className="glow absolute -right-20 -bottom-24 h-72 w-[30rem] opacity-70" />
              <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.2em] opacity-60">Next step</p>
                  <h2 id="projects-cta-title" className="mt-3 max-w-xl text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
                    Have a product that needs this kind of engineering?
                  </h2>
                </div>
                <div className="flex flex-wrap gap-3">
                  <ButtonLink href="/#contact" size="lg" variant="inverse">
                    Get in touch
                    <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
                  </ButtonLink>
                  {github ? (
                    <ButtonLink
                      href={github.href}
                      external
                      size="lg"
                      variant="ghost"
                      className="text-background/80 hover:bg-background/10 hover:text-background"
                    >
                      GitHub
                      <ArrowUpRight aria-hidden className="size-4" />
                    </ButtonLink>
                  ) : null}
                </div>
              </div>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
      <ScrollAnimations />
      <JsonLd
        data={jsonLdGraph(
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Projects", path: "/projects" },
          ]),
        )}
      />
    </>
  );
}

function FeaturedRow({ project, index }: { project: Project; index: number }) {
  const reversed = index % 2 === 1;

  return (
    <SpotlightCard
      data-reveal-item
      className="group ring-gradient grid grid-cols-1 overflow-hidden rounded-3xl border border-border bg-surface card-shadow transition-[transform,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 lg:grid-cols-2"
    >
      <div className={cn("p-2.5", reversed && "lg:order-2")}>
        <ProjectVisual
          kind={project.visual}
          className="tilt-visual h-64 [--tilt:4deg] sm:h-72 lg:h-full lg:min-h-[22rem]"
        />
      </div>
      <div className="flex flex-col p-6 sm:p-8 lg:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">{project.category}</p>
          <StatusBadge status={project.status} />
        </div>
        <h3 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{project.name}</h3>
        <p className="mt-1 text-sm font-medium text-muted-foreground">{project.title}</p>
        <p className="mt-4 text-pretty leading-relaxed text-muted">{project.description}</p>
        <ul className="mt-5 space-y-2">
          {project.highlights.slice(0, 3).map((highlight) => (
            <li key={highlight} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-2" />
              {highlight}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-1.5">
          {project.stack.slice(0, 6).map((tech) => (
            <Badge key={tech}>{tech}</Badge>
          ))}
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-8">
          <Link
            href={`/projects/${project.slug}`}
            className="group/button inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-sm font-medium text-background transition-colors duration-300 hover:bg-accent hover:text-accent-foreground"
          >
            Read case study
            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
          </Link>
          {project.links.length > 0 ? (
            <ProjectLinks project={project} demoVariant="secondary" className="flex flex-wrap gap-2.5" />
          ) : null}
        </div>
      </div>
    </SpotlightCard>
  );
}
