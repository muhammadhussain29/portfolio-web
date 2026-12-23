import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface CaseStudySectionProps {
  id: string;
  number: string;
  title: string;
  description?: string;
  children: ReactNode;
}

/** Numbered case-study section with an anchor target for the table of contents. */
export function CaseStudySection({ id, number, title, description, children }: CaseStudySectionProps) {
  const headingId = `${id}-title`;
  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-28">
      <header data-reveal className="mb-6 flex items-baseline gap-4">
        <span className="font-mono text-sm text-accent">{number}</span>
        <div>
          <h2 id={headingId} className="text-2xl font-semibold tracking-tight text-foreground sm:text-[1.75rem]">
            {title}
          </h2>
          {description ? <p className="mt-1.5 text-sm text-muted">{description}</p> : null}
        </div>
      </header>
      <div data-reveal>{children}</div>
    </section>
  );
}

interface BulletListProps {
  items: string[];
  tone?: "neutral" | "accent";
}

export function BulletList({ items, tone = "neutral" }: BulletListProps) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3.5 leading-relaxed text-muted-foreground">
          <span
            aria-hidden
            className={cn(
              "mt-[0.6rem] h-px w-4 shrink-0",
              tone === "accent" ? "bg-accent" : "bg-border-strong",
            )}
          />
          <span className="text-pretty">{item}</span>
        </li>
      ))}
    </ul>
  );
}
