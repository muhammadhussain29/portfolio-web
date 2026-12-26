import Link from "next/link";
import { ArrowRight, Building2, MapPin } from "lucide-react";
import { EXPERIENCE } from "@/data/experience";
import { Container } from "@/components/ui/Container";
import { Accent, SectionHeading } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import type { Experience as ExperienceItem, Role } from "@/types";
import { cn } from "@/utils/cn";

export function Experience() {
  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="relative border-y border-border bg-surface-muted/40 py-24 sm:py-32"
    >
      <div aria-hidden className="bg-dots pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,transparent,#000_20%,#000_80%,transparent)]" />
      <Container className="relative">
        <SectionHeading
          id="experience-title"
          eyebrow="02 — Experience"
          title={
            <>
              Shipping production software, <Accent>role by role.</Accent>
            </>
          }
          description="From translating Figma designs at my first internship to building identity, access and permission systems for enterprise applications."
        />

        <ol className="relative mt-16 space-y-8 md:space-y-10" data-reveal-group>
          {/* Timeline rail */}
          <span aria-hidden className="absolute top-2 bottom-2 left-[0.6875rem] w-px bg-border md:left-[11.6875rem]" />
          <span
            aria-hidden
            data-draw
            className="absolute top-2 bottom-2 left-[0.6875rem] w-px origin-top bg-gradient-to-b from-accent via-accent-2 to-transparent md:left-[11.6875rem]"
          />

          {EXPERIENCE.map((item, index) => (
            <ExperienceEntry key={item.company} item={item} isCurrent={index === 0} />
          ))}
        </ol>
      </Container>
    </section>
  );
}

function ExperienceEntry({ item, isCurrent }: { item: ExperienceItem; isCurrent: boolean }) {
  return (
    <li data-reveal-item className="relative grid gap-4 pl-8 md:grid-cols-[10rem_1fr] md:gap-14 md:pl-0">
      {/* Period column (desktop) */}
      <div className="hidden pt-6 text-right md:block">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">{item.period}</p>
      </div>

      {/* Node */}
      <span
        aria-hidden
        className={cn(
          "absolute top-6 left-0 flex size-[1.4rem] items-center justify-center rounded-full border bg-background md:left-[11rem]",
          isCurrent ? "border-accent/50" : "border-border-strong",
        )}
      >
        {isCurrent ? (
          <>
            <span className="motion-pulse-ring absolute inset-0.5 rounded-full bg-accent/40" />
            <span className="relative size-2 rounded-full bg-accent" />
          </>
        ) : (
          <span className="size-1.5 rounded-full bg-muted" />
        )}
      </span>

      <SpotlightCard className="ring-gradient rounded-3xl border border-border bg-surface p-5 card-shadow transition-[transform,border-color] duration-500 hover:-translate-y-1 sm:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="mb-1.5 font-mono text-xs uppercase tracking-[0.14em] text-muted md:hidden">
              {item.period}
            </p>
            <h3 className="flex items-center gap-2.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              <Building2 aria-hidden className="size-5 text-accent" />
              {item.company}
            </h3>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-muted">
              <MapPin aria-hidden className="size-3.5" />
              {item.location}
            </p>
          </div>
          <ul className="flex flex-wrap gap-1.5" aria-label="Key areas">
            {item.highlights.map((highlight) => (
              <li key={highlight}>
                <Badge tone="accent">{highlight}</Badge>
              </li>
            ))}
          </ul>
        </header>

        <div className="mt-7 space-y-7">
          {item.roles.map((role, index) => (
            <RoleBlock key={`${role.title}-${role.start}`} role={role} showConnector={index < item.roles.length - 1} />
          ))}
        </div>

        <footer className="mt-7 border-t border-border pt-5">
          <h4 className="sr-only">Technologies</h4>
          <ul className="flex flex-wrap gap-1.5">
            {item.technologies.map((tech) => (
              <li key={tech}>
                <Badge>{tech}</Badge>
              </li>
            ))}
          </ul>
          {item.demo ? (
            <Link
              href={item.demo.href}
              className="group mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline"
            >
              {item.demo.label}
              <ArrowRight aria-hidden className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          ) : null}
        </footer>
      </SpotlightCard>
    </li>
  );
}

function RoleBlock({ role, showConnector }: { role: Role; showConnector: boolean }) {
  return (
    <article className="relative pl-5 sm:pl-6">
      <span
        aria-hidden
        className={cn(
          "absolute top-2 left-0 size-2 rounded-full",
          role.current ? "bg-accent" : "bg-border-strong",
        )}
      />
      {showConnector ? (
        <span aria-hidden className="absolute top-5 -bottom-6 left-[0.21875rem] w-px bg-border" />
      ) : null}

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h4 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
          {role.title}
          {role.employmentType ? (
            <span className="ml-2 text-sm font-normal text-muted">· {role.employmentType}</span>
          ) : null}
        </h4>
        <p className="font-mono text-xs text-muted">
          <time dateTime={role.startIso}>{role.start}</time>
          {" — "}
          {role.current ? (
            <span className="text-accent">{role.end}</span>
          ) : (
            <time dateTime={role.endIso}>{role.end}</time>
          )}
        </p>
      </div>

      {role.summary ? <p className="mt-2 text-sm font-medium text-muted-foreground">{role.summary}</p> : null}

      <ul className="mt-3 space-y-2">
        {role.responsibilities.map((item) => (
          <li key={item} className="flex gap-3 text-[0.94rem] leading-relaxed text-muted">
            <span aria-hidden className="mt-[0.6rem] h-px w-2.5 shrink-0 bg-muted/60" />
            {item}
          </li>
        ))}
      </ul>
    </article>
  );
}
