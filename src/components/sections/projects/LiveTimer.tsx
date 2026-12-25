"use client";

import { Timer } from "lucide-react";
import { useEffect, useState } from "react";

/** The clock starts partway through a work session: 02:14:36. */
const START_SECONDS = 2 * 3600 + 14 * 60 + 36;
const RING = 2 * Math.PI * 52;

const pad = (value: number) => String(value).padStart(2, "0");

/** ChronoTrack's running timer. The ring fills once a minute. Stands still with reduced motion. */
export function LiveTimer() {
  const [seconds, setSeconds] = useState(START_SECONDS);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Measured from the clock, so a throttled background tab catches up instead of falling behind.
    const startedAt = Date.now();
    const id = setInterval(() => {
      setSeconds(START_SECONDS + Math.round((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const inMinute = seconds % 60;

  return (
    <div className="relative flex size-28 items-center justify-center sm:size-32">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
        <circle cx="60" cy="60" r="52" fill="none" stroke="var(--border-strong)" strokeWidth="6" />
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={RING}
          strokeDashoffset={RING * (1 - Math.max(inMinute, 0.5) / 60)}
          // No transition when a new minute empties the ring, or it would run backwards.
          className={inMinute === 0 ? undefined : "transition-[stroke-dashoffset] duration-1000 ease-linear"}
        />
      </svg>
      <div className="flex flex-col items-center">
        <Timer className="size-4 text-accent" />
        <span className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">
          {pad(Math.floor(seconds / 3600) % 100)}:{pad(Math.floor(seconds / 60) % 60)}
          <span className="motion-blink">:</span>
          {pad(inMinute)}
        </span>
      </div>
    </div>
  );
}
