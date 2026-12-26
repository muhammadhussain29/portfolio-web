import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { TOTAL_PROJECT_COUNT } from "@/data/projects";
import { Accent } from "@/components/ui/SectionHeading";
import { ButtonLink } from "@/components/ui/ButtonLink";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

const DESTINATIONS = [
  { href: "/projects", title: "Projects", description: `${TOTAL_PROJECT_COUNT} case studies, from SaaS platforms to GSAP interfaces.` },
  { href: "/services", title: "Services", description: "What I build and how a project runs." },
  { href: "/blog", title: "Blog", description: "Articles on Next.js, identity and authentication." },
  { href: "/contact", title: "Contact", description: "Send a message or find my email." },
];

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main id="main" className="relative isolate flex-1 overflow-hidden pt-32 pb-24 sm:pt-44">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid absolute inset-0" />
          <div className="glow absolute -top-24 left-1/2 h-[30rem] w-[min(56rem,100%)] -translate-x-1/2 opacity-60" />
        </div>
        <Container>
          <p className="motion-rise font-mono text-sm text-muted">404</p>
          <h1 className="motion-rise mt-4 max-w-3xl text-balance text-[2.6rem] leading-[1.05] font-semibold tracking-[-0.03em] text-foreground sm:text-6xl">
            This page <Accent>doesn&apos;t exist.</Accent>
          </h1>
          <p className="motion-rise mt-6 max-w-xl text-lg leading-relaxed text-muted">
            The link may be out of date, or the address may have a typo. These pages are a good place to continue.
          </p>
          <div className="motion-rise mt-8">
            <ButtonLink href="/" size="lg">
              Back to the homepage
            </ButtonLink>
          </div>
          <ul className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DESTINATIONS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="group flex h-full flex-col rounded-3xl border border-border bg-surface p-6 transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-border-strong"
                >
                  <span className="flex items-center justify-between font-semibold text-foreground">
                    {item.title}
                    <ArrowRight aria-hidden className="size-4 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-accent" />
                  </span>
                  <span className="mt-2 text-sm leading-relaxed text-muted">{item.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </main>
      <Footer />
    </>
  );
}
