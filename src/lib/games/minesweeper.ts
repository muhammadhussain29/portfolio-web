/** Minesweeper rules. The first dig is always clear, because the mines are laid after it. */

export type Random = () => number;
export type Level = "easy" | "medium" | "hard";

/** Square fields, small enough that a cell can still be tapped on a phone. */
export const LEVELS: Record<Level, { label: string; size: number; mines: number }> = {
  easy: { label: "Easy", size: 8, mines: 9 },
  medium: { label: "Medium", size: 10, mines: 17 },
  hard: { label: "Hard", size: 12, mines: 29 },
};

export interface MineField {
  level: Level;
  /** Null until the first dig. */
  mines: ReadonlySet<number> | null;
  open: ReadonlySet<number>;
  flags: ReadonlySet<number>;
  state: "ready" | "playing" | "won" | "lost";
  /** The mine that ended the game. */
  hit: number | null;
}

export const newField = (level: Level): MineField => ({ level, mines: null, open: new Set(), flags: new Set(), state: "ready", hit: null });

export function neighbours(index: number, size: number): number[] {
  const row = Math.floor(index / size);
  const col = index % size;
  const list: number[] = [];
  for (let r = Math.max(0, row - 1); r <= Math.min(size - 1, row + 1); r++) {
    for (let c = Math.max(0, col - 1); c <= Math.min(size - 1, col + 1); c++) if (r !== row || c !== col) list.push(r * size + c);
  }
  return list;
}

export const minesNear = (field: MineField, index: number) => neighbours(index, LEVELS[field.level].size).filter((cell) => field.mines?.has(cell)).length;

function layMines(level: Level, first: number, random: Random): Set<number> {
  const { size, mines } = LEVELS[level];
  const clear = new Set([first, ...neighbours(first, size)]);
  const cells = Array.from({ length: size * size }, (_, index) => index).filter((index) => !clear.has(index));
  for (let i = 0; i < mines; i++) {
    const swap = i + Math.min(cells.length - i - 1, Math.floor(random() * (cells.length - i)));
    [cells[i], cells[swap]] = [cells[swap], cells[i]];
  }
  return new Set(cells.slice(0, mines));
}

const finished = (field: MineField) => field.state === "won" || field.state === "lost";

/**
 * Digs a cell. On an open number whose mines are all flagged it digs the cells
 * around it. Returns the same field when nothing happens.
 */
export function dig(field: MineField, index: number, random: Random): MineField {
  if (finished(field) || field.flags.has(index)) return field;
  const { size, mines: total } = LEVELS[field.level];
  const mines = field.mines ?? layMines(field.level, index, random);
  const laid: MineField = { ...field, mines, state: "playing" };

  let targets = [index];
  if (field.open.has(index)) {
    const around = neighbours(index, size);
    if (around.filter((cell) => field.flags.has(cell)).length !== minesNear(laid, index)) return field;
    targets = around.filter((cell) => !field.open.has(cell) && !field.flags.has(cell));
    if (!targets.length) return field;
  }

  const hit = targets.find((cell) => mines.has(cell));
  if (hit !== undefined) return { ...laid, state: "lost", hit };

  const open = new Set(field.open);
  while (targets.length) {
    const cell = targets.pop() as number;
    if (open.has(cell) || field.flags.has(cell)) continue;
    open.add(cell);
    if (minesNear(laid, cell) === 0) targets.push(...neighbours(cell, size));
  }
  return { ...laid, open, state: open.size === size * size - total ? "won" : "playing" };
}

export function toggleFlag(field: MineField, index: number): MineField {
  if (finished(field) || field.open.has(index)) return field;
  const flags = new Set(field.flags);
  if (!flags.delete(index)) flags.add(index);
  return { ...field, flags };
}
