import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { GAMES, type GameSlug } from "@/data/games";
import { OtherGameLink } from "./OtherGameLink";

interface GameLayoutProps {
  slug: GameSlug;
  intro: string;
  /** List items explaining the rules. */
  help: ReactNode;
  footnote: string;
  /** Renders into the `score`, `board` and `actions` grid areas. */
  children: ReactNode;
}

/** Page frame for the board games: board on the left, everything else beside it. */
export function GameLayout({ slug, intro, help, footnote, children }: GameLayoutProps) {
  const game = GAMES.find((entry) => entry.slug === slug) ?? GAMES[0];
  return (
    <>
      <Navbar />
      <main id="main" className="flex-1 pt-24 pb-16 sm:pt-28 sm:pb-20">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <Breadcrumbs
              items={[
                { name: "Home", path: "/" },
                { name: "Games", path: "/games" },
                { name: game.name, path: game.href },
              ]}
            />
            {/* Phones get a shorter header, so the board clears the floating button. */}
            <div className="hidden sm:block">
              <OtherGameLink current={slug} />
            </div>
          </div>

          <div className="mx-auto mt-6 grid max-w-120 grid-cols-1 gap-x-14 gap-y-5 [grid-template-areas:'title'_'score'_'board'_'actions'_'help'] lg:mx-0 lg:max-w-none lg:grid-cols-[min(34rem,calc(100svh-11rem))_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto_1fr] lg:[grid-template-areas:'board_title'_'board_score'_'board_actions'_'board_help']">
            <header className="[grid-area:title]">
              <h1 className="text-4xl font-semibold tracking-tight text-foreground lg:text-6xl">{game.name}</h1>
              <p className="mt-2 hidden max-w-md leading-relaxed text-muted sm:block">{intro}</p>
            </header>

            {children}

            <section aria-labelledby="how-to-title" className="mt-2 max-w-md border-t border-border pt-5 [grid-area:help]">
              <h2 id="how-to-title" className="font-semibold text-foreground">
                How to play
              </h2>
              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-muted">{help}</ul>
              <p className="mt-4 text-sm text-muted">{footnote}</p>
            </section>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
