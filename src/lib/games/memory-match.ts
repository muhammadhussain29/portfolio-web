/** Rules for Memory Match. Pure functions: every change returns a new game. */

export const SYMBOLS = ["Chai", "Truck", "Moon", "Sunrise", "Bird", "Flower", "Palm", "Fuel", "Mountain", "Music", "Star", "Fish"] as const;
export type CardSymbol = (typeof SYMBOLS)[number];

export const LEVELS = {
  easy: { label: "Easy", rows: 3, cols: 4 },
  medium: { label: "Medium", rows: 4, cols: 4 },
  hard: { label: "Hard", rows: 4, cols: 6 },
} as const;
export type Level = keyof typeof LEVELS;

export interface MemoryGame {
  level: Level;
  deck: readonly CardSymbol[];
  matched: readonly number[];
  /** Face-up cards that aren't matched yet: none, one, or two that differ. */
  picked: readonly number[];
  /** Pairs turned over so far. */
  moves: number;
}

export const pairCount = (level: Level) => (LEVELS[level].rows * LEVELS[level].cols) / 2;

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function deal(level: Level, random: () => number): MemoryGame {
  const chosen = shuffle(SYMBOLS, random).slice(0, pairCount(level));
  return { level, deck: shuffle([...chosen, ...chosen], random), matched: [], picked: [], moves: 0 };
}

export const isMismatch = (game: MemoryGame) => game.picked.length === 2;
export const isWon = (game: MemoryGame) => game.matched.length === game.deck.length;

/** Turns a mismatched pair back over. */
export const cover = (game: MemoryGame): MemoryGame => (isMismatch(game) ? { ...game, picked: [] } : game);

/** Turns a card over. Returns null when that card can't be turned. */
export function flip(game: MemoryGame, index: number): MemoryGame | null {
  if (index < 0 || index >= game.deck.length || game.matched.includes(index) || game.picked.includes(index)) return null;
  // A quick third card covers the previous mismatch first, so nobody has to wait.
  const [first, second] = game.picked;
  if (first === undefined || second !== undefined) return { ...game, picked: [index] };

  const moves = game.moves + 1;
  if (game.deck[first] !== game.deck[index]) return { ...game, picked: [first, index], moves };
  return { ...game, picked: [], matched: [...game.matched, first, index], moves };
}

/** 100 per pair, less 10 for every miss and 2 for every second, but never below 10 per pair. */
export function scoreFor(game: MemoryGame, seconds: number): number {
  const pairs = pairCount(game.level);
  return Math.max(pairs * 10, pairs * 100 - (game.moves - pairs) * 10 - Math.floor(seconds) * 2);
}
