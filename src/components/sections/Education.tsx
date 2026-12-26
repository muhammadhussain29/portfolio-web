import { EDUCATION } from "@/data/profile";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function Education() {
  return (
    <section id="education" aria-labelledby="education-title" className="relative py-20 sm:py-28">
      <Container>
        <SectionHeading id="education-title" title="Education" />

        <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-20">
          <div data-reveal>
            <h3 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {EDUCATION.institution} ({EDUCATION.shortName})
            </h3>
            <p className="mt-2 text-muted-foreground">
              {EDUCATION.degree}, {EDUCATION.campus}
            </p>
            <p className="mt-1 text-sm text-muted">
              {EDUCATION.period} · {EDUCATION.status} · CGPA {EDUCATION.cgpa}
            </p>

            <div className="mt-8 border-l-2 border-accent/50 pl-5">
              <p className="text-sm text-muted">Final year project</p>
              <h4 className="mt-1 font-semibold tracking-tight text-foreground">{EDUCATION.finalYearProject.title}</h4>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">{EDUCATION.finalYearProject.description}</p>
            </div>
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted">
              I also built student and attendance management portals for NUML with PHP and MySQL.
            </p>
          </div>

          <div data-reveal>
            <h3 className="font-semibold tracking-tight text-foreground">Certifications</h3>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {EDUCATION.certifications.map((cert) => (
                <li key={cert} className="py-3.5 text-sm leading-relaxed text-muted-foreground">
                  {cert}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
