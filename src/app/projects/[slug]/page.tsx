import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleDashed,
  ImageOff,
  Info,
  Lock,
  Minus,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ScrollAnimations } from "@/components/motion/ScrollAnimations";
import { Container } from "@/components/ui/Container";
import { Accent } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ProjectVisual } from "@/components/projects/ProjectVisual";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { ProjectLinks } from "@/components/projects/ProjectLinks";
import { StatusBadge } from "@/components/projects/StatusBadge";
import { CaseStudySection, BulletList } from "@/components/projects/CaseStudySection";
import { PROJECTS, getAdjacentProjects, getProject, getRelatedProjects, toSummary } from "@/data/projects";
import { breadcrumbSchema, jsonLdGraph, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import type { Project } from "@/types";
import { delay } from "@/utils/style";

export function generateStaticParams() {
  return PROJECTS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return { title: "Project not found", robots: { index: false, follow: true } };

  return pageMetadata({
    title: `${project.name} — ${project.title}`,
    description: project.tagline,
    path: `/projects/${project.slug}`,
    type: "article",
    hasOwnImage: true,
    keywords: [...project.technologies, project.group, "case study"],
  });
}

interface TocItem {
  id: string;
  title: string;
}

function getSections(project: Project): TocItem[] {
  const items: TocItem[] = [
    { id: "overview", title: "Overview" },
    { id: "problem", title: "Problem & objectives" },
    { id: "solution", title: "Solution" },
    { id: "features", title: "Key features" },
    { id: "architecture", title: "Architecture" },
    { id: "implementation", title: "Implementation details" },
    { id: "contributions", title: "My contributions" },
    { id: "challenges", title: "Technical challenges" },
    { id: "achievements", title: "Achievements" },
  ];
  if (project.caseStudy.scope) items.push({ id: "scope", title: "Implementation status" });
  if (project.caseStudy.video) items.push({ id: "demo-video", title: "Demo video" });
  items.push({ id: "gallery", title: "Screenshots" });
  return items;
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const { caseStudy } = project;
  const sections = getSections(project);
  const number = (id: string) => String(sections.findIndex((s) => s.id === id) + 1).padStart(2, "0");
  const related = getRelatedProjects(project.slug, 3);
  const adjacent = getAdjacentProjects(project.slug);
  const demo = project.links.find((link) => link.kind === "demo");
  const source = project.links.find((link) => link.kind === "source");

  return (
    <>
      <Navbar active="projects" />
      <main id="main" className="flex-1">
        {/* Header */}
        <header className="relative isolate overflow-hidden pt-32 pb-12 sm:pt-40">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="bg-grid absolute inset-0" />
            <div data-parallax="0.2" className="glow absolute -top-24 left-1/2 h-[34rem] w-[min(60rem,100%)] -translate-x-1/2 opacity-70" />
          </div>

          <Container>
            <nav aria-label="Breadcrumb" className="motion-rise" style={delay(0)}>
              <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
                <li>
                  <Link href="/" className="transition-colors hover:text-foreground">
                    Home
                  </Link>
                </li>
                <li aria-hidden>
                  <ChevronRight className="size-3.5" />
                </li>
                <li>
                  <Link href="/projects" className="transition-colors hover:text-foreground">
                    Projects
                  </Link>
                </li>
                <li aria-hidden>
                  <ChevronRight className="size-3.5" />
                </li>
                <li aria-current="page" className="font-medium text-foreground">
                  {project.name}
                </li>
              </ol>
            </nav>

            <div className="motion-rise mt-8 flex flex-wrap items-center gap-3" style={delay(60)}>
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-accent">{project.category}</span>
              <span aria-hidden className="h-3.5 w-px bg-border-strong" />
              <StatusBadge status={project.status} />
              {project.statusNote ? <span className="text-xs text-muted">{project.statusNote}</span> : null}
            </div>

            <h1 className="mt-5 flex max-w-4xl flex-col gap-1">
              <span
                className="motion-rise text-[2.6rem] leading-[1.03] font-semibold tracking-[-0.035em] text-foreground sm:text-6xl lg:text-7xl"
                style={delay(120)}
              >
                {project.name}
              </span>
              <span
                className="motion-rise font-display text-[1.9rem] leading-[1.1] text-accent italic sm:text-[2.6rem] lg:text-5xl"
                style={delay(180)}
              >
                {project.title}
              </span>
            </h1>

            <p className="motion-rise mt-7 max-w-3xl text-pretty text-lg leading-relaxed text-muted-foreground sm:text-xl" style={delay(240)}>
              {project.tagline}
            </p>

            <div className="motion-rise mt-8 flex flex-wrap items-center gap-3" style={delay(300)}>
              <ProjectLinks project={project} size="lg" className="flex flex-wrap gap-3" />
              {project.linkNote ? (
                <p className="inline-flex max-w-xl items-start gap-2 text-sm leading-relaxed text-muted">
                  {source ? (
                    <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
                  ) : (
                    <Lock aria-hidden className="mt-0.5 size-4 shrink-0" />
                  )}
                  {project.linkNote}
                </p>
              ) : null}
            </div>
          </Container>
        </header>

        {/* Visual + meta */}
        <Container>
          <figure className="motion-rise" style={delay(360)}>
            <div className="rounded-[1.75rem] border border-border bg-surface p-2.5 card-shadow">
              <ProjectVisual kind={project.visual} className="h-72 sm:h-[26rem]" />
            </div>
            <figcaption className="mt-3 flex items-center gap-1.5 text-xs text-muted">
              <Info aria-hidden className="size-3.5" />
              Illustrative graphic — not a product screenshot.
            </figcaption>
          </figure>

          <dl className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            <MetaItem label="My role" className="sm:col-span-2">
              {project.role}
            </MetaItem>
            <MetaItem label="Category">{project.group}</MetaItem>
            <MetaItem label="Status">
              {project.status}
              {project.statusNote ? <span className="block text-sm font-normal text-muted">{project.statusNote}</span> : null}
            </MetaItem>
          </dl>
        </Container>

        {/* Body */}
        <Container className="relative py-16 sm:py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16">
            <article className="min-w-0 space-y-16 sm:space-y-20">
              <CaseStudySection id="overview" number={number("overview")} title="Overview">
                <p className="text-pretty text-lg leading-relaxed text-muted-foreground">{caseStudy.overview}</p>
              </CaseStudySection>

              <CaseStudySection id="problem" number={number("problem")} title="Problem & objectives">
                <blockquote className="rounded-2xl border border-border border-l-4 border-l-accent bg-surface p-5 text-pretty leading-relaxed text-muted-foreground sm:p-6">
                  {caseStudy.problem}
                </blockquote>
                <h3 className="mt-8 font-mono text-xs uppercase tracking-[0.18em] text-muted">Objectives</h3>
                <ol className="mt-4 space-y-3">
                  {caseStudy.objectives.map((objective, i) => (
                    <li key={objective} className="flex gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
                      <span className="font-mono text-sm font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span>
                      <span className="text-pretty leading-relaxed text-muted-foreground">{objective}</span>
                    </li>
                  ))}
                </ol>
              </CaseStudySection>

              <CaseStudySection id="solution" number={number("solution")} title="Solution">
                <p className="text-pretty leading-relaxed text-muted-foreground">{caseStudy.solution}</p>
              </CaseStudySection>

              <CaseStudySection id="features" number={number("features")} title="Key features">
                <ul data-reveal-group className="grid gap-3 sm:grid-cols-2">
                  {caseStudy.features.map((feature) => (
                    <li
                      key={feature}
                      data-reveal-item
                      className="flex gap-3 rounded-2xl border border-border bg-surface p-4 text-sm leading-relaxed text-muted-foreground transition-colors duration-300 hover:border-border-strong sm:p-5"
                    >
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-2" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </CaseStudySection>

              <CaseStudySection id="architecture" number={number("architecture")} title="Architecture">
                <BulletList items={caseStudy.architecture} />
              </CaseStudySection>

              <CaseStudySection id="implementation" number={number("implementation")} title="Implementation details">
                <BulletList items={caseStudy.implementation} />
              </CaseStudySection>

              <CaseStudySection id="contributions" number={number("contributions")} title="My contributions">
                <BulletList items={caseStudy.contributions} tone="accent" />
              </CaseStudySection>

              <CaseStudySection id="challenges" number={number("challenges")} title="Technical challenges">
                <BulletList items={caseStudy.challenges} />
              </CaseStudySection>

              <CaseStudySection id="achievements" number={number("achievements")} title="Achievements & highlights">
                <ul data-reveal-group className="grid gap-3">
                  {caseStudy.achievements.map((achievement) => (
                    <li
                      key={achievement}
                      data-reveal-item
                      className="ring-gradient flex gap-4 rounded-2xl border border-border bg-surface p-5 leading-relaxed text-foreground"
                    >
                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                      {achievement}
                    </li>
                  ))}
                </ul>
              </CaseStudySection>

              {caseStudy.scope ? (
                <CaseStudySection
                  id="scope"
                  number={number("scope")}
                  title="Implementation status"
                  description="An honest view of what the current build does — and what it doesn't yet."
                >
                  <div className="grid gap-4 md:grid-cols-2">
                    <ScopeList title="Implemented" items={caseStudy.scope.implemented} implemented />
                    <ScopeList title="Not implemented" items={caseStudy.scope.notImplemented} />
                  </div>
                </CaseStudySection>
              ) : null}

              {caseStudy.video ? (
                <CaseStudySection
                  id="demo-video"
                  number={number("demo-video")}
                  title="Demo video"
                  description="A screen recording of the project running locally."
                >
                  <figure className="overflow-hidden rounded-2xl border border-border bg-surface">
                    <video
                      controls
                      playsInline
                      preload="none"
                      poster={caseStudy.video.poster}
                      width={caseStudy.video.width}
                      height={caseStudy.video.height}
                      aria-label={caseStudy.video.description}
                      className="block h-auto w-full bg-surface-muted"
                    >
                      <source src={caseStudy.video.src} type="video/mp4" />
                    </video>
                    <figcaption className="border-t border-border px-4 py-3 text-sm leading-relaxed text-muted">
                      {caseStudy.video.description}
                    </figcaption>
                  </figure>
                </CaseStudySection>
              ) : null}

              <CaseStudySection id="gallery" number={number("gallery")} title="Screenshots">
                {caseStudy.gallery.length > 0 ? (
                  <ul className="grid gap-4 sm:grid-cols-2">
                    {caseStudy.gallery.map((image) => (
                      <li key={image.src} className="overflow-hidden rounded-2xl border border-border bg-surface">
                        <Image
                          src={image.src}
                          alt={image.alt}
                          width={image.width}
                          height={image.height}
                          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                          className="h-auto w-full"
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-border-strong p-6 sm:flex-row sm:items-center sm:p-8">
                    <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-surface-muted text-muted">
                      <ImageOff aria-hidden className="size-5" />
                    </span>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">Screenshots not yet published</p>
                      <p className="mt-1 text-sm leading-relaxed text-muted">
                        {demo
                          ? "Real screenshots will be added here. In the meantime, the live demo shows the project in action."
                          : "Real screenshots will be added here once they are available."}
                      </p>
                    </div>
                    {demo ? (
                      <ButtonLink href={demo.href} external variant="secondary" size="sm">
                        Open live demo
                        <ArrowUpRight aria-hidden className="size-4" />
                      </ButtonLink>
                    ) : null}
                  </div>
                )}
              </CaseStudySection>
            </article>

            {/* Sidebar */}
            <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
              <div className="space-y-5">
                <nav aria-label="On this page" className="hidden rounded-2xl border border-border bg-surface p-5 lg:block">
                  <p className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-muted">On this page</p>
                  <ol className="mt-4 space-y-1">
                    {sections.map((section, i) => (
                      <li key={section.id}>
                        <a
                          href={`#${section.id}`}
                          className="group flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
                        >
                          <span className="font-mono text-[0.65rem] text-muted group-hover:text-accent">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          {section.title}
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>

                <section aria-labelledby="stack-title" className="rounded-2xl border border-border bg-surface p-5">
                  <h2 id="stack-title" className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-muted">
                    Technology stack
                  </h2>
                  <div className="mt-4 space-y-4">
                    {caseStudy.techGroups.map((group) => (
                      <div key={group.label}>
                        <h3 className="text-xs font-semibold text-foreground">{group.label}</h3>
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {group.items.map((item) => (
                            <li key={item}>
                              <Badge>{item}</Badge>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>

                <section aria-labelledby="links-title" className="rounded-2xl border border-border bg-surface p-5">
                  <h2 id="links-title" className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-muted">
                    Links
                  </h2>
                  {project.links.length > 0 ? (
                    <ul className="mt-4 space-y-2">
                      {project.links.map((link) => (
                        <li key={link.href}>
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-muted"
                          >
                            {link.label}
                            <ArrowUpRight
                              aria-hidden
                              className="size-4 text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                            />
                            <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {project.linkNote ? (
                    <p className="mt-4 text-sm leading-relaxed text-muted">{project.linkNote}</p>
                  ) : null}
                  {source ? null : (
                    <p className="mt-4 border-t border-border pt-4 text-xs leading-relaxed text-muted">
                      Documentation: not publicly available.
                    </p>
                  )}
                </section>
              </div>
            </aside>
          </div>
        </Container>

        {/* Prev / next */}
        {adjacent ? (
          <Container>
            <nav aria-label="More projects" className="grid grid-cols-1 gap-4 border-t border-border pt-10 sm:grid-cols-2">
              <AdjacentLink project={adjacent.previous} direction="previous" />
              <AdjacentLink project={adjacent.next} direction="next" />
            </nav>
          </Container>
        ) : null}

        {/* Related */}
        <section aria-labelledby="related-title" className="py-20 sm:py-28">
          <Container>
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div data-reveal>
                <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-muted">
                  <span aria-hidden className="h-px w-6 bg-accent" />
                  Keep exploring
                </p>
                <h2 id="related-title" className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  Related <Accent>projects</Accent>
                </h2>
              </div>
              <ButtonLink href="/projects" variant="secondary" data-reveal>
                <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover/button:-translate-x-1" />
                All projects
              </ButtonLink>
            </div>
            <ul data-reveal-group className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {related.map((item) => (
                <li key={item.slug} data-reveal-item>
                  <ProjectCard project={toSummary(item)} />
                </li>
              ))}
            </ul>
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
            { name: project.name, path: `/projects/${project.slug}` },
          ]),
        )}
      />
    </>
  );
}

function MetaItem({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-1.5 bg-surface px-5 py-5 sm:px-6 ${className ?? ""}`}>
      <dt className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-muted">{label}</dt>
      <dd className="text-[0.95rem] leading-relaxed font-medium text-foreground">{children}</dd>
    </div>
  );
}

function ScopeList({ title, items, implemented = false }: { title: string; items: string[]; implemented?: boolean }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        {implemented ? (
          <Check aria-hidden className="size-4 text-accent-2" />
        ) : (
          <CircleDashed aria-hidden className="size-4 text-orange-500" />
        )}
        {title}
      </h3>
      <ul className="mt-4 space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
            {implemented ? (
              <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-accent-2" />
            ) : (
              <Minus aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted" />
            )}
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AdjacentLink({ project, direction }: { project: Project; direction: "previous" | "next" }) {
  const isNext = direction === "next";
  return (
    <Link
      href={`/projects/${project.slug}`}
      className={`group ring-gradient flex items-center gap-4 rounded-2xl border border-border bg-surface p-5 transition-[transform,border-color] duration-500 hover:-translate-y-0.5 ${
        isNext ? "sm:flex-row-reverse sm:text-right" : ""
      }`}
    >
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border text-muted transition-colors group-hover:border-accent/40 group-hover:text-accent">
        {isNext ? (
          <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
        ) : (
          <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
        )}
      </span>
      <span className="min-w-0">
        <span className="block font-mono text-[0.68rem] uppercase tracking-[0.18em] text-muted">
          {isNext ? "Next project" : "Previous project"}
        </span>
        <span className="mt-1 block truncate font-semibold tracking-tight text-foreground">{project.name}</span>
      </span>
    </Link>
  );
}
