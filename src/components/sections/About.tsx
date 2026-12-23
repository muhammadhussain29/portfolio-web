import {
  Blocks,
  Gauge,
  GraduationCap,
  KeyRound,
  Layers,
  MapPin,
  PenTool,
  Plug,
  Rocket,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { EDUCATION, PROFILE } from "@/data/profile";
import { EXPERIENCE } from "@/data/experience";
import { TOTAL_PROJECT_COUNT } from "@/data/projects";
import { Container } from "@/components/ui/Container";
import { Accent, SectionHeading } from "@/components/ui/SectionHeading";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { cn } from "@/utils/cn";

const PRINCIPLES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Blocks,
    title: "Reusable by default",
    body: "Component-based architecture and design systems that scale with the product, not against it.",
  },
  {
    icon: Layers,
    title: "Modular & clean",
    body: "Clear boundaries, typed contracts and maintainable code that teams can confidently extend.",
  },
  {
    icon: Gauge,
    title: "Performance & accessibility",
    body: "Responsive, cross-browser interfaces that load fast and work for everyone.",
  },
];

const LIFECYCLE: { icon: LucideIcon; label: string }[] = [
  { icon: Sparkles, label: "Requirements" },
  { icon: PenTool, label: "UI/UX in Figma" },
  { icon: Blocks, label: "Components" },
  { icon: Plug, label: "API integration" },
  { icon: Rocket, label: "Delivery" },
];

const FOCUS: { icon: LucideIcon; label: string }[] = [
  { icon: ShieldCheck, label: "RBAC & permission management" },
  { icon: KeyRound, label: "SSO, MFA & Keycloak authentication" },
  { icon: Layers, label: "Enterprise dashboards & user management" },
];

const FACTS = [
  { value: EDUCATION.cgpa, label: "CGPA · BS Computer Science" },
  { value: String(EXPERIENCE.length), label: "Companies worked with" },
  { value: String(TOTAL_PROJECT_COUNT), label: "Projects built & documented" },
];

const cardBase =
  "ring-gradient rounded-3xl border border-border bg-surface p-6 card-shadow transition-[transform,border-color] duration-500 hover:-translate-y-1 sm:p-8";

export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="relative py-24 sm:py-32">
      <Container>
        <SectionHeading
          id="about-title"
          eyebrow="01 — About"
          title={
            <>
              A developer who cares about <Accent>how</Accent> software is built.
            </>
          }
          description="Computer Science graduate and frontend-focused full-stack developer, building scalable, user-friendly and high-performance web applications."
        />

        <div data-reveal-group className="mt-14 grid gap-4 md:grid-cols-6 lg:gap-5">
          {/* Introduction */}
          <SpotlightCard data-reveal-item className={cn(cardBase, "md:col-span-4")}>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">Introduction</p>
            <div className="mt-5 space-y-4 text-pretty text-[1.05rem] leading-relaxed text-muted-foreground">
              <p>
                I&apos;m <strong className="font-semibold text-foreground">{PROFILE.name}</strong>, a
                software developer with hands-on experience building modern web applications, SaaS
                platforms, dashboards and management systems using React.js, Next.js, TypeScript and
                the MERN stack.
              </p>
              <p>
                Today I work as a{" "}
                <strong className="font-semibold text-foreground">
                  {PROFILE.currentTitle} at {PROFILE.currentCompany}
                </strong>
                , developing enterprise web applications — scalable dashboards, user management, RBAC
                and permission modules, SSO / MFA authentication with Keycloak, and Arabic/English
                interfaces with full RTL support.
              </p>
            </div>
          </SpotlightCard>

          {/* Facts */}
          <SpotlightCard
            data-reveal-item
            className={cn(cardBase, "flex flex-col justify-between gap-6 md:col-span-2")}
          >
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">At a glance</p>
            <dl className="grid grid-cols-3 gap-4 md:grid-cols-1 md:gap-5">
              {FACTS.map((fact) => (
                <div key={fact.label} className="flex flex-col gap-1">
                  <dt className="order-2 text-xs leading-snug text-muted sm:text-sm">{fact.label}</dt>
                  <dd className="order-1 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </SpotlightCard>

          {/* Approach */}
          <SpotlightCard data-reveal-item className={cn(cardBase, "md:col-span-3")}>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">How I build</p>
            <ul className="mt-6 space-y-5">
              {PRINCIPLES.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-4">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-muted text-accent">
                    <Icon aria-hidden className="size-[1.1rem]" />
                  </span>
                  <div>
                    <h3 className="font-semibold tracking-tight text-foreground">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </SpotlightCard>

          {/* What I enjoy */}
          <SpotlightCard data-reveal-item className={cn(cardBase, "md:col-span-3")}>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">What I enjoy</p>
            <p className="mt-5 text-pretty leading-relaxed text-muted-foreground">
              Working across the whole frontend lifecycle — from understanding requirements and
              designing interfaces to building reusable components, integrating APIs and delivering
              maintainable applications.
            </p>
            <ol className="mt-7 flex flex-wrap items-center gap-2">
              {LIFECYCLE.map(({ icon: Icon, label }, index) => (
                <li key={label} className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted/70 px-3 py-1.5 text-xs font-medium text-muted-foreground">
                    <Icon aria-hidden className="size-3.5 text-accent" />
                    {label}
                  </span>
                  {index < LIFECYCLE.length - 1 ? (
                    <span aria-hidden className="h-px w-3 bg-border-strong" />
                  ) : null}
                </li>
              ))}
            </ol>
          </SpotlightCard>

          {/* Technical focus */}
          <SpotlightCard data-reveal-item className={cn(cardBase, "md:col-span-2")}>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">Technical focus</p>
            <ul className="mt-6 space-y-3.5">
              {FOCUS.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-start gap-3 text-sm font-medium text-foreground">
                  <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                  {label}
                </li>
              ))}
            </ul>
          </SpotlightCard>

          {/* Growth & goals */}
          <SpotlightCard data-reveal-item className={cn(cardBase, "md:col-span-2")}>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">Growth</p>
            <p className="mt-5 text-pretty text-sm leading-relaxed text-muted-foreground">
              From frontend intern in 2025 to full-stack developer — promoted from intern at The Byte
              Pulse based on performance — and now junior software engineer. I&apos;m focused on deepening my craft in frontend
              architecture and enterprise-grade application engineering, and I&apos;m always keen to
              connect with teams building impactful digital products.
            </p>
          </SpotlightCard>

          {/* Education + location */}
          <SpotlightCard
            data-reveal-item
            className={cn(cardBase, "flex flex-col justify-between gap-6 md:col-span-2")}
          >
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">Education</p>
              <div className="mt-5 flex items-start gap-3">
                <GraduationCap aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
                <p className="text-sm leading-relaxed text-muted-foreground">
                  <span className="font-semibold text-foreground">BS Computer Science</span>
                  <br />
                  {EDUCATION.shortName}, {EDUCATION.campus} · CGPA {EDUCATION.cgpa}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-t border-border pt-5">
              <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
              <p className="text-sm leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">{PROFILE.location}</span>
                <br />
                {PROFILE.relocation}
              </p>
            </div>
          </SpotlightCard>
        </div>
      </Container>
    </section>
  );
}
