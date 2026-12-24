/** Rules and computer player for Tic Tac Toe. Pure functions. */

export type Mark = "X" | "O";
export type Cells = readonly (Mark | null)[];
export type Difficulty = "easy" | "medium" | "hard";
export type Outcome = { winner: Mark; line: readonly [number, number, number] } | { winner: null } | null;

export const EMPTY: Cells = Array<null>(9).fill(null);

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export const other = (mark: Mark): Mark => (mark === "X" ? "O" : "X");
export const openCells = (cells: Cells) => cells.flatMap((cell, index) => (cell ? [] : [index]));

/** Null while the round is still going; winner null means a draw. */
export function outcomeOf(cells: Cells): Outcome {
  for (const line of LINES) {
    const mark = cells[line[0]];
    if (mark && mark === cells[line[1]] && mark === cells[line[2]]) return { winner: mark, line };
  }
  return openCells(cells).length ? null : { winner: null };
}

/** Returns null when the cell is taken or the round is over. */
export function place(cells: Cells, index: number, mark: Mark): Cells | null {
  if (index < 0 || index > 8 || cells[index] || outcomeOf(cells)) return null;
  return cells.map((cell, i) => (i === index ? mark : cell));
}

const put = (cells: Cells, index: number, mark: Mark): Cells => cells.map((cell, i) => (i === index ? mark : cell));
const winningCell = (cells: Cells, mark: Mark) => openCells(cells).find((index) => outcomeOf(put(cells, index, mark))?.winner === mark);

/** Best result `mark` can force when it is `turn`'s move. Quicker wins and slower losses score higher. */
function minimax(cells: Cells, mark: Mark, turn: Mark): number {
  const outcome = outcomeOf(cells);
  const left = openCells(cells);
  if (outcome) return outcome.winner === null ? 0 : (left.length + 1) * (outcome.winner === mark ? 1 : -1);
  const scores = left.map((index) => minimax(put(cells, index, turn), mark, other(turn)));
  return turn === mark ? Math.max(...scores) : Math.min(...scores);
}

/**
 * Picks the computer's cell.
 * Easy plays anywhere. Medium takes a win, blocks a loss, and otherwise plays
 * anywhere. Hard searches every continuation, so it can't be beaten.
 */
export function chooseMove(cells: Cells, mark: Mark, difficulty: Difficulty, random: () => number): number {
  const options = openCells(cells);
  const pick = (from: readonly number[]) => from[Math.floor(random() * from.length)];
  if (difficulty === "easy") return pick(options);
  if (difficulty === "medium") return winningCell(cells, mark) ?? winningCell(cells, other(mark)) ?? pick(options);

  // Every opening move is a forced draw, so an empty board needs no search.
  if (options.length === 9) return pick([0, 2, 4, 6, 8]);
  const scored = options.map((index) => ({ index, score: minimax(put(cells, index, mark), mark, other(mark)) }));
  const best = Math.max(...scored.map((option) => option.score));
  return pick(scored.filter((option) => option.score === best).map((option) => option.index));
}
