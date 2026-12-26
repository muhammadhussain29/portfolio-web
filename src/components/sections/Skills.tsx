import {
  Code2,
  Database,
  Layers,
  LayoutTemplate,
  Palette,
  Server,
  ShieldCheck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { SKILL_CATEGORIES } from "@/data/skills";
import { Container } from "@/components/ui/Container";
import { Accent, SectionHeading } from "@/components/ui/SectionHeading";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import type { SkillIcon } from "@/types";

const ICONS: Record<SkillIcon, LucideIcon> = {
  languages: Code2,
  frontend: LayoutTemplate,
  backend: Server,
  libraries: Layers,
  databases: Database,
  security: ShieldCheck,
  tools: Wrench,
  design: Palette,
};

export function Skills() {
  return (
    <section
      id="skills"
      aria-labelledby="skills-title"
      className="relative border-y border-border bg-surface-muted/40 py-24 sm:py-32"
    >
      <Container>
        <SectionHeading
          id="skills-title"
          eyebrow="04 — Skills"
          title={
            <>
              A toolkit shaped by <Accent>real projects.</Accent>
            </>
          }
          description="Technologies I have used professionally or in shipped projects — grouped by where they fit in the stack."
        />

        <ul data-reveal-group className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {SKILL_CATEGORIES.map((category) => {
            const Icon = ICONS[category.icon];
            return (
              <li key={category.title} data-reveal-item>
                <SpotlightCard className="group ring-gradient h-full rounded-3xl border border-border bg-surface p-6 card-shadow transition-[transform,border-color] duration-500 hover:-translate-y-1">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-surface-muted text-accent transition-[transform,background-color] duration-500 group-hover:-rotate-6 group-hover:bg-accent-soft">
                      <Icon aria-hidden className="size-[1.1rem]" />
                    </span>
                    <h3 className="font-semibold tracking-tight text-foreground">{category.title}</h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{category.description}</p>
                  <ul className="mt-5 flex flex-wrap gap-1.5" aria-label={`${category.title} skills`}>
                    {category.skills.map((skill) => (
                      <li
                        key={skill}
                        className="rounded-lg border border-border bg-background/60 px-2.5 py-1.5 text-[0.8rem] font-medium text-muted-foreground transition-[color,border-color,background-color,transform] duration-300 hover:-translate-y-0.5 hover:border-accent/40 hover:bg-accent-soft hover:text-foreground"
                      >
                        {skill}
                      </li>
                    ))}
                  </ul>
                </SpotlightCard>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
