export interface GameEntry {
  slug: "2048" | "night-run";
  name: string;
  href: string;
  kind: string;
  summary: string;
  controls: string;
}

/** The games on /games, in display order. */
export const GAMES: GameEntry[] = [
  {
    slug: "2048",
    name: "2048",
    href: "/games/2048",
    kind: "Puzzle",
    summary: "Slide the tiles, join matching numbers and work your way up to 2048. No timer, and you can undo.",
    controls: "Arrow keys or swipe",
  },
  {
    slug: "night-run",
    name: "M9 Night Run",
    href: "/play",
    kind: "Arcade racer",
    summary: "Weave through painted trucks on the motorway out of Hyderabad, collect chai and drive until sunrise.",
    controls: "Arrow keys or tap to steer",
  },
];
