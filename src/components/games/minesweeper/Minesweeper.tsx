"use client";

import { Bomb, Flag, RotateCcw, X } from "lucide-react";
import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import { Choice, Stat, boardSize, primaryButton, quietButton } from "@/components/games/ui";
import { useGridNavigation } from "@/hooks/useGridNavigation";
import { useStopwatch } from "@/hooks/useStopwatch";
import { LEVELS, dig, minesNear, newField, toggleFlag, type Level, type MineField } from "@/lib/games/minesweeper";
import { storedRecord } from "@/lib/games/stored-value";
import { cn } from "@/utils/cn";
import styles from "./mines.module.css";

type Tool = "dig" | "flag";

const LEVEL_OPTIONS = (Object.keys(LEVELS) as Level[]).map((id) => ({ id, label: LEVELS[id].label }));
const TOOLS = [
  { id: "dig", label: "Dig" },
  { id: "flag", label: "Flag" },
] as const;
const RECORDS = {
  easy: storedRecord("minesweeper:best:easy", "lower"),
  medium: storedRecord("minesweeper:best:medium", "lower"),
  hard: storedRecord("minesweeper:best:hard", "lower"),
};
const CELL_KEYS = Object.fromEntries(
  Object.entries(LEVELS).map(([level, { size }]) => [level, Array.from({ length: size * size }, (_, index) => String(index))]),
) as Record<Level, string[]>;
const TEXT: Record<Level, string> = { easy: "text-lg sm:text-2xl", medium: "text-base sm:text-xl", hard: "text-sm sm:text-lg" };

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function Minesweeper() {
  const [field, setField] = useState<MineField>(() => newField("easy"));
  const [tool, setTool] = useState<Tool>("dig");
  const [result, setResult] = useState<{ seconds: number; record: boolean } | null>(null);
  // Handlers read the ref, so two quick taps in one frame both count.
  const latest = useRef(field);
  const boardRef = useRef<HTMLDivElement>(null);

  const { level, open, flags, mines, state, hit } = field;
  const { size, mines: total } = LEVELS[level];
  const over = state === "won" || state === "lost";
  const { seconds, read, reset } = useStopwatch(state === "playing");
  const best = { easy: RECORDS.easy.useValue(), medium: RECORDS.medium.useValue(), hard: RECORDS.hard.useValue() }[level];
  const { onKeyDown, cellProps } = useGridNavigation(CELL_KEYS[level]);

  const commit = useCallback((next: MineField) => {
    latest.current = next;
    setField(next);
  }, []);

  const digAt = (index: number) => {
    const before = latest.current;
    const next = dig(before, index, Math.random);
    if (next === before) return;
    commit(next);
    if (next.state !== "won" && next.state !== "lost") return;
    const time = Math.max(1, Math.round(read() / 1000));
    setResult({ seconds: time, record: next.state === "won" && RECORDS[next.level].save(time) });
  };
  const flagAt = (index: number) => commit(toggleFlag(latest.current, index));

  const restart = (nextLevel: Level = level) => {
    commit(newField(nextLevel));
    setResult(null);
    reset();
  };
  const playAgain = () => {
    restart();
    boardRef.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus({ preventScroll: true });
  };

  const onBoardKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-cell]");
    if (cell && event.key.toLowerCase() === "f" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (!event.repeat) flagAt(Number(cell.dataset.cell));
      return;
    }
    onKeyDown(event);
  };

  const left = total - flags.size;
  let message: string;
  if (state === "won" && result) message = `${result.record ? "New best" : "Field cleared"}: ${clock(result.seconds)}`;
  else if (state === "lost") message = "That was a mine";
  else message = state === "ready" ? "Dig anywhere, the first one is safe" : `${left} ${left === 1 ? "mine" : "mines"} left to flag`;

  return (
    <div className="contents">
      <dl className="flex flex-wrap gap-2.5 [grid-area:score]">
        <Stat label="Mines left" value={state === "won" ? 0 : left} />
        <Stat label="Time" value={clock(result?.seconds ?? seconds)} />
        <Stat label={`Best, ${LEVELS[level].label.toLowerCase()}`} value={best ? clock(best) : "None"} />
      </dl>

      <div className={boardSize}>
        <div
          ref={boardRef}
          role="group"
          aria-label={`Minefield, ${size} by ${size}`}
          onKeyDown={onBoardKey}
          onContextMenu={(event) => event.preventDefault()}
          className="grid aspect-square gap-0.5 rounded-2xl border border-border bg-surface-muted p-1 select-none sm:gap-1 sm:rounded-3xl sm:p-2.5"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {CELL_KEYS[level].map((key, index) => {
            const isOpen = open.has(index);
            const flagged = flags.has(index);
            const isMine = over && Boolean(mines?.has(index));
            const showMine = isMine && state === "lost" && !flagged;
            const wrongFlag = state === "lost" && flagged && !isMine;
            const near = isOpen ? minesNear(field, index) : 0;
            const row = Math.floor(index / size);
            const col = index % size;
            const content = showMine ? "mine" : wrongFlag ? "wrong flag" : flagged ? "flagged" : isOpen ? (near ? `${near} near` : "clear") : "closed";
            return (
              <button
                key={`${level}${key}`}
                type="button"
                {...cellProps(key, row, col)}
                aria-label={`Row ${row + 1}, column ${col + 1}: ${content}`}
                aria-disabled={over || undefined}
                data-near={near || undefined}
                onClick={() => (tool === "flag" && !isOpen ? flagAt(index) : digAt(index))}
                onContextMenu={() => flagAt(index)}
                className={cn(styles.cell, TEXT[level], "touch-manipulation", showMine ? (index === hit ? styles.hit : styles.mine) : isOpen ? styles.open : styles.closed)}
              >
                {showMine ? (
                  <Bomb aria-hidden className="size-[58%]" />
                ) : wrongFlag ? (
                  <X aria-hidden className="size-[64%]" />
                ) : flagged || (isMine && state === "won") ? (
                  <Flag aria-hidden className="size-[54%] fill-[#ffcf3f] text-[#ffcf3f]" />
                ) : near ? (
                  near
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col items-start gap-3 [grid-area:actions]">
        <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
          {over ? null : <Choice legend="Tool" name="mines-tool" options={TOOLS} value={tool} onChange={setTool} />}
          <p role="status" className="font-semibold text-foreground">
            {message}
          </p>
          {over ? (
            <button type="button" onClick={playAgain} className={primaryButton}>
              Play again
            </button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Choice legend="Difficulty" name="mines-level" options={LEVEL_OPTIONS} value={level} onChange={restart} />
          <button type="button" onClick={() => restart()} disabled={state === "ready"} className={quietButton}>
            <RotateCcw aria-hidden className="size-4" />
            Restart
          </button>
        </div>
      </div>
    </div>
  );
}
