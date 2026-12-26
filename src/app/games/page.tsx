import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Flag, Zap } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Board } from "@/components/games/2048/Board";
import { Container } from "@/components/ui/Container";
import { ROW_COLOURS } from "@/components/games/brick-breaker/draw";
import { Light } from "@/components/games/lights-out/Light";
import { LudoBoard, TokenArt } from "@/components/games/ludo/art";
import { CardArt } from "@/components/games/memory-match/CardArt";
import { MarkArt } from "@/components/games/tic-tac-toe/MarkArt";
import { GAMES, type GameSlug } from "@/data/games";
import type { Tile } from "@/lib/games/2048/engine";
import { press, type Lights } from "@/lib/games/lights-out";
import { spotOf, type Colour } from "@/lib/games/ludo";
import type { CardSymbol } from "@/lib/games/memory-match";
import type { Cells } from "@/lib/games/tic-tac-toe";
import { cn } from "@/utils/cn";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Games",
  description: "Small browser games for a short break: a racer, Ludo, 2048, Snake, Minesweeper, Memory Match, Tic Tac Toe, Brick Breaker, Lights Out and a reaction test.",
  path: "/games",
  keywords: ["browser games", "2048", "arcade racing game", "memory game", "reaction time test", "tic tac toe", "ludo", "snake", "minesweeper", "brick breaker", "lights out"],
});

const PREVIEW_ROWS = [
  [2, 0, 4, 2],
  [16, 8, 32, 4],
  [64, 128, 256, 16],
  [2048, 1024, 512, 128],
];

const PREVIEW_TILES: Tile[] = PREVIEW_ROWS.flatMap((values, row) => values.map((value, col) => ({ id: row * 4 + col, value, row, col }))).filter((tile) => tile.value);

const PREVIEW_CARDS: { symbol: CardSymbol; up: boolean }[] = [
  { symbol: "Star", up: false },
  { symbol: "Truck", up: true },
  { symbol: "Moon", up: false },
  { symbol: "Chai", up: true },
  { symbol: "Fish", up: false },
  { symbol: "Chai", up: true },
];

const PREVIEW_TOKENS: { colour: Colour; step: number; token: number }[] = [
  { colour: "red", step: -1, token: 0 },
  { colour: "red", step: 20, token: 1 },
  { colour: "red", step: 53, token: 2 },
  { colour: "red", step: 8, token: 3 },
  { colour: "green", step: -1, token: 0 },
  { colour: "green", step: -1, token: 3 },
  { colour: "green", step: 16, token: 1 },
  { colour: "yellow", step: -1, token: 1 },
  { colour: "yellow", step: 4, token: 2 },
  { colour: "yellow", step: 33, token: 0 },
  { colour: "blue", step: -1, token: 0 },
  { colour: "blue", step: -1, token: 2 },
  { colour: "blue", step: 30, token: 1 },
];

/** Rows of a small field: digits are open cells, F a flag, # closed. */
const PREVIEW_MINES = ["1F#1", "1221", "0011", "001#"];

const PREVIEW_MARKS: Cells = ["X", "O", null, "O", "X", null, null, null, "X"];

const PREVIEW_BRICKS = ["11111111", "11101111", "11001111", "10000110"];

const PREVIEW_LIGHTS = [6, 13, 21].reduce<Lights>(press, Array.from({ length: 25 }, () => false));

const zoom = "transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none";
const stage = "flex size-full items-center justify-center bg-accent-soft";

/** Small still of each game, built from the game's own artwork. */
function Preview({ slug }: { slug: GameSlug }) {
  switch (slug) {
    case "night-run":
      return <Image src="/games/m9-night-run.jpg" alt="" loading="eager" width={1280} height={960} sizes="(min-width: 1024px) 36rem, 100vw" className={cn("size-full object-cover", zoom)} />;
    case "ludo":
      return (
        <div aria-hidden className={stage}>
          <div className={cn("relative aspect-square h-[88%] overflow-hidden rounded-2xl border border-border", zoom)}>
            <LudoBoard />
            {PREVIEW_TOKENS.map(({ colour, step, token }) => {
              const [row, col] = spotOf(colour, step, token);
              return (
                <span key={`${colour}${token}`} className="absolute size-[6.6%] -translate-1/2" style={{ left: `${((col + 0.5) / 15) * 100}%`, top: `${((row + 0.5) / 15) * 100}%` }}>
                  <TokenArt colour={colour} className="size-full" />
                </span>
              );
            })}
          </div>
        </div>
      );
    case "snake":
      return (
        <div aria-hidden className="flex size-full items-center justify-center bg-[#0f4a43]">
          <svg viewBox="0 0 120 90" fill="none" strokeLinecap="round" strokeLinejoin="round" className={cn("size-full", zoom)}>
            <path d="M12 70H42V42H72V62H88" stroke="#f5b81c" strokeWidth="10" />
            <path d="M12 70H42V42H72V62H88" stroke="#d8413a" strokeWidth="10" strokeLinecap="butt" strokeDasharray="2.4 11" strokeDashoffset="-7" />
            <ellipse cx="90" cy="62" rx="7.5" ry="6.4" fill="#f5b81c" />
            <circle cx="92.5" cy="59" r="2" fill="#fffdf5" />
            <circle cx="92.5" cy="65" r="2" fill="#fffdf5" />
            <circle cx="93.2" cy="59" r="1" fill="#1c1420" />
            <circle cx="93.2" cy="65" r="1" fill="#1c1420" />
            <g transform="translate(96 28) rotate(-28)">
              <ellipse rx="6" ry="7.4" fill="#ffa62b" />
              <ellipse cx="2.2" rx="3" ry="5.4" fill="#e24a33" opacity="0.55" />
              <ellipse cx="3.4" cy="-7.6" rx="3.8" ry="1.5" fill="#7fce62" transform="rotate(-20 3.4 -7.6)" />
            </g>
          </svg>
        </div>
      );
    case "minesweeper":
      return (
        <div aria-hidden className={stage}>
          <div className={cn("grid aspect-square h-[72%] grid-cols-4 grid-rows-4 gap-1", zoom)}>
            {PREVIEW_MINES.flatMap((row) => [...row]).map((cell, index) => (
              <span
                key={index}
                className={cn("flex items-center justify-center rounded-lg text-xl font-bold", /\d/.test(cell) ? "bg-surface text-accent" : "bg-linear-to-b from-[#6a62ea] to-[#4a42c4] text-white")}
              >
                {cell === "F" ? <Flag className="size-1/2 fill-[#ffcf3f] text-[#ffcf3f]" /> : cell === "0" || cell === "#" ? null : cell}
              </span>
            ))}
          </div>
        </div>
      );
    case "2048":
      return (
        <div className={stage}>
          <div className={cn("w-[min(66%,20rem)]", zoom)}>
            <Board tiles={PREVIEW_TILES} />
          </div>
        </div>
      );
    case "memory-match":
      return (
        <div className={stage}>
          <div className={cn("grid aspect-[9/8] w-[62%] grid-cols-3 grid-rows-2 gap-2.5", zoom)}>
            {PREVIEW_CARDS.map((card, index) => (
              <CardArt key={index} symbol={card.symbol} up={card.up} />
            ))}
          </div>
        </div>
      );
    case "reaction-test":
      return (
        <div aria-hidden className="flex size-full flex-col items-center justify-center gap-2 bg-[#15803d] text-white">
          <span className={cn("flex flex-col items-center gap-2", zoom)}>
            <Zap strokeWidth={1.6} className="size-12" />
            <span className="text-4xl font-semibold tracking-tight">Now!</span>
          </span>
        </div>
      );
    case "tic-tac-toe":
      return (
        <div aria-hidden className={stage}>
          <div className={cn("grid aspect-square w-[52%] grid-cols-3 grid-rows-3 gap-2", zoom)}>
            {PREVIEW_MARKS.map((mark, index) => (
              <span key={index} className="flex items-center justify-center rounded-xl border border-border bg-surface">
                {mark ? <MarkArt mark={mark} className="size-[70%]" /> : null}
              </span>
            ))}
          </div>
        </div>
      );
    case "brick-breaker":
      return (
        <div aria-hidden className="flex size-full items-center justify-center bg-[#1b1a33]">
          <svg viewBox="0 0 120 90" className={cn("size-full", zoom)}>
            {PREVIEW_BRICKS.flatMap((row, y) =>
              [...row].map((brick, x) =>
                brick === "1" ? <rect key={`${x}-${y}`} x={12.5 + x * 12} y={12 + y * 6.5} width="11" height="5.5" rx="1.2" fill={ROW_COLOURS[y]} /> : null,
              ),
            )}
            <circle cx="70" cy="58" r="2.6" fill="#fff4d8" />
            <rect x="46" y="78" width="26" height="3.4" rx="1.7" fill="#fff4d8" />
          </svg>
        </div>
      );
    case "lights-out":
      return (
        <div aria-hidden className="flex size-full items-center justify-center bg-[#1b1a33]">
          <div className={cn("grid aspect-square h-[74%] grid-cols-5 grid-rows-5 gap-1.5", zoom)}>
            {PREVIEW_LIGHTS.map((on, index) => (
              <Light key={index} on={on} />
            ))}
          </div>
        </div>
      );
  }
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
          <p className="mt-3 max-w-xl leading-relaxed text-muted">Small games for a short break. Everything runs in your browser, and your scores stay there.</p>

          <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-6">
            {GAMES.map((game, index) => (
              // Two wide cards, two rows of three, then two wide again.
              <li key={game.slug} className={index < 2 || index >= GAMES.length - 2 ? "lg:col-span-3" : "lg:col-span-2"}>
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
