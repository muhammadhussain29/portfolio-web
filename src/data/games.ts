export type GameSlug = "night-run" | "ludo" | "2048" | "snake" | "minesweeper" | "memory-match" | "reaction-test" | "tic-tac-toe" | "brick-breaker" | "lights-out";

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
    slug: "ludo",
    name: "Ludo",
    href: "/games/ludo",
    kind: "Board game",
    summary: "Race four tokens home against the computer, or with up to four friends on the same screen.",
    controls: "Click, tap or keyboard",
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
    slug: "snake",
    name: "Snake",
    href: "/games/snake",
    kind: "Arcade classic",
    summary: "Eat mangoes, grow longer and stay off the walls. Three speeds.",
    controls: "Arrow keys or swipe",
  },
  {
    slug: "minesweeper",
    name: "Minesweeper",
    href: "/games/minesweeper",
    kind: "Logic puzzle",
    summary: "Read the numbers, flag the mines and clear the field. Three sizes.",
    controls: "Click, tap or arrow keys",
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
  {
    slug: "brick-breaker",
    name: "Brick Breaker",
    href: "/games/brick-breaker",
    kind: "Arcade classic",
    summary: "Keep the ball up and clear the wall. Three lives, and every level is faster.",
    controls: "Mouse, touch or arrow keys",
  },
  {
    slug: "lights-out",
    name: "Lights Out",
    href: "/games/lights-out",
    kind: "Logic puzzle",
    summary: "Every press flips the lights around it too. Turn them all off in as few moves as you can.",
    controls: "Click, tap or arrow keys",
  },
];

export const isGamePage = (pathname: string) => GAMES.some((game) => game.href === pathname);
