"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Choice, Overlay, Stat, boardSize, primaryButton, quietButton } from "@/components/games/ui";
import { useGridNavigation } from "@/hooks/useGridNavigation";
import { useMounted } from "@/hooks/useMounted";
import { useStopwatch } from "@/hooks/useStopwatch";
import { LEVELS, cover, deal, flip, isMismatch, isWon, pairCount, scoreFor, type Level, type MemoryGame } from "@/lib/games/memory-match";
import { storedRecord } from "@/lib/games/stored-value";
import { cn } from "@/utils/cn";
import { CardArt } from "./CardArt";
import styles from "./cards.module.css";

const LEVEL_OPTIONS = (Object.keys(LEVELS) as Level[]).map((id) => ({ id, label: LEVELS[id].label }));

const RECORDS = {
  easy: storedRecord("memory:best:easy"),
  medium: storedRecord("memory:best:medium"),
  hard: storedRecord("memory:best:hard"),
};

/** Long enough to take in both cards before they turn back. */
const COVER_DELAY_MS = 950;

const format = new Intl.NumberFormat("en-US");
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

interface Result {
  score: number;
  seconds: number;
  record: boolean;
}

const BOARD_CLASS: Record<Level, string> = {
  easy: "grid-cols-4 grid-rows-3 gap-2.5 sm:gap-3",
  medium: "grid-cols-4 grid-rows-4 gap-2 sm:gap-3",
  hard: "grid-cols-6 grid-rows-4 gap-1.5 sm:gap-2.5",
};

function describe(game: MemoryGame, result: Result | null): string {
  if (result) return `All pairs found in ${game.moves} moves. Score ${result.score}.`;
  if (isMismatch(game)) return `${game.deck[game.picked[0]]} and ${game.deck[game.picked[1]]}. No match.`;
  if (game.picked.length === 1) return `${game.deck[game.picked[0]]}.`;
  const last = game.matched.at(-1);
  return last === undefined ? "" : `${game.deck[last]} pair found. ${game.matched.length / 2} of ${pairCount(game.level)}.`;
}

/** Mounted only in the browser, because the deal is random. */
function Play() {
  const [game, setGame] = useState(() => deal("easy", Math.random));
  const [result, setResult] = useState<Result | null>(null);
  // Handlers read the ref, so two quick taps in one frame both count.
  const latest = useRef(game);
  const boardRef = useRef<HTMLDivElement>(null);
  const againRef = useRef<HTMLButtonElement>(null);

  const { level, deck, matched, picked, moves } = game;
  const { cols } = LEVELS[level];
  const started = moves > 0 || picked.length > 0;
  const { seconds, read, reset } = useStopwatch(started && !result);
  const best = {
    easy: RECORDS.easy.useValue(),
    medium: RECORDS.medium.useValue(),
    hard: RECORDS.hard.useValue(),
  }[level];
  const { onKeyDown, cellProps } = useGridNavigation(deck.map((_, index) => String(index)));

  const commit = useCallback((next: MemoryGame) => {
    latest.current = next;
    setGame(next);
  }, []);

  const turn = (index: number) => {
    const next = flip(latest.current, index);
    if (!next) return;
    commit(next);
    if (!isWon(next)) return;
    const time = read() / 1000;
    const score = scoreFor(next, time);
    setResult({ score, seconds: Math.floor(time), record: RECORDS[next.level].save(score) });
  };

  const restart = (nextLevel: Level = level) => {
    commit(deal(nextLevel, Math.random));
    setResult(null);
    reset();
  };
  const playAgain = () => {
    // The board is inert behind the win screen and can't take focus until that is gone.
    flushSync(() => restart());
    boardRef.current?.querySelector<HTMLElement>("[data-cell='0']")?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!isMismatch(game)) return;
    const timer = window.setTimeout(() => commit(cover(latest.current)), COVER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [game, commit]);

  useEffect(() => {
    if (result) againRef.current?.focus({ preventScroll: true });
  }, [result]);

  return (
    <div className="contents">
      <dl className="flex flex-wrap gap-2.5 [grid-area:score]">
        <Stat label="Time" value={clock(result?.seconds ?? seconds)} />
        <Stat label="Moves" value={moves} />
        <Stat label={`Best, ${LEVELS[level].label.toLowerCase()}`} value={best ? format.format(best) : "None"} />
      </dl>

      <div className={cn(boardSize, "relative")}>
        <div
          ref={boardRef}
          role="group"
          aria-label={`${deck.length} cards`}
          onKeyDown={onKeyDown}
          inert={result !== null}
          className={cn("grid aspect-square rounded-3xl border border-border bg-surface-muted p-2.5 select-none sm:p-4", BOARD_CLASS[level])}
        >
          {deck.map((symbol, index) => {
            const isMatched = matched.includes(index);
            const up = isMatched || picked.includes(index);
            const place = `Row ${Math.floor(index / cols) + 1}, column ${(index % cols) + 1}`;
            return (
              <button
                key={index}
                type="button"
                {...cellProps(String(index), Math.floor(index / cols), index % cols)}
                aria-label={`${place}: ${up ? symbol : "face down"}${isMatched ? ", matched" : ""}`}
                aria-disabled={up || undefined}
                onClick={() => turn(index)}
                className={cn(styles.slot, "min-h-0 min-w-0 touch-manipulation rounded-[0.875rem]")}
              >
                <CardArt symbol={symbol} up={up} matched={isMatched} />
              </button>
            );
          })}
        </div>
        {result ? (
          <Overlay
            title="Every pair found"
            detail={`${result.record ? "New best: " : ""}${format.format(result.score)} points, ${moves} moves in ${clock(result.seconds)}`}
          >
            <button ref={againRef} type="button" onClick={playAgain} className={primaryButton}>
              Play again
            </button>
          </Overlay>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 [grid-area:actions]">
        <Choice legend="Difficulty" name="memory-level" options={LEVEL_OPTIONS} value={level} onChange={restart} />
        <button type="button" onClick={() => restart()} disabled={!started} className={quietButton}>
          <RotateCcw aria-hidden className="size-4" />
          Restart
        </button>
      </div>

      <p role="status" className="sr-only">
        {describe(game, result)}
      </p>
    </div>
  );
}

/** Same shape as the game, so nothing jumps when it mounts. */
function Placeholder() {
  return (
    <>
      <dl className="flex flex-wrap gap-2.5 [grid-area:score]">
        <Stat label="Time" value="0:00" />
        <Stat label="Moves" value={0} />
        <Stat label="Best, easy" value="None" />
      </dl>
      <div className={boardSize}>
        <div className="aspect-square rounded-3xl border border-border bg-surface-muted" />
      </div>
      <div className="h-11 [grid-area:actions]" />
    </>
  );
}

export function MemoryMatch() {
  return useMounted() ? <Play /> : <Placeholder />;
}
