/**
 * The rules of 2048, with no React and no randomness of its own: callers pass
 * a `random` function, so every game can be replayed in a test.
 */

export const SIZE = 4;
export const TARGET = 2048;

export type Direction = "up" | "down" | "left" | "right";
export type Status = "playing" | "won" | "over";
type Random = () => number;

export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
  /** How the tile came to be in the last move; drives its entrance animation. */
  origin?: "spawned" | "merged";
}

export interface Game {
  tiles: Tile[];
  /** Tiles used up by the last move, at the cell they slid into. For animation only. */
  absorbed: Tile[];
  score: number;
  /** Points from the last move. */
  gained: number;
  status: Status;
  /** True once the player chose to go on after reaching the target. */
  continued: boolean;
  nextId: number;
}

function toGrid(tiles: Tile[]): (Tile | null)[][] {
  const grid: (Tile | null)[][] = Array.from({ length: SIZE }, () => Array<Tile | null>(SIZE).fill(null));
  for (const tile of tiles) grid[tile.row][tile.col] = tile;
  return grid;
}

export function readValues(game: Game): number[][] {
  return toGrid(game.tiles).map((row) => row.map((tile) => tile?.value ?? 0));
}

/** Adds a 2 (90%) or a 4 (10%) to a random empty cell. */
function spawn(tiles: Tile[], id: number, random: Random): Tile[] {
  const grid = toGrid(tiles);
  const empty: { row: number; col: number }[] = [];
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) if (!grid[row][col]) empty.push({ row, col });
  }
  if (!empty.length) return tiles;
  const cell = empty[Math.floor(random() * empty.length)];
  return [...tiles, { id, value: random() < 0.9 ? 2 : 4, ...cell, origin: "spawned" }];
}

export function createGame(random: Random): Game {
  const tiles = spawn(spawn([], 1, random), 2, random);
  return { tiles, absorbed: [], score: 0, gained: 0, status: "playing", continued: false, nextId: 3 };
}

export function canMove(tiles: Tile[]): boolean {
  if (tiles.length < SIZE * SIZE) return true;
  const grid = toGrid(tiles);
  return tiles.some(({ row, col, value }) => grid[row][col + 1]?.value === value || grid[row + 1]?.[col]?.value === value);
}

/** The cells of one row or column, starting at the edge the tiles move towards. */
function lineCell(direction: Direction, line: number, step: number): { row: number; col: number } {
  const far = SIZE - 1 - step;
  switch (direction) {
    case "left":
      return { row: line, col: step };
    case "right":
      return { row: line, col: far };
    case "up":
      return { row: step, col: line };
    case "down":
      return { row: far, col: line };
  }
}

/** Plays one move. Returns null when nothing can move that way, which costs the player nothing. */
export function move(game: Game, direction: Direction, random: Random): Game | null {
  if (game.status !== "playing") return null;

  const grid = toGrid(game.tiles);
  const tiles: Tile[] = [];
  const absorbed: Tile[] = [];
  let { nextId } = game;
  let gained = 0;
  let moved = false;

  for (let line = 0; line < SIZE; line++) {
    let target = 0;
    // Whether the last settled tile of this line may still take part in a merge.
    let mergeable = false;

    for (let step = 0; step < SIZE; step++) {
      const from = lineCell(direction, line, step);
      const tile = grid[from.row][from.col];
      if (!tile) continue;

      const settled = tiles.at(-1);
      if (mergeable && settled?.value === tile.value) {
        const { row, col } = settled;
        const value = tile.value * 2;
        tiles.pop();
        absorbed.push(settled, { id: tile.id, value: tile.value, row, col });
        tiles.push({ id: nextId++, value, row, col, origin: "merged" });
        gained += value;
        moved = true;
        mergeable = false; // A merged tile can't merge again in the same move.
        continue;
      }

      const to = lineCell(direction, line, target++);
      if (to.row !== from.row || to.col !== from.col) moved = true;
      tiles.push({ id: tile.id, value: tile.value, ...to });
      mergeable = true;
    }
  }

  if (!moved) return null;

  const next = spawn(tiles, nextId++, random);
  const won = !game.continued && next.some((tile) => tile.value >= TARGET);
  return {
    tiles: next,
    absorbed,
    score: game.score + gained,
    gained,
    status: won ? "won" : canMove(next) ? "playing" : "over",
    continued: game.continued,
    nextId,
  };
}

/** Carries on past 2048. The board may already be stuck. */
export function keepGoing(game: Game): Game {
  if (game.status !== "won") return game;
  return { ...settle(game), continued: true, status: canMove(game.tiles) ? "playing" : "over" };
}

/** The same position without animation leftovers, for undo and restart. */
export function settle(game: Game): Game {
  return { ...game, absorbed: [], gained: 0, tiles: game.tiles.map(({ id, value, row, col }) => ({ id, value, row, col })) };
}
