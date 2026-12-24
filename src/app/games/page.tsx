import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Board } from "@/components/game-2048/Board";
import { Container } from "@/components/ui/Container";
import { GAMES, type GameEntry } from "@/data/games";
import type { Tile } from "@/lib/game-2048/engine";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Games",
  description: "Two small browser games for a short break: the 2048 number puzzle and M9 Night Run, an arcade racer. No sign-up, nothing to install.",
  path: "/games",
  keywords: ["browser games", "2048", "arcade racing game"],
});

const PREVIEW_ROWS = [
  [2, 0, 4, 2],
  [16, 8, 32, 4],
  [64, 128, 256, 16],
  [2048, 1024, 512, 128],
];

const PREVIEW_TILES: Tile[] = PREVIEW_ROWS.flatMap((values, row) => values.map((value, col) => ({ id: row * 4 + col, value, row, col }))).filter((tile) => tile.value);

function Preview({ slug }: { slug: GameEntry["slug"] }) {
  if (slug === "night-run") {
    return (
      <Image
        src="/games/night-run.jpg"
        alt=""
        width={1280}
        height={960}
        sizes="(min-width: 1024px) 36rem, 100vw"
        className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none"
      />
    );
  }
  return (
    <div className="flex size-full items-center justify-center bg-accent-soft">
      <div className="w-[min(66%,20rem)] transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none">
        <Board tiles={PREVIEW_TILES} />
      </div>
    </div>
  );
}

export default function GamesPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="flex-1 pt-24 pb-16 sm:pt-28 sm:pb-20">
        <Container>
          <Breadcrumbs
            items={[
              { name: "Home", path: "/" },
              { name: "Games", path: "/games" },
            ]}
          />
          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">Games</h1>
          <p className="mt-3 max-w-xl leading-relaxed text-muted">Two small games for a short break: one to think about, one to react to.</p>

          <ul className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {GAMES.map((game) => (
              <li key={game.slug}>
                <Link
                  href={game.href}
                  className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface transition-colors duration-200 hover:border-border-strong"
                >
                  <div className="aspect-4/3 overflow-hidden border-b border-border">
                    <Preview slug={game.slug} />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="text-2xl font-semibold tracking-tight text-foreground">{game.name}</h2>
                    <p className="mt-1 text-sm text-muted">
                      {game.kind}, {game.controls.toLowerCase()}
                    </p>
                    <p className="mt-3 leading-relaxed text-muted-foreground">{game.summary}</p>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-accent">
                      Play
                      <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </span>
                  </div>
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
