import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Game2048 } from "@/components/game-2048/Game2048";
import { OtherGameLink } from "@/components/games/OtherGameLink";
import { Container } from "@/components/ui/Container";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "2048",
  description: "Play 2048 in the browser: slide the tiles, join matching numbers and reach 2048. Works with arrow keys or swipes, with undo and a saved best score.",
  path: "/games/2048",
  keywords: ["2048", "puzzle game", "browser game"],
});

export default function Game2048Page() {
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
                { name: "2048", path: "/games/2048" },
              ]}
            />
            <OtherGameLink current="2048" />
          </div>

          <div className="mx-auto mt-6 grid max-w-120 grid-cols-1 gap-x-14 gap-y-5 [grid-template-areas:'title'_'score'_'board'_'actions'_'help'] lg:mx-0 lg:max-w-none lg:grid-cols-[min(34rem,calc(100svh-11rem))_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto_1fr] lg:[grid-template-areas:'board_title'_'board_score'_'board_actions'_'board_help']">
            <header className="[grid-area:title]">
              <h1 className="text-4xl font-semibold tracking-tight text-foreground lg:text-6xl">2048</h1>
              <p className="mt-2 max-w-md leading-relaxed text-muted">Slide the tiles, join the ones that match, and keep going until you make 2048.</p>
            </header>

            <Game2048 />

            <section aria-labelledby="how-to-title" className="mt-2 max-w-md border-t border-border pt-5 [grid-area:help]">
              <h2 id="how-to-title" className="font-semibold text-foreground">
                How to play
              </h2>
              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-muted">
                <li>
                  <span className="pointer-coarse:hidden">Press an arrow key and every tile slides that way.</span>
                  <span className="hidden pointer-coarse:inline">Swipe on the board and every tile slides that way.</span>
                </li>
                <li>Two tiles with the same number join into one worth both. That number is added to your score.</li>
                <li>Each move adds a new tile. The game ends when the board is full and nothing matches.</li>
                <li>Restart replays the same opening tiles. New game deals different ones.</li>
              </ul>
              <p className="mt-4 text-sm text-muted">Your best score stays in this browser.</p>
            </section>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
