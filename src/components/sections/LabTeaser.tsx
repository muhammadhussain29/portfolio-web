import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";

const LINKS = [
  { label: "Ask this portfolio", href: "/lab#ask" },
  { label: "Play Gatekeeper", href: "/lab#gatekeeper" },
  { label: "RBAC Playground", href: "/rbac-playground" },
];

/** A slim pointer to the interactive pieces, between Education and Contact. */
export function LabTeaser() {
  return (
    <aside aria-labelledby="lab-teaser-title" className="pb-4">
      <Container>
        <div
          data-reveal
          className="flex flex-col gap-4 rounded-2xl border border-border bg-surface/70 px-5 py-4 backdrop-blur-sm md:flex-row md:items-center md:justify-between"
        >
          <div>
            <h2 id="lab-teaser-title" className="text-sm font-semibold text-foreground">
              Rather try than read?
            </h2>
            <p className="mt-0.5 text-sm text-muted">Three small experiments that run in your browser.</p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="group inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-sm text-muted-foreground transition-colors duration-200 hover:border-border-strong hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {link.label}
                  <ArrowRight aria-hidden className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </aside>
  );
}
