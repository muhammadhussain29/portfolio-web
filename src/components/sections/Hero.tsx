import { ArrowDownToLine, ArrowRight, MapPin } from "lucide-react";
import { PROFILE, SOCIAL_LINKS } from "@/data/profile";
import { CORE_STACK } from "@/data/skills";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { SocialIcon } from "@/components/ui/BrandIcons";
import { AccessMatrix, CodeWindow } from "@/components/sections/hero/CodeWindow";
import { cn } from "@/utils/cn";
import { cssVars, delay } from "@/utils/style";
import { DepthStage } from "@/components/motion/DepthStage";

/** Floating labels; `z` is their depth (px) in front of the code window on large screens. */
const FLOATING_CHIPS = [
  { label: "Next.js", className: "-top-4 right-8", delayMs: 0, z: 90 },
  { label: "TypeScript", className: "bottom-12 -right-6", delayMs: 900, z: 130 },
  { label: "SSO · MFA", className: "-top-4 left-10", delayMs: 1600, z: 60 },
];

export function Hero() {
  const socials = SOCIAL_LINKS.filter((link) => link.platform !== "email");

  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden pt-32 pb-20 sm:pt-40 md:pb-28 lg:pt-44"
    >
      {/* Background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid absolute inset-0" />
        <div data-parallax="0.25" className="glow absolute -top-24 left-1/2 h-[38rem] w-[min(68rem,100%)] -translate-x-1/2 opacity-80" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-background" />
      </div>

      <Container className="grid grid-cols-1 items-center gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
        {/* Copy */}
        <div className="flex flex-col items-start">
          <p
            className="motion-rise inline-flex items-center gap-2.5 rounded-full border border-border bg-surface/70 py-1.5 pr-3.5 pl-2 text-xs font-medium text-muted-foreground backdrop-blur"
            style={delay(0)}
          >
            <span className="relative flex size-2">
              <span className="motion-pulse-ring absolute inset-0 rounded-full bg-accent-2" />
              <span className="relative size-2 rounded-full bg-accent-2" />
            </span>
            {PROFILE.currentTitle} at {PROFILE.currentCompany}
          </p>

          <h1 id="hero-title" className="mt-7 flex flex-col gap-1">
            <span
              className="motion-rise text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.035em] text-foreground sm:text-6xl lg:text-[4.5rem]"
              style={delay(80)}
            >
              {PROFILE.name}
            </span>
            <span
              className="motion-rise font-display text-[2.4rem] leading-[1.05] italic text-accent sm:text-[3.4rem] lg:text-[4rem]"
              style={delay(160)}
            >
              {PROFILE.role}.
            </span>
          </h1>

          <p
            className="motion-rise mt-7 max-w-xl text-pretty text-lg leading-snug font-medium tracking-tight text-foreground sm:text-xl"
            style={delay(260)}
          >
            I engineer secure, scalable frontends for enterprise products — from permission-aware
            dashboards to SSO and MFA authentication flows.
          </p>

          <p
            className="motion-rise mt-4 max-w-xl text-pretty text-[0.98rem] leading-relaxed text-muted"
            style={delay(340)}
          >
            Frontend-focused full-stack developer working with Next.js, React and TypeScript. I turn
            Figma designs and complex requirements into reusable component systems, clean
            architecture and fast, accessible user experiences.
          </p>

          <div className="motion-rise mt-9 flex flex-wrap items-center gap-3" style={delay(420)}>
            <ButtonLink href="#projects" size="lg">
              Explore My Work
              <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
            </ButtonLink>
            <ButtonLink
              href={PROFILE.resumePath}
              download={PROFILE.resumeFileName}
              variant="secondary"
              size="lg"
            >
              <ArrowDownToLine aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-y-0.5" />
              Download Resume
            </ButtonLink>
          </div>

          <div
            className="motion-rise mt-9 flex flex-wrap items-center gap-x-6 gap-y-4 text-sm text-muted"
            style={delay(500)}
          >
            <ul className="flex items-center gap-2" aria-label="Social profiles">
              {socials.map((link) => (
                <li key={link.platform}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${link.label} profile`}
                    className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-surface/70 text-muted-foreground transition-[color,border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-border-strong hover:text-foreground"
                  >
                    <SocialIcon platform={link.platform} className="size-[1.05rem]" />
                  </a>
                </li>
              ))}
            </ul>
            <span aria-hidden className="hidden h-5 w-px bg-border sm:block" />
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden className="size-4" />
              Hyderabad, Pakistan · {PROFILE.relocation}
            </span>
          </div>
        </div>

        {/* Visual */}
        <div className="motion-rise relative mx-auto w-full max-w-lg sm:mb-28 lg:max-w-none" style={delay(380)}>
          {/* The page's one 3D moment: layered depth that eases toward the pointer. */}
          <DepthStage>
            <div className="depth-layer relative">
              <CodeWindow />
              {FLOATING_CHIPS.map((chip) => (
                <span
                  key={chip.label}
                  aria-hidden
                  className={cn("depth-layer absolute hidden md:block", chip.className)}
                  style={cssVars({ "--z": `${chip.z}px` })}
                >
                  <span
                    className="motion-float inline-flex rounded-full border border-border bg-surface-elevated/90 px-3 py-1.5 font-mono text-[0.7rem] text-muted-foreground card-shadow backdrop-blur-xl"
                    style={delay(chip.delayMs)}
                  >
                    {chip.label}
                  </span>
                </span>
              ))}
              <div
                className="depth-layer absolute -bottom-36 -left-4 hidden sm:block lg:left-2"
                style={cssVars({ "--z": "70px" })}
              >
                <AccessMatrix className="motion-float" />
              </div>
            </div>
          </DepthStage>
        </div>
      </Container>

      {/* Core stack strip */}
      <Container className="mt-24 sm:mt-28">
        <div className="motion-fade flex flex-col items-center gap-5 sm:flex-row sm:justify-between" style={delay(700)}>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">Core stack</p>
          <ul className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3 sm:justify-end">
            {CORE_STACK.map((tech) => (
              <li
                key={tech}
                className="text-[0.95rem] font-medium tracking-tight text-muted-foreground transition-colors duration-300 hover:text-foreground"
              >
                {tech}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
