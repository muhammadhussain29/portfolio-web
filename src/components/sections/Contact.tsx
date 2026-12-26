import { ArrowDownToLine, ArrowRight, ArrowUpRight, Mail, MapPin } from "lucide-react";
import { PROFILE, SOCIAL_LINKS } from "@/data/profile";
import { Container } from "@/components/ui/Container";
import { Accent } from "@/components/ui/SectionHeading";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { CopyButton } from "@/components/ui/CopyButton";
import { SocialIcon } from "@/components/ui/BrandIcons";
import { SpotlightCard } from "@/components/ui/SpotlightCard";

const AUDIENCES = ["Recruiters & hiring teams", "Clients with a product to build", "Developers who want to collaborate"];

export function Contact() {
  const profiles = SOCIAL_LINKS.filter((link) => link.platform !== "email");

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative overflow-hidden py-24 sm:py-32">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_20%,transparent_75%)]" />
        <div data-parallax="0.15" className="glow absolute top-1/2 left-1/2 h-[30rem] w-[min(56rem,100%)] -translate-x-1/2 -translate-y-1/2 opacity-70" />
      </div>

      <Container>
        <div data-reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-muted">
            <span aria-hidden className="h-px w-6 bg-accent" />
            06 — Contact
            <span aria-hidden className="h-px w-6 bg-accent" />
          </p>
          <h2
            id="contact-title"
            className="mt-5 text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl md:text-6xl md:leading-[1.05]"
          >
            Let&apos;s build something <Accent>reliable</Accent> together.
          </h2>
          <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted">
            Whether you&apos;re hiring, planning a product or just want to talk frontend architecture,
            my inbox is open. Use the contact form, send an email or connect with me on LinkedIn.
          </p>
          <ul className="mt-6 flex flex-wrap justify-center gap-2">
            {AUDIENCES.map((audience) => (
              <li
                key={audience}
                className="rounded-full border border-border bg-surface/70 px-3 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur"
              >
                {audience}
              </li>
            ))}
          </ul>
        </div>

        <div data-reveal-group className="mx-auto mt-14 grid max-w-4xl gap-4 md:grid-cols-5">
          {/* Email card */}
          <SpotlightCard
            data-reveal-item
            className="ring-gradient flex flex-col justify-between gap-8 rounded-3xl border border-border bg-surface p-6 card-shadow sm:p-8 md:col-span-3"
          >
            <div>
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Mail aria-hidden className="size-5" />
              </span>
              <p className="mt-5 font-mono text-xs uppercase tracking-[0.18em] text-muted">Email me directly</p>
              <a
                href={`mailto:${PROFILE.email}`}
                className="mt-2 block break-all text-xl font-semibold tracking-tight text-foreground underline-offset-4 transition-colors hover:text-accent hover:underline sm:text-2xl"
              >
                {PROFILE.email}
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <ButtonLink href="/contact" size="lg">
                Send a message
                <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
              </ButtonLink>
              <CopyButton value={PROFILE.email} label="Copy email address" />
            </div>
          </SpotlightCard>

          {/* Profiles card */}
          <div data-reveal-item className="flex flex-col gap-4 md:col-span-2">
            {profiles.map((link) => (
              <a
                key={link.platform}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group ring-gradient flex flex-1 items-center gap-4 rounded-3xl border border-border bg-surface p-5 card-shadow transition-[transform,border-color] duration-500 hover:-translate-y-1"
              >
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-surface-muted text-foreground transition-colors duration-300 group-hover:bg-foreground group-hover:text-background">
                  <SocialIcon platform={link.platform} className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold tracking-tight text-foreground">{link.label}</span>
                  <span className="block truncate font-mono text-xs text-muted">{link.handle}</span>
                </span>
                <ArrowUpRight
                  aria-hidden
                  className="size-5 shrink-0 text-muted transition-[transform,color] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ))}
            <a
              href={PROFILE.resumePath}
              download={PROFILE.resumeFileName}
              className="group ring-gradient flex flex-1 items-center gap-4 rounded-3xl border border-border bg-surface p-5 card-shadow transition-[transform,border-color] duration-500 hover:-translate-y-1"
            >
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-surface-muted text-foreground transition-colors duration-300 group-hover:bg-foreground group-hover:text-background">
                <ArrowDownToLine aria-hidden className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold tracking-tight text-foreground">Resume</span>
                <span className="block truncate font-mono text-xs text-muted">PDF download</span>
              </span>
            </a>
          </div>
        </div>

        <p data-reveal className="mt-10 flex items-center justify-center gap-2 text-sm text-muted">
          <MapPin aria-hidden className="size-4" />
          Based in {PROFILE.location} · {PROFILE.relocation}
        </p>
      </Container>
    </section>
  );
}
