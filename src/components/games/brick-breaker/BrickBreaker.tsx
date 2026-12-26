"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Overlay, Stat, boardSize, primaryButton, quietButton } from "@/components/games/ui";
import { useActivePanel } from "@/lib/floating-panel";
import { FIELD, LIVES, newBricks, step, type BrickGame, type PaddleInput } from "@/lib/games/bricks";
import { storedRecord } from "@/lib/games/stored-value";
import { cn } from "@/utils/cn";
import { drawBricks } from "./draw";

type Status = "ready" | "playing" | "paused" | "over";

const RECORD = storedRecord("brick-breaker:best");
const KEYS: Record<string, -1 | 1> = { arrowleft: -1, a: -1, arrowright: 1, d: 1 };
/** Longest step in seconds, so a slow frame can't throw the ball across the field. */
const MAX_FRAME = 0.05;

export function BrickBreaker() {
  const [status, setStatus] = useState<Status>("ready");
  const [shown, setShown] = useState({ score: 0, lives: LIVES, level: 1 });
  const [record, setRecord] = useState(false);
  const game = useRef<BrickGame>(newBricks());
  const held = useRef(new Set<string>());
  /** Where a finger or the mouse wants the paddle; null once a key takes over. */
  const pointer = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const best = RECORD.useValue();

  const panelOpen = useActivePanel() !== null;
  if (panelOpen && status === "playing") setStatus("paused");

  const start = useCallback(() => {
    game.current = newBricks();
    pointer.current = null;
    setShown({ score: 0, lives: LIVES, level: 1 });
    setRecord(false);
    setStatus("playing");
    boardRef.current?.focus({ preventScroll: true });
  }, []);
  const pause = useCallback(() => setStatus((now) => (now === "playing" ? "paused" : now)), []);
  const resume = useCallback(() => {
    setStatus((now) => (now === "paused" ? "playing" : now));
    boardRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let size = 0;
    let frame = 0;
    let previous = 0;

    const paint = () => {
      if (size) drawBricks(ctx, size, game.current);
    };
    const loop = (now: number) => {
      const seconds = previous ? Math.min(MAX_FRAME, (now - previous) / 1000) : 0;
      previous = now;
      const keys = [...held.current].reduce((sum, key) => sum + (KEYS[key] ?? 0), 0);
      const input: PaddleInput = pointer.current === null ? { move: Math.sign(keys) as -1 | 0 | 1 } : { to: pointer.current };
      const before = game.current;
      const next = step(before, seconds, input);
      game.current = next;
      if (next.score !== before.score || next.lives !== before.lives || next.level !== before.level) {
        setShown({ score: next.score, lives: next.lives, level: next.level });
      }
      paint();
      if (next.over) {
        setRecord(RECORD.save(next.score));
        setStatus("over");
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    const observer = new ResizeObserver(() => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      size = canvas.clientWidth;
      canvas.width = canvas.height = Math.round(size * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint();
    });
    observer.observe(canvas);
    if (status === "playing") frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [status]);

  // Leaving the tab, window or page pauses the game.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) pause();
    };
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibility);
      pause();
    };
  }, [pause]);

  useEffect(() => {
    if ((status === "paused" || status === "over") && !panelOpen) actionRef.current?.focus({ preventScroll: true });
  }, [status, panelOpen]);

  // On the window, so a stray click doesn't cost the controls.
  useEffect(() => {
    if (status !== "playing" && status !== "paused") return;
    const keys = held.current;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (status === "playing" && KEYS[key]) {
        pointer.current = null;
        keys.add(key);
      } else if (key === "p" || key === "escape") {
        if (event.repeat || panelOpen) return;
        if (status === "playing") pause();
        else resume();
      } else return;
      event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      keys.clear();
    };
  }, [status, panelOpen, pause, resume]);

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    if (status !== "playing" || !event.isPrimary) return;
    const box = event.currentTarget.getBoundingClientRect();
    pointer.current = ((event.clientX - box.left) / box.width) * FIELD;
  };

  return (
    <div className="contents">
      <dl className="flex flex-wrap gap-2.5 [grid-area:score] max-sm:gap-2 max-sm:*:min-w-0! max-sm:*:flex-1 max-sm:*:px-3!">
        <Stat label="Score" value={shown.score} />
        <Stat label="Lives" value={shown.lives} />
        <Stat label="Level" value={shown.level} />
        <Stat label="Best" value={best || "None"} />
      </dl>

      <div className={cn(boardSize, "relative")}>
        <div
          ref={boardRef}
          tabIndex={-1}
          role="group"
          aria-label="Brick Breaker field"
          onPointerDown={(event) => {
            if (status === "playing") event.currentTarget.setPointerCapture(event.pointerId);
            follow(event);
          }}
          onPointerMove={follow}
          className={cn("aspect-square overflow-hidden rounded-3xl bg-[#1b1a33] outline-none select-none", status === "playing" && "cursor-none touch-none")}
        >
          <canvas ref={canvasRef} role="img" aria-label="A paddle, a ball and rows of bricks. This game is visual and needs quick reactions." className="size-full" />
        </div>
        {status === "ready" ? (
          <Overlay title="Ready?" detail="Keep the ball up and clear the wall.">
            <button type="button" onClick={start} className={primaryButton}>
              <Play aria-hidden className="size-4 fill-current" />
              Start
            </button>
          </Overlay>
        ) : null}
        {status === "paused" ? (
          <Overlay title="Paused" detail={`${shown.score} points so far`}>
            <button ref={actionRef} type="button" onClick={resume} className={primaryButton}>
              <Play aria-hidden className="size-4 fill-current" />
              Resume
            </button>
          </Overlay>
        ) : null}
        {status === "over" ? (
          <Overlay title={record ? "New best" : "Game over"} detail={`${shown.score} points, level ${shown.level}`}>
            <button ref={actionRef} type="button" onClick={start} className={primaryButton}>
              Play again
            </button>
          </Overlay>
        ) : null}
      </div>

      <div className="flex min-h-11 flex-wrap items-center gap-2.5 [grid-area:actions]">
        {status === "playing" || status === "paused" ? (
          <>
            <button type="button" onClick={status === "playing" ? pause : resume} className={quietButton}>
              {status === "playing" ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
              {status === "playing" ? "Pause" : "Resume"}
            </button>
            <button type="button" onClick={start} className={quietButton}>
              <RotateCcw aria-hidden className="size-4" />
              Restart
            </button>
          </>
        ) : null}
      </div>

      <p role="status" className="sr-only">
        {status === "playing" ? `Playing. Level ${shown.level}, ${shown.lives} lives.` : status === "paused" ? "Paused." : status === "over" ? `Game over. ${shown.score} points.` : ""}
      </p>
    </div>
  );
}
