"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Choice, Overlay, Stat, boardSize, primaryButton, quietButton } from "@/components/games/ui";
import { useActivePanel } from "@/lib/floating-panel";
import { newSnake, tick, turn, type Direction, type SnakeGame } from "@/lib/games/snake";
import { storedRecord } from "@/lib/games/stored-value";
import { cn } from "@/utils/cn";
import { drawSnake } from "./draw";

type Speed = "slow" | "normal" | "fast";
type Status = "ready" | "playing" | "paused" | "over";

const SPEEDS = [
  { id: "slow", label: "Slow" },
  { id: "normal", label: "Normal" },
  { id: "fast", label: "Fast" },
] as const;
/** Seconds per cell. */
const STEP: Record<Speed, number> = { slow: 0.19, normal: 0.13, fast: 0.085 };
const RECORDS = { slow: storedRecord("snake:best:slow"), normal: storedRecord("snake:best:normal"), fast: storedRecord("snake:best:fast") };

const KEYS: Record<string, Direction> = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };
/** Finger travel, in pixels, that counts as a turn. */
const SWIPE = 18;

/** Shown before the first game, so the board isn't empty. */
const still = newSnake(() => 0.62);

export function Snake() {
  const [status, setStatus] = useState<Status>("ready");
  const [speed, setSpeed] = useState<Speed>("normal");
  const [eaten, setEaten] = useState(0);
  const [record, setRecord] = useState(false);
  const game = useRef<SnakeGame>(still);
  /** Seconds since the last step, kept across pauses. */
  const since = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const best = { slow: RECORDS.slow.useValue(), normal: RECORDS.normal.useValue(), fast: RECORDS.fast.useValue() }[speed];

  const panelOpen = useActivePanel() !== null;
  if (panelOpen && status === "playing") setStatus("paused");

  const start = useCallback(() => {
    game.current = newSnake(Math.random);
    since.current = 0;
    setEaten(0);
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
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let size = 0;
    let frame = 0;
    let previous = 0;
    let clock = 0;

    const paint = () => {
      if (size) drawSnake(ctx, size, game.current, calm ? 1 : Math.min(1, since.current / STEP[speed]), calm ? 0 : clock);
    };
    const loop = (now: number) => {
      // A slow frame slows the game down instead of jumping ahead.
      const dt = previous ? Math.min(0.06, (now - previous) / 1000) : 0;
      previous = now;
      clock += dt;
      since.current += dt;
      while (since.current >= STEP[speed] && game.current.state === "playing") {
        since.current -= STEP[speed];
        const before = game.current.eaten;
        game.current = tick(game.current, Math.random);
        if (game.current.eaten !== before) setEaten(game.current.eaten);
      }
      paint();
      if (game.current.state !== "playing") {
        setRecord(RECORDS[speed].save(game.current.eaten));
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
  }, [status, speed]);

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
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (status === "playing" && KEYS[key]) {
        if (!event.repeat) game.current = turn(game.current, KEYS[key]);
      } else if (key === "p" || key === "escape") {
        if (event.repeat || panelOpen) return;
        if (status === "playing") pause();
        else resume();
      } else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, panelOpen, pause, resume]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (status === "playing" && event.isPrimary) swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  // Turns as the finger moves, so one long swipe can steer around several corners.
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const from = swipe.current;
    if (!from || from.id !== event.pointerId || status !== "playing") return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
    game.current = turn(game.current, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
    swipe.current = { id: from.id, x: event.clientX, y: event.clientY };
  };
  const endSwipe = () => {
    swipe.current = null;
  };

  const plural = eaten === 1 ? "mango" : "mangoes";

  return (
    <div className="contents">
      <dl className="flex flex-wrap gap-2.5 [grid-area:score]">
        <Stat label="Mangoes" value={eaten} />
        <Stat label={`Best, ${speed}`} value={best || "None"} />
      </dl>

      <div className={cn(boardSize, "relative")}>
        <div
          ref={boardRef}
          tabIndex={-1}
          role="group"
          aria-label="Snake field"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endSwipe}
          onPointerCancel={endSwipe}
          className={cn("aspect-square overflow-hidden rounded-3xl bg-[#0f4a43] outline-none select-none", status === "playing" && "touch-none")}
        >
          <canvas ref={canvasRef} role="img" aria-label="A snake on a square field. This game is visual and needs quick reactions." className="size-full" />
        </div>
        {status === "ready" ? (
          <Overlay title="Ready?" detail="Eat the mangoes. Mind the walls and your own tail.">
            <button type="button" onClick={start} className={primaryButton}>
              <Play aria-hidden className="size-4 fill-current" />
              Start
            </button>
          </Overlay>
        ) : null}
        {status === "paused" ? (
          <Overlay title="Paused" detail={`${eaten} ${plural} so far`}>
            <button ref={actionRef} type="button" onClick={resume} className={primaryButton}>
              <Play aria-hidden className="size-4 fill-current" />
              Resume
            </button>
          </Overlay>
        ) : null}
        {status === "over" ? (
          <Overlay title={record ? "New best" : "Game over"} detail={`${eaten} ${plural}`}>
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
        ) : (
          <Choice legend="Speed" name="snake-speed" options={SPEEDS} value={speed} onChange={setSpeed} />
        )}
      </div>

      <p role="status" className="sr-only">
        {status === "playing" ? "Playing." : status === "paused" ? "Paused." : status === "over" ? `Game over. ${eaten} ${plural}.` : ""}
      </p>
    </div>
  );
}
