import type { ReactNode } from "react";

interface SectionHeadingProps {
  title: string;
  description?: ReactNode;
  id?: string;
}

export function SectionHeading({ title, description, id }: SectionHeadingProps) {
  return (
    <header data-reveal className="flex max-w-2xl flex-col gap-3">
      <h2 id={id} className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        {title}
      </h2>
      {description ? <p className="text-pretty leading-relaxed text-muted sm:text-lg">{description}</p> : null}
    </header>
  );
}
