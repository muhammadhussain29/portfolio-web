import { Award, BrainCircuit, CalendarDays, GraduationCap } from "lucide-react";
import { EDUCATION } from "@/data/profile";
import { Container } from "@/components/ui/Container";
import { Accent, SectionHeading } from "@/components/ui/SectionHeading";
import { SpotlightCard } from "@/components/ui/SpotlightCard";

export function Education() {
  return (
    <section id="education" aria-labelledby="education-title" className="relative py-24 sm:py-32">
      <Container>
        <SectionHeading
          id="education-title"
          eyebrow="05 — Education"
          title={
            <>
              Grounded in <Accent>computer science.</Accent>
            </>
          }
        />

        <div data-reveal-group className="mt-14 grid gap-4 lg:grid-cols-[1.5fr_1fr] lg:gap-5">
          {/* Degree */}
          <SpotlightCard
            data-reveal-item
            className="ring-gradient relative overflow-hidden rounded-3xl border border-border bg-surface p-6 card-shadow sm:p-10"
          >
            <GraduationCap
              aria-hidden
              className="pointer-events-none absolute -top-6 -right-6 size-44 text-foreground/[0.035]"
              strokeWidth={1}
            />
            <div className="relative">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-2/30 bg-accent-2/10 px-2.5 py-1 font-mono text-[0.7rem] text-accent-2">
                  {EDUCATION.status}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted">
                  <CalendarDays aria-hidden className="size-3.5" />
                  {EDUCATION.period}
                </span>
              </div>

              <h3 className="mt-6 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {EDUCATION.institution}
                <span className="text-muted"> ({EDUCATION.shortName})</span>
              </h3>
              <p className="mt-2 text-muted-foreground">
                {EDUCATION.degree} · {EDUCATION.campus}
              </p>

              <div className="mt-8 flex items-end gap-6 border-t border-border pt-6">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">CGPA</p>
                  <p className="mt-1 text-5xl font-semibold tracking-tight text-foreground sm:text-6xl">
                    {EDUCATION.cgpa}
                  </p>
                </div>
              </div>

              <div className="mt-8 rounded-2xl border border-border bg-surface-muted/60 p-5">
                <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
                  <BrainCircuit aria-hidden className="size-4 text-accent" />
                  Final year project
                </p>
                <h4 className="mt-3 font-semibold tracking-tight text-foreground">
                  {EDUCATION.finalYearProject.title}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {EDUCATION.finalYearProject.description}
                </p>
              </div>
            </div>
          </SpotlightCard>

          {/* Certifications */}
          <SpotlightCard
            data-reveal-item
            className="ring-gradient flex flex-col rounded-3xl border border-border bg-surface p-6 card-shadow sm:p-10"
          >
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">Certifications</p>
            <ul className="mt-6 space-y-3">
              {EDUCATION.certifications.map((cert) => (
                <li
                  key={cert}
                  className="flex items-start gap-3 rounded-2xl border border-border bg-surface-muted/60 p-4 transition-colors duration-300 hover:border-border-strong"
                >
                  <Award aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
                  <span className="text-sm font-medium leading-relaxed text-foreground">{cert}</span>
                </li>
              ))}
            </ul>
            <p className="mt-auto pt-8 text-sm leading-relaxed text-muted">
              Alongside the machine-learning final year project, I built NUML-branded student and
              attendance management portals with PHP and MySQL.
            </p>
          </SpotlightCard>
        </div>
      </Container>
    </section>
  );
}
