"use client";

import { RotateCcw, Shuffle } from "lucide-react";
import { useRef, useState } from "react";
import { Choice, Stat, boardSize, primaryButton, quietButton } from "@/components/games/ui";
import { useGridNavigation } from "@/hooks/useGridNavigation";
import { LEVELS, SIZE, isDark, newPuzzle, press, type Lights, type LightsLevel } from "@/lib/games/lights-out";
import { storedRecord } from "@/lib/games/stored-value";
import { Light } from "./Light";

const LEVEL_OPTIONS = (Object.keys(LEVELS) as LightsLevel[]).map((id) => ({ id, label: LEVELS[id].label }));
const RECORDS = {
  easy: storedRecord("lights-out:solved:easy"),
  medium: storedRecord("lights-out:solved:medium"),
  hard: storedRecord("lights-out:solved:hard"),
};
const CELL_KEYS = Array.from({ length: SIZE * SIZE }, (_, index) => String(index));
/** The first board is fixed, so the server and the browser draw the same one. */
const FIRST: Lights = [6, 13, 21].reduce(press, CELL_KEYS.map(() => false) as Lights);

export function LightsOut() {
  const [level, setLevel] = useState<LightsLevel>("easy");
  const [puzzle, setPuzzle] = useState<Lights>(FIRST);
  const [game, setGame] = useState<{ lights: Lights; moves: number }>({ lights: FIRST, moves: 0 });
  // Handlers read the ref, so two quick taps in one frame both count.
  const latest = useRef(game);
  const boardRef = useRef<HTMLDivElement>(null);
  const { onKeyDown, cellProps } = useGridNavigation(CELL_KEYS);
  const solvedCount = { easy: RECORDS.easy.useValue(), medium: RECORDS.medium.useValue(), hard: RECORDS.hard.useValue() }[level];

  const { lights, moves } = game;
  const solved = isDark(lights);
  const target = LEVELS[level].presses;

  const commit = (next: typeof game) => {
    latest.current = next;
    setGame(next);
  };
  const pressAt = (index: number) => {
    const before = latest.current;
    if (isDark(before.lights)) return;
    const next = { lights: press(before.lights, index), moves: before.moves + 1 };
    commit(next);
    if (isDark(next.lights)) RECORDS[level].save(RECORDS[level].read() + 1);
  };
  const deal = (nextLevel: LightsLevel = level) => {
    const next = newPuzzle(nextLevel, Math.random);
    setLevel(nextLevel);
    setPuzzle(next);
    commit({ lights: next, moves: 0 });
  };
  const playNext = () => {
    deal();
    boardRef.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus({ preventScroll: true });
  };

  const left = lights.filter(Boolean).length;
  const message = solved ? (moves <= target ? `All dark in ${moves} moves, right on target` : `All dark in ${moves} moves`) : `${left} ${left === 1 ? "light" : "lights"} on`;

  return (
    <div className="contents">
      <dl className="flex flex-wrap gap-2.5 [grid-area:score]">
        <Stat label="Moves" value={moves} />
        <Stat label="Possible in" value={target} />
        <Stat label={`Solved, ${LEVELS[level].label.toLowerCase()}`} value={solvedCount} />
      </dl>

      <div className={boardSize}>
        <div
          ref={boardRef}
          role="group"
          aria-label={`Lights, ${SIZE} by ${SIZE}`}
          onKeyDown={onKeyDown}
          className="grid aspect-square grid-cols-5 grid-rows-5 gap-2 rounded-3xl bg-[#1b1a33] p-3 select-none sm:gap-2.5 sm:p-4"
        >
          {CELL_KEYS.map((key, index) => {
            const row = Math.floor(index / SIZE);
            const col = index % SIZE;
            return (
              <button
                key={key}
                type="button"
                {...cellProps(key, row, col)}
                aria-label={`Row ${row + 1}, column ${col + 1}: ${lights[index] ? "on" : "off"}`}
                aria-disabled={solved || undefined}
                onClick={() => pressAt(index)}
                className="touch-manipulation rounded-2xl transition-transform duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95 motion-reduce:transition-none"
              >
                <Light on={lights[index]} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col items-start gap-3 [grid-area:actions]">
        <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
          <p role="status" className="font-semibold text-foreground">
            {message}
          </p>
          {solved ? (
            <button type="button" onClick={playNext} className={primaryButton}>
              Next puzzle
            </button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Choice legend="Difficulty" name="lights-level" options={LEVEL_OPTIONS} value={level} onChange={deal} />
          <button type="button" onClick={() => commit({ lights: puzzle, moves: 0 })} disabled={moves === 0 || solved} className={quietButton}>
            <RotateCcw aria-hidden className="size-4" />
            Restart
          </button>
          <button type="button" onClick={() => deal()} className={quietButton}>
            <Shuffle aria-hidden className="size-4" />
            New puzzle
          </button>
        </div>
      </div>
    </div>
  );
}
