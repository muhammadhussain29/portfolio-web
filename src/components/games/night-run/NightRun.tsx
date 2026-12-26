"use client";

import { ArrowLeft, ArrowRight, Megaphone, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { NightRunAudio } from "@/lib/games/night-run/audio";
import { MAX_HORNS, createRun, honk, step, steer, type Run, type RunEvent } from "@/lib/games/night-run/engine";
import { drawFrame } from "@/lib/games/night-run/render";
import { createSprites, type SpriteSet } from "@/lib/games/night-run/sprites";
import { saveBest, saveSound, useBestScore, useSound } from "@/lib/games/night-run/storage";
import { useActivePanel } from "@/lib/floating-panel";
import { cn } from "@/utils/cn";

type Status = "ready" | "playing" | "paused" | "resuming" | "over";

interface Hud {
  score: number;
  combo: number;
  horns: number;
  kmh: number;
}

interface Result {
  score: number;
  distance: number;
  closeCalls: number;
  chai: number;
  record: boolean;
  sunrise: boolean;
}

const RESUME_SECONDS = 1.8;
const HUD_INTERVAL = 0.1;
const CRASH_HOLD_SECONDS = 0.75;
const START_HUD: Hud = { score: 0, combo: 1, horns: 1, kmh: 104 };

const format = new Intl.NumberFormat("en-US");

function readHud(run: Run): Hud {
  return { score: Math.floor(run.score), combo: run.combo, horns: run.horns, kmh: Math.round(run.speed * 3.6) };
}

function toastFor(event: RunEvent): string | null {
  switch (event.type) {
    case "close":
      return `Close! +${event.points}`;
    case "chai":
      return event.horn ? `Chai +${event.points}, horn ready` : `Chai +${event.points}`;
    case "horn-blocked":
      return { empty: "Horn empty, grab a chai", nobody: "Nobody ahead to move", "no-room": "No room to move over" }[event.reason];
    case "sunrise":
      return "Sunrise! +1,000";
    default:
      return null;
  }
}

const controlButton =
  "inline-flex size-10 items-center justify-center rounded-full bg-black/45 text-white transition-colors hover:bg-black/70 focus-visible:outline-white";
const primaryButton =
  "inline-flex h-12 items-center gap-2 rounded-full bg-[#f5b81c] px-6 text-base font-semibold text-[#231708] transition-[background-color,transform] duration-200 hover:bg-[#ffcf3f] active:scale-[0.97] focus-visible:outline-white";
const quietButton =
  "inline-flex h-12 items-center gap-2 rounded-full border border-white/35 bg-black/30 px-5 text-sm font-medium text-white transition-colors hover:border-white/70 hover:bg-black/50 focus-visible:outline-white";

function Overlay({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center-safe gap-4 overflow-y-auto bg-[rgb(12_10_32/0.62)] p-5 text-center text-white">{children}</div>
  );
}

/**
 * Canvas host for M9 Night Run. The run itself lives in a ref and is stepped
 * by requestAnimationFrame; React only renders the HUD and the menus.
 */
export function NightRun() {
  const [status, setStatus] = useState<Status>("ready");
  const [hud, setHud] = useState<Hud>(START_HUD);
  const [result, setResult] = useState<Result | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [countdown, setCountdown] = useState(3);
  const best = useBestScore();
  const sound = useSound();

  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const run = useRef<Run>(createRun());
  const audio = useRef<NightRunAudio | null>(null);
  const toastId = useRef(0);
  /** Seconds of animation, kept across pauses so nothing jumps. */
  const clock = useRef(0);
  /** Canvas pixels per CSS pixel. Lowered for good on devices that can't keep up. */
  const sharpness = useRef(2);

  /** Reacts to things that happened in the run: sound and a short message. */
  const report = useCallback((events: RunEvent[]) => {
    for (const event of events) {
      const text = toastFor(event);
      if (text) setToast({ id: ++toastId.current, text });
      const player = audio.current;
      if (!player) continue;
      if (event.type === "close") player.close(event.combo);
      else if (event.type === "chai") player.chai();
      else if (event.type === "horn") player.horn();
      else if (event.type === "horn-blocked") player.blocked();
      else if (event.type === "sunrise") player.sunrise();
      else player.crash();
    }
  }, []);

  /** Audio objects are only created inside a user gesture. */
  const wakeAudio = useCallback(() => {
    audio.current ??= new NightRunAudio();
    audio.current.enable();
  }, []);

  const start = useCallback(() => {
    run.current = createRun();
    if (sound) wakeAudio();
    setHud(START_HUD);
    setResult(null);
    setToast(null);
    setStatus("playing");
    frameRef.current?.focus({ preventScroll: true });
    frameRef.current?.scrollIntoView({ block: "nearest" });
  }, [sound, wakeAudio]);

  const pause = useCallback(() => setStatus((current) => (current === "playing" || current === "resuming" ? "paused" : current)), []);

  const resume = useCallback(() => {
    if (sound) wakeAudio();
    setCountdown(3);
    setStatus((current) => (current === "paused" ? "resuming" : current));
    frameRef.current?.focus({ preventScroll: true });
  }, [sound, wakeAudio]);

  const turn = useCallback((direction: -1 | 1) => steer(run.current, direction), []);
  const horn = useCallback(() => {
    report([honk(run.current)]);
    setHud(readHud(run.current));
  }, [report]);

  const toggleSound = () => {
    if (sound) audio.current?.disable();
    else wakeAudio();
    saveSound(!sound);
  };

  useEffect(() => () => audio.current?.dispose(), []);

  // The loop. While playing it steps the run; otherwise it only draws.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let sprites: SpriteSet | null = null;
    let width = 0;
    let height = 0;
    let frame = 0;
    let previous = 0;
    let sinceHud = 0;
    let sinceCrash = 0;
    let resumeLeft = RESUME_SECONDS;
    let pace = 1000 / 60;
    let frames = 0;

    const paint = () => {
      if (!width || !height) return;
      sprites ??= createSprites();
      const shake = run.current.crashed && status === "playing" ? Math.max(0, 1 - sinceCrash / 0.6) : 0;
      drawFrame({ ctx, sprites, width, height, calm }, run.current, clock.current, shake);
    };

    const finish = () => {
      const { score, distance, closeCalls, chaiCount, sunrise } = run.current;
      const total = Math.floor(score);
      setResult({ score: total, distance, closeCalls, chai: chaiCount, sunrise, record: saveBest(total) });
      setStatus("over");
    };

    const tick = (now: number) => {
      // A long frame (tab switch, slow device) slows the game instead of skipping ahead.
      const elapsed = previous ? now - previous : 0;
      const dt = Math.min(0.05, elapsed / 1000);
      previous = now;
      clock.current += dt;
      if (elapsed && elapsed < 250) {
        pace += (elapsed - pace) * 0.04;
        if (++frames > 60 && pace > 23 && Math.min(sharpness.current, window.devicePixelRatio || 1) > 1) {
          sharpness.current = Math.max(1, Math.min(sharpness.current, window.devicePixelRatio) - 0.5);
          pace = 1000 / 60;
          frames = 0;
          resize();
        }
      }

      if (status === "resuming") {
        resumeLeft -= dt;
        setCountdown(Math.max(1, Math.ceil((resumeLeft / RESUME_SECONDS) * 3)));
        if (resumeLeft <= 0) {
          setStatus("playing");
          return;
        }
      } else if (run.current.crashed) {
        sinceCrash += dt;
        audio.current?.setEngine(0);
        if (sinceCrash >= CRASH_HOLD_SECONDS) {
          paint();
          finish();
          return;
        }
      } else {
        report(step(run.current, dt, Math.random));
        audio.current?.setEngine(run.current.speed);
        sinceHud += dt;
        if (sinceHud >= HUD_INTERVAL || run.current.crashed) {
          sinceHud = 0;
          setHud(readHud(run.current));
        }
      }
      paint();
      frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(sharpness.current, window.devicePixelRatio || 1);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.imageSmoothingQuality = "high";
      paint();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const moving = status === "playing" || status === "resuming";
    if (moving) frame = requestAnimationFrame(tick);
    else audio.current?.setEngine(0);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [status, report]);

  // Leaving the tab, window or page pauses the run.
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

  // So does opening the floating games list, which takes the keyboard.
  const panelOpen = useActivePanel() !== null;
  if (panelOpen && (status === "playing" || status === "resuming")) setStatus("paused");

  useEffect(() => {
    if (status === "playing" || status === "resuming") audio.current?.setEngine(0);
    if ((status === "paused" || status === "over") && !panelOpen) primaryRef.current?.focus({ preventScroll: true });
  }, [status, panelOpen]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 1100);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Keyboard. Listens on the window so a stray click doesn't cost the controls.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      const onControl = Boolean(target?.closest("button, a, summary"));
      const key = event.key.toLowerCase();

      if (status === "playing") {
        // One press is one lane, however long the key is held.
        if (key === "arrowleft" || key === "a") {
          if (!event.repeat) turn(-1);
        } else if (key === "arrowright" || key === "d") {
          if (!event.repeat) turn(1);
        } else if ((key === " " && !onControl) || key === "arrowup" || key === "w" || key === "h") {
          if (!event.repeat) horn();
        } else if (key === "p" || key === "escape") pause();
        else if (key !== "arrowdown") return;
        event.preventDefault();
      } else if (status === "paused" && (key === "p" || key === "escape")) {
        event.preventDefault();
        resume();
      } else if ((status === "paused" || status === "over") && key === "r") {
        event.preventDefault();
        start();
      } else if ((status === "ready" || status === "over") && (key === " " || key === "enter") && frameRef.current?.contains(target) && !onControl) {
        event.preventDefault();
        start();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, turn, horn, pause, resume, start]);

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (status !== "playing" || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    turn(event.clientX < rect.left + rect.width / 2 ? -1 : 1);
  };

  const live = status === "playing" || status === "resuming";
  const soundLabel = sound ? "Turn sound off" : "Turn sound on";

  return (
    <div>
      <div
        ref={frameRef}
        tabIndex={-1}
        role="group"
        aria-label="M9 Night Run game"
        className="relative isolate scroll-mt-20 h-[min(74svh,38rem)] min-h-[min(25rem,78svh)] overflow-hidden rounded-3xl bg-[#1a1836] text-white shadow-[0_30px_80px_-30px_rgb(var(--shadow-color)/0.6)] outline-none select-none sm:aspect-video sm:h-auto sm:max-h-[78svh] sm:w-full"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          aria-label="A night motorway seen from behind your car. This game is visual and needs quick reactions."
          role="img"
          className={cn("absolute inset-0 size-full", live && "touch-none")}
        />

        {/* HUD */}
        {status !== "ready" ? (
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-4">
            <div className="rounded-2xl bg-black/45 px-3.5 py-2">
              <p className="text-2xl leading-none font-semibold tabular-nums sm:text-3xl">{format.format(hud.score)}</p>
              <p className="mt-1 text-xs text-white/85 tabular-nums">
                Best {format.format(Math.max(best, hud.score))}
                <span className="ml-2.5">{hud.kmh} km/h</span>
              </p>
            </div>
            <div className="pointer-events-auto flex gap-2">
              <button type="button" onClick={toggleSound} aria-label={soundLabel} title={soundLabel} className={controlButton}>
                {sound ? <Volume2 aria-hidden className="size-5" /> : <VolumeX aria-hidden className="size-5" />}
              </button>
              {live ? (
                <button type="button" onClick={pause} aria-label="Pause" title="Pause (P)" className={controlButton}>
                  <Pause aria-hidden className="size-5" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {live ? (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-20 flex flex-col items-center gap-2 sm:top-16">
              {hud.combo > 1 ? <p className="rounded-full bg-[#e0457b] px-3 py-0.5 text-sm font-semibold tabular-nums">Combo x{hud.combo}</p> : null}
              {toast ? (
                <p key={toast.id} className="chat-message rounded-full bg-black/55 px-3.5 py-1 text-sm font-medium">
                  {toast.text}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => {
                if (status === "playing") horn();
                frameRef.current?.focus({ preventScroll: true });
              }}
              aria-label={`Sound horn, ${hud.horns} of ${MAX_HORNS} left`}
              className={cn(
                "absolute bottom-3 left-1/2 inline-flex h-12 -translate-x-1/2 touch-manipulation items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors sm:bottom-4 sm:left-4 sm:translate-x-0",
                hud.horns ? "bg-[#f5b81c] text-[#231708] hover:bg-[#ffcf3f]" : "bg-black/50 text-white/80",
              )}
            >
              <Megaphone aria-hidden className="size-4" />
              Horn
              <span aria-hidden className="flex gap-1">
                {Array.from({ length: MAX_HORNS }, (_, i) => (
                  <span key={i} className={cn("size-2 rounded-full border border-current", i < hud.horns && "bg-current")} />
                ))}
              </span>
            </button>
          </>
        ) : null}

        {status === "resuming" ? (
          <p aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center text-8xl font-semibold tabular-nums">
            {countdown}
          </p>
        ) : null}

        {status === "ready" ? (
          <Overlay>
            <h2 className="font-display text-5xl italic sm:text-7xl">M9 Night Run</h2>
            <p className="max-w-sm text-balance text-white/90">Dodge the traffic, grab the chai, make it to sunrise.</p>
            <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-white/90">
              <li className="flex items-center gap-1.5">
                <ArrowLeft aria-hidden className="size-4" />
                <ArrowRight aria-hidden className="size-4" />
                <span className="pointer-coarse:hidden">Arrow keys to steer</span>
                <span className="hidden pointer-coarse:inline">Tap a side to steer</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Megaphone aria-hidden className="size-4" />
                <span className="pointer-coarse:hidden">Space for the horn</span>
                <span className="hidden pointer-coarse:inline">Horn moves a truck over</span>
              </li>
            </ul>
            <div className="mt-1 flex flex-wrap justify-center gap-2.5">
              <button type="button" onClick={start} className={primaryButton}>
                <Play aria-hidden className="size-5 fill-current" />
                Start driving
              </button>
              <button type="button" onClick={toggleSound} aria-pressed={sound} className={quietButton}>
                {sound ? <Volume2 aria-hidden className="size-4" /> : <VolumeX aria-hidden className="size-4" />}
                Sound {sound ? "on" : "off"}
              </button>
            </div>
            {best ? <p className="text-sm text-white/85 tabular-nums">Your best: {format.format(best)}</p> : null}
          </Overlay>
        ) : null}

        {status === "paused" ? (
          <Overlay>
            <h2 className="text-4xl font-semibold tracking-tight">Paused</h2>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button ref={primaryRef} type="button" onClick={resume} className={primaryButton}>
                <Play aria-hidden className="size-5 fill-current" />
                Resume
              </button>
              <button type="button" onClick={start} className={quietButton}>
                <RotateCcw aria-hidden className="size-4" />
                Restart
              </button>
            </div>
          </Overlay>
        ) : null}

        {status === "over" && result ? (
          <Overlay>
            <h2 className="text-lg font-medium text-white/90">{result.record ? "New best score" : result.sunrise ? "You saw the sun come up" : "End of the road"}</h2>
            <p className="text-6xl leading-none font-semibold tracking-tight tabular-nums sm:text-7xl">{format.format(result.score)}</p>
            <dl className="flex gap-6 text-sm">
              {[
                { label: "Distance", value: `${(result.distance / 1000).toFixed(1)} km` },
                { label: "Close calls", value: result.closeCalls },
                { label: "Chai", value: result.chai },
              ].map((item) => (
                <div key={item.label} className="flex flex-col-reverse">
                  <dt className="text-white/85">{item.label}</dt>
                  <dd className="text-lg font-semibold tabular-nums">{item.value}</dd>
                </div>
              ))}
            </dl>
            <button ref={primaryRef} type="button" onClick={start} className={primaryButton}>
              <RotateCcw aria-hidden className="size-5" />
              Drive again
            </button>
            {!result.record ? <p className="text-sm text-white/85 tabular-nums">Best: {format.format(best)}</p> : null}
          </Overlay>
        ) : null}
      </div>
      <p role="status" className="sr-only">
        {status === "playing" ? "Driving." : null}
        {status === "paused" ? "Paused." : null}
        {status === "over" && result ? `Run over. Score ${result.score}.${result.record ? " New best score." : ""}` : null}
      </p>
    </div>
  );
}
