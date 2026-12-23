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
 * Shared page header for top-level pages, matching /projects: grid texture,
 * one soft glow and a single CSS load sequence (reduced-motion aware).
 */
export function PageHero({ title, description, breadcrumbs, kicker, children, className, titleId }: PageHeroProps) {
  return (
    <section
      aria-labelledby={titleId}
      className={cn("relative isolate overflow-hidden pt-32 pb-14 sm:pt-40 sm:pb-16", className)}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid absolute inset-0" />
        <div
          data-parallax="0.2"
          className="glow absolute -top-24 left-1/2 h-[34rem] w-[min(60rem,100%)] -translate-x-1/2 opacity-70"
        />
      </div>
      <Container>
        {breadcrumbs ? <Breadcrumbs items={breadcrumbs} className="motion-rise" /> : null}
        {kicker ? (
          <div className="motion-rise mt-8" style={delay(40)}>
            {kicker}
          </div>
        ) : null}
        <h1
          id={titleId}
          className={cn(
            "motion-rise max-w-4xl text-balance text-[2.6rem] leading-[1.05] font-semibold tracking-[-0.03em] text-foreground sm:text-6xl lg:text-[4.25rem]",
            kicker ? "mt-5" : "mt-8",
          )}
          style={delay(80)}
        >
          {title}
        </h1>
        {description ? (
          <p className="motion-rise mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-muted" style={delay(160)}>
            {description}
          </p>
        ) : null}
        {children ? (
          <div className="motion-rise mt-10" style={delay(240)}>
            {children}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
