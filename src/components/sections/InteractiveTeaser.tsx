import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { OpenAssistantButton } from "@/components/assistant/OpenAssistantButton";
import { Container } from "@/components/ui/Container";

const linkClass =
  "group inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-sm text-muted-foreground transition-colors duration-200 hover:border-border-strong hover:text-foreground";

const arrow = <ArrowRight aria-hidden className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />;

/** A slim pointer to the interactive pieces, between Education and Contact. */
export function InteractiveTeaser() {
  return (
    <aside aria-labelledby="interactive-teaser-title" className="pb-4">
      <Container>
        <div
          data-reveal
          className="flex flex-col gap-4 rounded-2xl border border-border bg-surface/70 px-5 py-4 backdrop-blur-sm md:flex-row md:items-center md:justify-between"
        >
          <div>
            <h2 id="interactive-teaser-title" className="text-sm font-semibold text-foreground">
              Rather try than read?
            </h2>
            <p className="mt-0.5 text-sm text-muted">Edit an access policy, ask a question, or play a quick game.</p>
          </div>
          <ul className="flex flex-wrap gap-2">
            <li>
              <Link href="/rbac-playground" className={linkClass}>
                RBAC Playground
                {arrow}
              </Link>
            </li>
            <li>
              <OpenAssistantButton className={linkClass}>
                Ask the assistant
                {arrow}
              </OpenAssistantButton>
            </li>
            <li>
              <Link href="/games" className={linkClass}>
                Games
                {arrow}
              </Link>
            </li>
          </ul>
        </div>
      </Container>
    </aside>
  );
}
