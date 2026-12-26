import { ArrowDownToLine, ArrowRight, ArrowUpRight, Mail, MapPin } from "lucide-react";
import { PROFILE, SOCIAL_LINKS } from "@/data/profile";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { CopyButton } from "@/components/ui/CopyButton";
import { SocialIcon } from "@/components/ui/BrandIcons";

export function Contact() {
  const profiles = SOCIAL_LINKS.filter((link) => link.platform !== "email");

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative border-t border-border py-20 sm:py-28">
      <Container>
        <div data-reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <h2 id="contact-title" className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Get in touch
          </h2>
          <p className="mt-4 max-w-xl text-pretty text-lg leading-relaxed text-muted">
            If you are hiring, need something built or want to talk about frontend work, write to me by
            form or email. LinkedIn works too.
          </p>
        </div>

        <div data-reveal-group className="mx-auto mt-14 grid max-w-4xl gap-4 md:grid-cols-5">
          {/* Email card */}
          <div
            data-reveal-item
            className="flex flex-col justify-between gap-8 rounded-2xl border border-border bg-surface p-6 card-shadow sm:p-8 md:col-span-3"
          >
            <div>
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Mail aria-hidden className="size-5" />
              </span>
              <p className="mt-5 text-sm text-muted">Email me directly</p>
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
          </div>

          {/* Profiles card */}
          <div data-reveal-item className="flex flex-col gap-4 md:col-span-2">
            {profiles.map((link) => (
              <a
                key={link.platform}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-1 items-center gap-4 rounded-2xl border border-border bg-surface p-5 card-shadow transition-colors duration-300 hover:border-border-strong"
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
              className="group flex flex-1 items-center gap-4 rounded-2xl border border-border bg-surface p-5 card-shadow transition-colors duration-300 hover:border-border-strong"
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
