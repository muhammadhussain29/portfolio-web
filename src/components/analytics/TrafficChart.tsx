"use client";

import { useState, type KeyboardEvent } from "react";
import type { DayCount } from "@/lib/analytics/goatcounter";
import { cn } from "@/utils/cn";

const MAX_BARS = 92;

interface Bucket extends DayCount {
  label: string;
}

const parse = (day: string) => new Date(`${day}T00:00:00`);
const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const long = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const number = new Intl.NumberFormat("en-GB");

/** One bar per day, or per month once days would be too thin to read. */
function toBuckets(days: DayCount[]): { buckets: Bucket[]; unit: "day" | "month" } {
  if (days.length <= MAX_BARS) return { unit: "day", buckets: days.map((day) => ({ ...day, label: long.format(parse(day.day)) })) };
  const months = new Map<string, Bucket>();
  for (const { day, visits, visitors } of days) {
    const key = day.slice(0, 7);
    const bucket = months.get(key) ?? { day: `${key}-01`, label: month.format(parse(`${key}-01`)), visits: 0, visitors: 0 };
    bucket.visits += visits;
    bucket.visitors += visitors;
    months.set(key, bucket);
  }
  return { unit: "month", buckets: [...months.values()] };
}

function niceMax(value: number): number {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 4, 5, 10].find((factor) => factor * power >= value) ?? 10;
  return Math.max(4, step * power);
}

export function TrafficChart({ days }: { days: DayCount[] }) {
  const [active, setActive] = useState<number | null>(null);
  const { buckets, unit } = toBuckets(days);
  const max = niceMax(Math.max(0, ...buckets.map((bucket) => bucket.visits)));
  const current = active === null ? undefined : buckets[active];

  const onKeyDown = (event: KeyboardEvent) => {
    const last = buckets.length - 1;
    const from = active ?? last;
    const next = { ArrowLeft: Math.max(0, from - 1), ArrowRight: Math.min(last, from + 1), Home: 0, End: last }[event.key];
    if (event.key === "Escape") setActive(null);
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  };

  const first = buckets[0];
  const last = buckets.at(-1);

  return (
    <div>
      <div className="flex min-h-10 items-start justify-between gap-4">
        <p className="text-sm text-muted">Page visits per {unit}</p>
        <p aria-live="polite" className="text-right text-sm text-muted">
          {current ? (
            <>
              <span className="font-semibold text-foreground tabular-nums">{number.format(current.visits)}</span> page visits,{" "}
              <span className="font-semibold text-foreground tabular-nums">{number.format(current.visitors)}</span> visitors
              <br />
              {current.label}
            </>
          ) : null}
        </p>
      </div>

      <div className="mt-3 flex gap-3">
        <div aria-hidden className="flex h-52 flex-col justify-between text-right text-xs text-muted tabular-nums">
          {[max, max / 2, 0].map((tick) => (
            <span key={tick} className="-my-2">
              {number.format(tick)}
            </span>
          ))}
        </div>
        <div
          role="group"
          tabIndex={0}
          aria-label={`Page visits per ${unit}. Use the left and right arrow keys to read each ${unit}.`}
          onKeyDown={onKeyDown}
          onFocus={() => setActive((index) => index ?? buckets.length - 1)}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
          className="relative h-52 min-w-0 flex-1 rounded-sm"
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            <span className="h-px bg-border" />
            <span className="h-px bg-border" />
            <span className="h-px bg-border-strong" />
          </div>
          <div className="relative flex h-full">
            {buckets.map((bucket, index) => (
              <div
                key={bucket.day}
                onPointerEnter={() => setActive(index)}
                onPointerDown={() => setActive(index)}
                className={cn("flex h-full min-w-0 flex-1 items-end justify-center px-px", active === index && "bg-accent-soft")}
              >
                <span
                  className={cn("block w-full max-w-6 rounded-t bg-accent transition-colors", active === index && "bg-accent-strong")}
                  style={{ height: `${(bucket.visits / max) * 100}%`, minHeight: bucket.visits ? 2 : 0 }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
      {first && last ? (
        <div aria-hidden className="mt-2 flex justify-between pl-9 text-xs text-muted">
          <span>{unit === "day" ? short.format(parse(first.day)) : first.label}</span>
          {buckets.length > 1 ? <span>{unit === "day" ? short.format(parse(last.day)) : last.label}</span> : null}
        </div>
      ) : null}

      <details className="mt-5 text-sm">
        <summary className="w-fit cursor-pointer rounded font-medium text-foreground">Show as a table</summary>
        <div className="mt-3 max-h-72 overflow-auto rounded-xl border border-border">
          <table className="w-full text-left tabular-nums">
            <thead className="sticky top-0 bg-surface-muted text-xs text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium capitalize">{unit}</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Page visits</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Visitors</th>
              </tr>
            </thead>
            <tbody>
              {buckets.toReversed().map((bucket) => (
                <tr key={bucket.day} className="border-t border-border">
                  <th scope="row" className="px-3 py-1.5 font-normal text-muted-foreground">{bucket.label}</th>
                  <td className="px-3 py-1.5 text-right text-foreground">{number.format(bucket.visits)}</td>
                  <td className="px-3 py-1.5 text-right text-foreground">{number.format(bucket.visitors)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
