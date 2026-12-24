"use client";

import { Eye, EyeOff, Lock, ShieldOff } from "lucide-react";
import { cn } from "@/utils/cn";
import { useRbac, type EnforcementMode } from "./RbacProvider";

const MODES: { id: EnforcementMode; label: string; hint: string; icon: typeof Eye }[] = [
  { id: "disable", label: "Lock", hint: "Denied controls stay visible, locked.", icon: Lock },
  { id: "hide", label: "Hide", hint: "Denied controls disappear.", icon: EyeOff },
  { id: "off", label: "No UI checks", hint: "Simulates a tampered client. The mock API still checks every request.", icon: ShieldOff },
];

/** How the console reacts to denied permissions. */
export function ModeSwitcher() {
  const { mode, setMode } = useRbac();

  return (
    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <legend className="sr-only">How denied controls behave</legend>
      <div className="inline-flex w-full rounded-xl border border-border bg-surface-muted/60 p-1 sm:w-auto">
        {MODES.map((item) => {
          const checked = mode === item.id;
          const Icon = item.icon;
          return (
            <label
              key={item.id}
              className={cn(
                "relative flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 sm:flex-none",
                "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                checked ? "bg-surface text-foreground card-shadow" : "text-muted hover:text-foreground",
              )}
            >
              <input
                type="radio"
                name="rbac-mode"
                value={item.id}
                checked={checked}
                onChange={() => setMode(item.id)}
                className="sr-only"
              />
              <Icon aria-hidden className="size-3.5" />
              {item.label}
            </label>
          );
        })}
      </div>
      <p className="text-xs text-muted" aria-live="polite">
        {MODES.find((item) => item.id === mode)?.hint}
      </p>
    </fieldset>
  );
}
