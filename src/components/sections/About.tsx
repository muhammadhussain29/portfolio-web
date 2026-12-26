import { ENJOYS, FOCUS_AREAS } from "@/data/about";
import { EDUCATION, PROFILE } from "@/data/profile";
import { TOTAL_PROJECT_COUNT } from "@/data/projects";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

const FACTS = [
  { label: "Current role", value: `${PROFILE.currentTitle}, ${PROFILE.currentCompany}` },
  { label: "Main areas", value: FOCUS_AREAS.join(", ") },
  { label: "Degree", value: `BS Computer Science, ${EDUCATION.shortName} ${EDUCATION.campus}, CGPA ${EDUCATION.cgpa}` },
  { label: "Projects", value: `${TOTAL_PROJECT_COUNT} on this site, each with a case study` },
  { label: "Location", value: `${PROFILE.location}. ${PROFILE.relocation}` },
];

export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="relative border-t border-border py-20 sm:py-28">
      <Container>
        <SectionHeading id="about-title" title="About me" />

        <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-20">
          <div data-reveal className="max-w-2xl space-y-5 text-pretty text-[1.05rem] leading-relaxed text-muted-foreground">
            <p>
              I started as a frontend intern in 2025, joined The Byte Pulse as an intern and was promoted
              to developer there. I now work at {PROFILE.currentCompany} on enterprise web applications:
              dashboards, user management, permission modules and sign-in with Keycloak. Many of those
              screens run in both Arabic and English, so right-to-left layout is part of the normal work.
            </p>
            <p>
              Before that I built SaaS platforms and management systems with React, Next.js and the MERN
              stack, including the APIs and the database side.
            </p>
            <p>
              <span className="font-medium text-foreground">What I like most:</span>{" "}
              {ENJOYS.charAt(0).toLowerCase() + ENJOYS.slice(1)}
            </p>
          </div>

          <dl data-reveal className="divide-y divide-border border-y border-border">
            {FACTS.map((fact) => (
              <div key={fact.label} className="grid gap-1 py-4 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-sm text-muted">{fact.label}</dt>
                <dd className="text-sm leading-relaxed font-medium text-foreground">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </section>
  );
}
