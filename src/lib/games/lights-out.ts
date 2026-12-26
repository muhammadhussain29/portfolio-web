/** Lights Out on a 5 by 5 board. Pressing a light flips it and its direct neighbours. */

export const SIZE = 5;
export type LightsLevel = "easy" | "medium" | "hard";

/**
 * Presses used to build a puzzle, so it can always be solved in that many.
 * Below 12 different presses a board can't cancel out to all dark.
 */
export const LEVELS: Record<LightsLevel, { label: string; presses: number }> = {
  easy: { label: "Easy", presses: 3 },
  medium: { label: "Medium", presses: 6 },
  hard: { label: "Hard", presses: 10 },
};

export type Lights = readonly boolean[];

export function press(lights: Lights, index: number): Lights {
  const row = Math.floor(index / SIZE);
  const col = index % SIZE;
  return lights.map((on, cell) => {
    const distance = Math.abs(Math.floor(cell / SIZE) - row) + Math.abs((cell % SIZE) - col);
    return distance <= 1 ? !on : on;
  });
}

export const isDark = (lights: Lights) => !lights.some(Boolean);

export function newPuzzle(level: LightsLevel, random: () => number): Lights {
  const cells = Array.from({ length: SIZE * SIZE }, (_, index) => index);
  let lights: Lights = cells.map(() => false);
  for (let count = 0; count < LEVELS[level].presses; count++) {
    const [cell] = cells.splice(Math.min(cells.length - 1, Math.floor(random() * cells.length)), 1);
    lights = press(lights, cell);
  }
  return lights;
}
