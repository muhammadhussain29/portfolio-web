"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Choice, Stat, boardSize, primaryButton, quietButton } from "@/components/games/ui";
import { useGridNavigation } from "@/hooks/useGridNavigation";
import { storedValue } from "@/lib/games/stored-value";
import { EMPTY, chooseMove, other, outcomeOf, place, type Cells, type Difficulty, type Mark } from "@/lib/games/tic-tac-toe";
import { cn } from "@/utils/cn";
import styles from "./board.module.css";
import { MarkArt } from "./MarkArt";

type Opponent = "friend" | "computer";

const OPPONENTS = [
  { id: "computer", label: "Computer" },
  { id: "friend", label: "Two players" },
] as const;
const DIFFICULTIES = [
  { id: "easy", label: "Easy" },
  { id: "medium", label: "Medium" },
  { id: "hard", label: "Hard" },
] as const;

/** Against the computer the visitor is always X. */
const COMPUTER: Mark = "O";
const THINKING_MS = 450;
const CELL_KEYS = EMPTY.map((_, index) => String(index));

/** Wins for X, wins for O and draws, stored as "3,1,2". */
const scoreStore = (key: string) => storedValue(`tic-tac-toe:${key}`, (raw) => (raw && /^\d{1,6},\d{1,6},\d{1,6}$/.test(raw) ? raw : "0,0,0"));
const SCORES = { friend: scoreStore("friend"), easy: scoreStore("easy"), medium: scoreStore("medium"), hard: scoreStore("hard") };

interface Round {
  cells: Cells;
  turn: Mark;
  /** Who opened. The next round is opened by the other side. */
  opener: Mark;
}

const newRound = (opener: Mark): Round => ({ cells: EMPTY, turn: opener, opener });

export function TicTacToe() {
  const [opponent, setOpponent] = useState<Opponent>("computer");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [round, setRound] = useState<Round>(() => newRound("X"));
  const latest = useRef(round);
  const boardRef = useRef<HTMLDivElement>(null);
  const { onKeyDown, cellProps } = useGridNavigation(CELL_KEYS);

  const table = opponent === "friend" ? "friend" : difficulty;
  const totals = {
    friend: SCORES.friend.useValue(),
    easy: SCORES.easy.useValue(),
    medium: SCORES.medium.useValue(),
    hard: SCORES.hard.useValue(),
  };
  const [xWins, oWins, draws] = totals[table].split(",").map(Number);

  const { cells, turn } = round;
  const outcome = outcomeOf(cells);
  const line = outcome?.winner ? outcome.line : null;
  const thinking = opponent === "computer" && turn === COMPUTER && !outcome;
  const names = opponent === "friend" ? { X: "X", O: "O" } : { X: "You", O: "Computer" };

  const commit = useCallback((next: Round) => {
    latest.current = next;
    setRound(next);
  }, []);

  const playAt = useCallback(
    (index: number) => {
      const current = latest.current;
      const next = place(current.cells, index, current.turn);
      if (!next) return;
      const result = outcomeOf(next);
      if (result) {
        const score = SCORES[table].read().split(",").map(Number);
        score[result.winner === "X" ? 0 : result.winner === "O" ? 1 : 2] += 1;
        SCORES[table].write(score.join());
      }
      commit({ ...current, cells: next, turn: other(current.turn) });
    },
    [commit, table],
  );

  useEffect(() => {
    if (!thinking) return;
    const timer = window.setTimeout(() => playAt(chooseMove(cells, COMPUTER, difficulty, Math.random)), THINKING_MS);
    return () => window.clearTimeout(timer);
  }, [thinking, cells, difficulty, playAt]);

  const onCell = (index: number) => {
    if (!thinking) playAt(index);
  };

  const nextRound = () => {
    commit(newRound(other(latest.current.opener)));
    boardRef.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus({ preventScroll: true });
  };
  const restart = () => commit(newRound(latest.current.opener));

  const changeOpponent = (next: Opponent) => {
    setOpponent(next);
    commit(newRound("X"));
  };
  const changeDifficulty = (next: Difficulty) => {
    setDifficulty(next);
    commit(newRound("X"));
  };

  let message: string;
  if (outcome?.winner) message = opponent === "friend" ? `${outcome.winner} wins` : outcome.winner === "X" ? "You win" : "Computer wins";
  else if (outcome) message = "It's a draw";
  else if (opponent === "friend") message = `${turn} to play`;
  else message = thinking ? "Computer is thinking" : "Your turn";

  return (
    <div className="contents">
      <dl className="flex flex-wrap gap-2.5 [grid-area:score]">
        <Stat label={opponent === "friend" ? "X wins" : "You (X)"} value={xWins} />
        <Stat label={opponent === "friend" ? "O wins" : "Computer (O)"} value={oWins} />
        <Stat label="Draws" value={draws} />
      </dl>

      <div className={boardSize}>
        <div
          ref={boardRef}
          role="group"
          aria-label="Tic Tac Toe board"
          onKeyDown={onKeyDown}
          className="relative grid aspect-square grid-cols-3 grid-rows-3 gap-2.5 rounded-3xl border border-border bg-surface-muted p-2.5 select-none sm:gap-3 sm:p-3"
        >
          {cells.map((mark, index) => {
            const row = Math.floor(index / 3);
            const col = index % 3;
            const inLine = line?.some((cell) => cell === index);
            return (
              <button
                key={index}
                type="button"
                {...cellProps(String(index), row, col)}
                aria-label={`Row ${row + 1}, column ${col + 1}: ${mark ? names[mark] : "empty"}`}
                aria-disabled={Boolean(mark || outcome || thinking) || undefined}
                onClick={() => onCell(index)}
                className={cn(
                  "group flex min-h-0 min-w-0 touch-manipulation items-center justify-center rounded-2xl border bg-surface transition-colors duration-200",
                  inLine ? cn(styles.winning, "border-accent bg-accent-soft") : "border-border",
                  !mark && !outcome && !thinking && "hover:border-border-strong",
                  outcome && !inLine && "opacity-60",
                )}
              >
                {mark ? (
                  <MarkArt mark={mark} className="size-[70%]" />
                ) : !outcome && !thinking ? (
                  <span aria-hidden className="flex size-full items-center justify-center opacity-0 transition-opacity group-hover:opacity-20 pointer-coarse:hidden">
                    <MarkArt mark={turn} className="size-[70%]" />
                  </span>
                ) : null}
              </button>
            );
          })}
          {line ? (
            <svg aria-hidden viewBox="0 0 3 3" className="pointer-events-none absolute inset-2.5 text-foreground sm:inset-3" fill="none" stroke="currentColor" strokeWidth={0.07} strokeLinecap="round">
              <line
                pathLength={1}
                className={styles.strike}
                x1={(line[0] % 3) + 0.5}
                y1={Math.floor(line[0] / 3) + 0.5}
                x2={(line[2] % 3) + 0.5}
                y2={Math.floor(line[2] / 3) + 0.5}
              />
            </svg>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col items-start gap-3 [grid-area:actions]">
        <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
          <p role="status" className="text-lg font-semibold text-foreground">
            {message}
          </p>
          {outcome ? (
            <button type="button" onClick={nextRound} className={primaryButton}>
              Next round
            </button>
          ) : null}
        </div>
        <Choice legend="Opponent" name="ttt-opponent" options={OPPONENTS} value={opponent} onChange={changeOpponent} />
        {opponent === "computer" ? (
          <Choice legend="Computer difficulty" name="ttt-difficulty" options={DIFFICULTIES} value={difficulty} onChange={changeDifficulty} />
        ) : null}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={restart} disabled={!cells.some(Boolean) || Boolean(outcome)} className={quietButton}>
            <RotateCcw aria-hidden className="size-4" />
            Restart round
          </button>
          <button type="button" onClick={() => SCORES[table].write("0,0,0")} disabled={!(xWins || oWins || draws)} className={quietButton}>
            <Trash2 aria-hidden className="size-4" />
            Reset scores
          </button>
        </div>
      </div>
    </div>
  );
}
