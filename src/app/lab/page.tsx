import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { PageHero } from "@/components/layout/PageHero";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { Accent } from "@/components/ui/SectionHeading";
import { AskPortfolio } from "@/components/lab/AskPortfolio";
import { Gatekeeper } from "@/components/lab/Gatekeeper";
import { buildKnowledgeBase } from "@/lib/ask/knowledge";
import { pageMetadata } from "@/lib/seo";

const DESCRIPTION =
  "Two small experiments: a rule-based assistant that answers questions about Muhammad Hussain's work from this site's data, and Gatekeeper, a 45-second game about API authorization.";

export const metadata = pageMetadata({
  title: "Lab",
  description: DESCRIPTION,
  path: "/lab",
  keywords: ["portfolio assistant", "authorization game", "HTTP 401 vs 403", "RBAC", "interactive demo"],
});

const EXPERIMENTS = [
  { label: "Ask this portfolio", detail: "Questions in, sourced answers out", href: "#ask" },
  { label: "Gatekeeper", detail: "200, 401 or 403, against the clock", href: "#gatekeeper" },
  { label: "RBAC Playground", detail: "Roles and permissions in a mock dashboard", href: "/rbac-playground" },
];

const HOW_IT_WORKS = [
  { title: "Normalise", body: "The question is lowercased and obvious typos in longer words are corrected against a known vocabulary." },
  { title: "Match", body: "Whole words and phrases are matched to technologies, projects, companies and topics. \"React Native\" never counts as React." },
  { title: "Answer", body: "The reply is composed from the same data files the site renders, with links to the source pages. Unknown topics get an honest \"not listed\"." },
];

export default function LabPage() {
  const knowledge = buildKnowledgeBase();

  return (
    <>
      <Navbar />
      <main id="main" className="flex-1">
        <PageHero
          titleId="lab-title"
          breadcrumbs={[
            { name: "Home", path: "/" },
            { name: "Lab", path: "/lab" },
          ]}
          kicker={<Badge tone="accent">Runs in your browser</Badge>}
          title={
            <>
              Small experiments, <Accent>built to be used.</Accent>
            </>
          }
          description="Ask the portfolio a question, or spend 45 seconds as an API's authorization layer. Nothing here calls a server or a language model."
          className="pb-8 sm:pb-10"
        />

        <Container className="pb-14">
          <nav aria-label="Experiments">
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {EXPERIMENTS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex h-full items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 transition-colors duration-200 hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>
                      <span className="block text-sm font-medium text-foreground">{item.label}</span>
                      <span className="block text-xs text-muted">{item.detail}</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="size-4 shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Container>

        <section id="ask" aria-labelledby="ask-title" className="scroll-mt-24 border-t border-border py-16 sm:py-20">
          <Container>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)] lg:gap-14">
              <div>
                <h2 id="ask-title" className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  Ask this portfolio
                </h2>
                <p className="mt-4 max-w-md leading-relaxed text-muted">
                  An AI-inspired assistant for recruiters and clients in a hurry. It is a simulation: a small rule-based
                  engine, not a language model, so it can only say what this site already says.
                </p>
                <ol className="mt-8 grid gap-5">
                  {HOW_IT_WORKS.map((step, index) => (
                    <li key={step.title} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-3">
                      <span
                        aria-hidden
                        className="flex size-7 items-center justify-center rounded-full border border-border font-mono text-xs text-muted"
                      >
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-foreground">{step.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <AskPortfolio knowledge={knowledge} />
            </div>
          </Container>
        </section>

        <section
          id="gatekeeper"
          aria-labelledby="gatekeeper-title"
          className="scroll-mt-24 border-t border-border bg-surface-muted/40 py-16 sm:py-20"
        >
          <Container>
            <div className="max-w-2xl">
              <h2 id="gatekeeper-title" className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Gatekeeper
              </h2>
              <p className="mt-4 leading-relaxed text-muted">
                A 45-second round as the authorization layer of a billing API. Send back 200 when the role has the
                permission, 403 when it doesn&apos;t, and, once tokens start expiring, 401 before you even look at the
                role. Streaks multiply your score; fast answers earn a bonus.
              </p>
            </div>
            <div className="mt-10">
              <Gatekeeper />
            </div>
            <p className="mt-4 text-xs text-muted">
              Keyboard: 1, 2 and 3 answer while a round is running. Your best score is kept in this browser only.
            </p>
          </Container>
        </section>
      </main>
      <Footer />
    </>
  );
}
