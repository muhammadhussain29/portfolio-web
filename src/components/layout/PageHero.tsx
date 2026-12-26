import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import type { BreadcrumbItem } from "@/lib/seo";
import { cn } from "@/utils/cn";
import { delay } from "@/utils/style";

interface PageHeroProps {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  /** Optional element above the title (e.g. availability badge). */
  kicker?: ReactNode;
  children?: ReactNode;
  className?: string;
  titleId?: string;
}

/**
 * Shared page header for top-level pages, with one CSS load sequence
 * (reduced-motion aware).
 */
export function PageHero({ title, description, breadcrumbs, kicker, children, className, titleId }: PageHeroProps) {
  return (
    <section
      aria-labelledby={titleId}
      className={cn("pt-28 pb-12 sm:pt-32 sm:pb-14", className)}
    >
      <Container>
        {breadcrumbs ? <Breadcrumbs items={breadcrumbs} className="motion-rise" /> : null}
        {kicker ? (
          <div className="motion-rise mt-6" style={delay(40)}>
            {kicker}
          </div>
        ) : null}
        <h1
          id={titleId}
          className={cn(
            "motion-rise max-w-4xl text-balance text-4xl leading-[1.08] font-semibold tracking-[-0.03em] text-foreground sm:text-5xl lg:text-[3.5rem]",
            kicker ? "mt-4" : "mt-6",
          )}
          style={delay(80)}
        >
          {title}
        </h1>
        {description ? (
          <p className="motion-rise mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-muted" style={delay(160)}>
            {description}
          </p>
        ) : null}
        {children ? (
          <div className="motion-rise mt-8" style={delay(240)}>
            {children}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
