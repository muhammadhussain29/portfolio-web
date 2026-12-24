import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

/** Controls shared by the puzzle-style games. Night Run draws its own on the canvas. */

export const primaryButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold whitespace-nowrap text-accent-foreground transition-[background-color,transform] duration-200 hover:bg-accent-strong active:scale-[0.97]";
export const quietButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors duration-200 hover:border-border-strong hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-muted-foreground sm:px-4";

/** Capped by height too, so a whole square board fits on a phone held sideways. */
export const boardSize = "mx-auto w-full [grid-area:board] max-lg:max-w-[max(14rem,calc(100svh-6rem))]";

export function Stat({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
  return (
    <div className="relative min-w-20 rounded-2xl border border-border bg-surface px-4 py-2.5 sm:min-w-24">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-xl leading-tight font-semibold text-foreground tabular-nums">{value}</dd>
      {children}
    </div>
  );
}

interface ChoiceProps<T extends string> {
  legend: string;
  name: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** A segmented radio group. */
export function Choice<T extends string>({ legend, name, options, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className="flex rounded-xl border border-border bg-surface-muted/60 p-1">
        {options.map((option) => (
          <label
            key={option.id}
            className={cn(
              "relative flex min-h-9 flex-1 cursor-pointer items-center justify-center rounded-lg px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring pointer-coarse:min-h-11",
              option.id === value ? "bg-surface text-foreground card-shadow" : "text-muted hover:text-foreground",
            )}
          >
            <input type="radio" name={name} value={option.id} checked={option.id === value} onChange={() => onChange(option.id)} className="sr-only" />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Covers a board when a game ends. The parent must be positioned. */
export function Overlay({ title, detail, children }: { title: string; detail: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-3xl">
      <div className="game-overlay absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/75 p-5 text-center backdrop-blur-[3px]">
        <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{title}</h2>
        <p className="text-muted-foreground tabular-nums">{detail}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2.5">{children}</div>
      </div>
    </div>
  );
}
