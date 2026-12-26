import { SKILL_CATEGORIES } from "@/data/skills";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function Skills() {
  return (
    <section
      id="skills"
      aria-labelledby="skills-title"
      className="relative border-y border-border bg-surface-muted/40 py-20 sm:py-28"
    >
      <Container>
        <SectionHeading id="skills-title" title="Skills" description="Tools I have used at work or in the projects on this site." />

        <ul className="mt-10 grid gap-x-12 md:grid-cols-2">
          {SKILL_CATEGORIES.map((category) => (
            <li key={category.title} data-reveal className="border-t border-border py-6">
              <h3 className="font-semibold tracking-tight text-foreground">{category.title}</h3>
              <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`${category.title} skills`}>
                {category.skills.map((skill) => (
                  <li key={skill} className="rounded-md border border-border bg-surface px-2.5 py-1 text-[0.8rem] font-medium text-muted-foreground">
                    {skill}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
