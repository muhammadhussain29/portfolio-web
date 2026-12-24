"use client";

import { Check, Hourglass, MousePointerClick, RotateCcw, TriangleAlert, Zap, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { Stat, boardSize, quietButton } from "@/components/games/ui";
import { NEW_GAME, ROUNDS, average, nextRound, randomWait, react, type Phase, type ReactionGame } from "@/lib/games/reaction-test";
import { storedRecord } from "@/lib/games/stored-value";
import { cn } from "@/utils/cn";

const record = storedRecord("reaction:best", "lower");

const LOOK: Record<Phase, { icon: LucideIcon; className: string }> = {
  intro: { icon: MousePointerClick, className: "border-border bg-surface text-foreground" },
  waiting: { icon: Hourglass, className: "border-transparent bg-[#3b34a8] text-white" },
  go: { icon: Zap, className: "border-transparent bg-[#15803d] text-white" },
  early: { icon: TriangleAlert, className: "border-transparent bg-[#9a3412] text-white" },
  result: { icon: Check, className: "border-border bg-surface text-foreground" },
  summary: { icon: Check, className: "border-border bg-surface text-foreground" },
};

function copyFor({ phase, times }: ReactionGame): { title: string; detail: string } {
  const last = times.at(-1) ?? 0;
  switch (phase) {
    case "intro":
      return { title: "Ready?", detail: "Press here to start round 1" };
    case "waiting":
      return { title: "Wait for green", detail: `Round ${times.length + 1} of ${ROUNDS}` };
    case "go":
      return { title: "Now!", detail: "Press as fast as you can" };
    case "early":
      return { title: "Too soon", detail: `That was a false start. Press to replay round ${times.length + 1}` };
    case "result":
      return { title: `${last} ms`, detail: `Press for round ${times.length + 1} of ${ROUNDS}` };
    case "summary":
      return { title: `${average(times)} ms average`, detail: `Fastest ${Math.min(...times)} ms. Press to play again` };
  }
}

/**
 * The clock runs from the frame that paints green to the timestamp the browser
 * gives the press, so React's own render time isn't counted.
 */
export function ReactionTest() {
  const [game, setGame] = useState<ReactionGame>(NEW_GAME);
  const [newBest, setNewBest] = useState(false);
  const latest = useRef(game);
  const greenAt = useRef<number | null>(null);
  /** A press that ended a round is followed by a click, which mustn't start the next one. */
  const skipClick = useRef(false);
  const best = record.useValue();

  const { phase, times } = game;
  const timed = phase === "waiting" || phase === "go";

  const commit = useCallback((next: ReactionGame) => {
    latest.current = next;
    setGame(next);
  }, []);

  const press = (timeStamp: number) => {
    const current = latest.current;
    if (current.phase !== "waiting" && current.phase !== "go") {
      if (current.phase === "summary") setNewBest(false);
      greenAt.current = null;
      commit(nextRound(current));
      return;
    }
    const next = react(current, greenAt.current === null ? null : timeStamp - greenAt.current);
    if (next.times.length > current.times.length && record.save(next.times[next.times.length - 1])) setNewBest(true);
    commit(next);
  };

  useEffect(() => {
    if (phase !== "waiting") return;
    const timer = window.setTimeout(() => commit({ ...latest.current, phase: "go" }), randomWait(Math.random));
    return () => window.clearTimeout(timer);
  }, [phase, commit]);

  // A layout effect, because an ordinary one may only run after green is on screen.
  useLayoutEffect(() => {
    if (phase !== "go") return;
    const frame = requestAnimationFrame((time) => {
      greenAt.current = time;
    });
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  // A round can't be timed while the page is hidden, so it goes back to the start screen.
  useEffect(() => {
    if (!timed) return;
    const stop = () => {
      if (document.hidden) commit({ ...latest.current, phase: latest.current.times.length ? "result" : "intro" });
    };
    document.addEventListener("visibilitychange", stop);
    return () => document.removeEventListener("visibilitychange", stop);
  }, [timed, commit]);

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    skipClick.current = false;
    if (!timed || !event.isPrimary || event.button !== 0) return;
    skipClick.current = true;
    press(event.timeStamp);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) press(event.timeStamp);
  };
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    press(event.timeStamp);
  };

  const restart = () => {
    greenAt.current = null;
    setNewBest(false);
    commit(NEW_GAME);
  };

  const { icon: Icon, className } = LOOK[phase];
  const { title, detail } = copyFor(game);
  const slowest = Math.max(...times, 1);

  return (
    <div className="contents">
      <dl className="flex flex-wrap gap-2.5 [grid-area:score]">
        <Stat label="Average" value={times.length ? `${average(times)} ms` : "None"} />
        <Stat label="Personal best" value={best ? `${best} ms` : "None"} />
      </dl>

      <div className={boardSize}>
        <button
          type="button"
          onPointerDown={onPointerDown}
          onKeyDown={onKeyDown}
          // Firefox clicks a button when Space is released, even if the key press was handled.
          onKeyUp={(event) => {
            if (event.key === " ") event.preventDefault();
          }}
          onClick={onClick}
          data-phase={phase}
          className={cn(
            "flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-3xl border p-6 text-center select-none lg:aspect-auto lg:h-[min(34rem,calc(100svh-11rem))]",
            timed ? "touch-none" : "touch-manipulation",
            className,
          )}
        >
          <span key={phase} className="motion-pop flex flex-col items-center gap-3">
            <Icon aria-hidden strokeWidth={1.6} className="size-12 sm:size-14" />
            <span className="text-4xl font-semibold tracking-tight text-balance tabular-nums sm:text-5xl">{title}</span>
            <span className="max-w-64 text-base leading-relaxed text-balance">{detail}</span>
            {newBest && (phase === "result" || phase === "summary") ? <span className="text-sm font-semibold text-accent-2">New personal best</span> : null}
          </span>
        </button>
      </div>

      <div className="[grid-area:actions]">
        <ol aria-label="Rounds" className="grid max-w-md grid-cols-5 gap-2">
          {Array.from({ length: ROUNDS }, (_, index) => {
            const time = times[index];
            return (
              <li key={index} className="flex flex-col gap-1.5">
                <span aria-hidden className="flex h-14 items-end overflow-hidden rounded-lg bg-surface-muted">
                  <span
                    className="w-full origin-bottom bg-accent transition-transform duration-300 motion-reduce:transition-none"
                    style={{ height: "100%", transform: `scaleY(${time ? time / slowest : 0})` }}
                  />
                </span>
                <span className="text-center text-xs text-muted tabular-nums">
                  <span className="sr-only">Round {index + 1}: </span>
                  {time ? `${time} ms` : "Not yet"}
                </span>
              </li>
            );
          })}
        </ol>
        <button type="button" onClick={restart} disabled={phase === "intro"} className={cn(quietButton, "mt-4")}>
          <RotateCcw aria-hidden className="size-4" />
          Restart
        </button>
      </div>

      <p role="status" className="sr-only">
        {phase === "intro" ? "" : `${title}. ${detail}.`}
      </p>
    </div>
  );
}
