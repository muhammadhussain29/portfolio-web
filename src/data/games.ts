export type GameSlug = "night-run" | "2048" | "memory-match" | "reaction-test" | "tic-tac-toe";

export interface GameEntry {
  slug: GameSlug;
  name: string;
  href: string;
  kind: string;
  summary: string;
  controls: string;
}

/**
 * Every game, in display order. The /games page, the floating launcher, the
 * sitemap, the assistant and the links between games all read this list.
 */
export const GAMES: GameEntry[] = [
  {
    slug: "night-run",
    name: "M9 Night Run",
    href: "/play",
    kind: "Arcade racer",
    summary: "Weave through painted trucks on the motorway out of Hyderabad, collect chai and drive until sunrise.",
    controls: "Arrow keys or tap to steer",
  },
  {
    slug: "2048",
    name: "2048",
    href: "/games/2048",
    kind: "Number puzzle",
    summary: "Slide the tiles, join matching numbers and work your way up to 2048. No timer, and you can undo.",
    controls: "Arrow keys or swipe",
  },
  {
    slug: "memory-match",
    name: "Memory Match",
    href: "/games/memory-match",
    kind: "Card game",
    summary: "Turn over two cards at a time and find every pair. Three sizes, from 6 pairs to 12.",
    controls: "Click, tap or arrow keys",
  },
  {
    slug: "reaction-test",
    name: "Reaction Test",
    href: "/games/reaction-test",
    kind: "Reflexes",
    summary: "Wait for green, then hit it. Five rounds, timed in milliseconds.",
    controls: "Click, tap or Space",
  },
  {
    slug: "tic-tac-toe",
    name: "Tic Tac Toe",
    href: "/games/tic-tac-toe",
    kind: "Strategy",
    summary: "Play a friend on the same screen or take on the computer. On Hard it never loses.",
    controls: "Click, tap or arrow keys",
  },
];

export const isGamePage = (pathname: string) => GAMES.some((game) => game.href === pathname);
