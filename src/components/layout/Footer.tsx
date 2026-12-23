import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { FOOTER_LINKS, NAV_ITEMS, SITE_CONFIG } from "@/lib/config";
import { PROFILE, SOCIAL_LINKS } from "@/data/profile";
import { Container } from "@/components/ui/Container";
import { SocialIcon } from "@/components/ui/BrandIcons";
import { AvailabilityBadge } from "@/components/ui/AvailabilityBadge";
import { BrandMark } from "@/components/layout/BrandMark";

const linkClass = "text-sm text-muted-foreground transition-colors hover:text-foreground";

export function Footer() {
  return (
    <footer className="relative border-t border-border bg-surface-muted/40">
      <Container className="py-14 sm:py-16">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_auto] md:gap-12">
          <div>
            <Link href="/#home" className="group inline-flex items-center gap-2.5 rounded-lg">
              <BrandMark />
              <span className="font-semibold tracking-tight text-foreground">{PROFILE.name}</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              Software developer building secure, scalable and accessible web applications with
              Next.js, React and TypeScript.
            </p>
            <AvailabilityBadge className="mt-5" />
            <ul className="mt-6 flex items-center gap-2" aria-label="Social profiles">
              {SOCIAL_LINKS.map((link) => (
                <li key={link.platform}>
                  <a
                    href={link.href}
                    aria-label={link.label}
                    {...(link.platform === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                    className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground transition-[color,border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-border-strong hover:text-foreground"
                  >
                    <SocialIcon platform={link.platform} className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-labelledby="footer-pages">
            <p id="footer-pages" className="text-sm font-semibold text-foreground">
              Pages
            </p>
            <ul className="mt-4 grid gap-2.5">
              {NAV_ITEMS.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-more">
            <p id="footer-more" className="text-sm font-semibold text-foreground">
              More
            </p>
            <ul className="mt-4 grid gap-2.5">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  {link.href.endsWith(".xml") ? (
                    <a href={link.href} className={linkClass}>
                      {link.label}
                    </a>
                  ) : (
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
              <li>
                <a href={PROFILE.resumePath} download={PROFILE.resumeFileName} className={linkClass}>
                  Resume (PDF)
                </a>
              </li>
            </ul>
          </nav>

          <div className="flex md:justify-end">
            <a
              href="#top"
              className="group inline-flex h-fit items-center gap-2.5 rounded-full border border-border bg-surface py-2 pr-2 pl-4 text-sm font-medium text-foreground transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-border-strong"
            >
              Back to top
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-foreground text-background transition-transform duration-500 group-hover:-translate-y-0.5">
                <ArrowUp aria-hidden className="size-4" />
              </span>
            </a>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {SITE_CONFIG.copyrightYear} {PROFILE.name}. All rights reserved.
          </p>
          <p>Built with Next.js, TypeScript, Tailwind CSS and GSAP.</p>
        </div>
      </Container>
    </footer>
  );
}
