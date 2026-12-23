"use client";

import { Eye, EyeOff, Lock, ShieldOff } from "lucide-react";
import { PERSONAS } from "@/data/rbac";
import { ROLE_IDS, ROLES, effectivePermissions, PERMISSIONS } from "@/lib/rbac/policy";
import { cn } from "@/utils/cn";
import { useRbac, type EnforcementMode } from "./RbacProvider";

/** Role picker: native radios styled as persona cards (arrow keys move between them). */
export function RoleSwitcher() {
  const { role, setRole } = useRbac();

  return (
    <fieldset>
      <legend className="text-sm font-semibold text-foreground">Sign in as</legend>
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {ROLE_IDS.map((id) => {
          const persona = PERSONAS[id];
          const count = effectivePermissions(id).size;
          const checked = role === id;
          return (
            <label
              key={id}
              className={cn(
                "group relative flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-[border-color,background-color,box-shadow] duration-300",
                "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                checked
                  ? "border-accent/50 bg-accent-soft shadow-[0_0_0_1px_var(--accent)_inset]"
                  : "border-border bg-surface hover:border-border-strong",
              )}
            >
              <input
                type="radio"
                name="rbac-role"
                value={id}
                checked={checked}
                onChange={() => setRole(id)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold transition-colors duration-300",
                  checked ? "bg-accent text-accent-foreground" : "bg-surface-muted text-muted-foreground",
                )}
              >
                {persona.initials}
              </span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-foreground">{ROLES[id].label}</span>
                  <span className="text-xs text-muted">{persona.name}</span>
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">{persona.summary}</span>
                <span className="mt-2 block font-mono text-[0.7rem] text-muted-foreground">
                  {count} of {PERMISSIONS.length} permissions
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const MODES: { id: EnforcementMode; label: string; hint: string; icon: typeof Eye }[] = [
  { id: "hide", label: "Hide", hint: "Denied controls disappear", icon: EyeOff },
  { id: "disable", label: "Lock", hint: "Denied controls stay visible, locked", icon: Lock },
  { id: "off", label: "No UI checks", hint: "Simulates a tampered client", icon: ShieldOff },
];

/** How the UI reacts to denied permissions. */
export function ModeSwitcher() {
  const { mode, setMode } = useRbac();
  const active = MODES.find((item) => item.id === mode);

  return (
    <fieldset>
      <legend className="text-sm font-semibold text-foreground">Denied controls</legend>
      <div className="mt-3 inline-flex w-full rounded-xl border border-border bg-surface-muted/60 p-1 sm:w-auto">
        {MODES.map((item) => {
          const checked = mode === item.id;
          const Icon = item.icon;
          return (
            <label
              key={item.id}
              className={cn(
                "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-200 sm:flex-none",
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
              <Icon aria-hidden className="size-4" />
              {item.label}
            </label>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted" aria-live="polite">
        {active?.hint}
        {mode === "off" ? ". The mock API still checks every request." : "."}
      </p>
    </fieldset>
  );
}
