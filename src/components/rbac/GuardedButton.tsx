"use client";

import { useId, type ComponentType, type SVGProps } from "react";
import { Lock } from "lucide-react";
import { PERMISSION_INFO } from "@/data/rbac";
import type { Permission } from "@/lib/rbac/policy";
import { cn } from "@/utils/cn";
import { useFlashClass, useRbac } from "./RbacProvider";

interface GuardedButtonProps {
  permission: Permission;
  label: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  onAction: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  /** Icon-only button; `label` becomes the accessible name. */
  iconOnly?: boolean;
  className?: string;
}

const VARIANTS = {
  primary: "bg-foreground text-background hover:bg-accent hover:text-accent-foreground",
  secondary: "border border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted",
  danger: "border border-border bg-surface text-rose-700 hover:border-rose-500/40 hover:bg-rose-500/10 dark:text-rose-400",
  ghost: "text-muted-foreground hover:bg-surface-muted hover:text-foreground",
} as const;

/**
 * A button bound to one permission. Allowed: a normal button whose click is
 * still authorized (and logged). Denied: hidden, locked or (with UI checks
 * off) clickable but refused by the mock API, depending on the playground mode.
 */
export function GuardedButton({
  permission,
  label,
  icon: Icon,
  onAction,
  variant = "secondary",
  iconOnly = false,
  className,
}: GuardedButtonProps) {
  const { can, mode, attempt } = useRbac();
  const flash = useFlashClass(permission);
  const reasonId = useId();
  const allowed = can(permission);

  if (!allowed && mode === "hide") return null;

  const locked = !allowed && mode === "disable";

  return (
    <button
      type="button"
      onClick={() => attempt(permission, onAction)}
      aria-disabled={locked || undefined}
      aria-describedby={locked ? reasonId : undefined}
      aria-label={iconOnly ? label : undefined}
      title={locked ? `Requires ${permission}` : iconOnly ? label : undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors duration-200",
        iconOnly ? "size-8" : "h-9 px-3",
        locked
          ? "cursor-not-allowed border border-dashed border-border-strong bg-transparent text-muted hover:bg-surface-muted/60"
          : VARIANTS[variant],
        flash,
        className,
      )}
    >
      {locked && iconOnly && Icon ? (
        // Keep the action recognisable; a small badge marks it as locked.
        <span aria-hidden className="relative">
          <Icon className="size-4 opacity-60" />
          <Lock className="absolute -right-1.5 -bottom-1 size-2.5 rounded-sm bg-surface text-foreground" />
        </span>
      ) : locked ? (
        <Lock aria-hidden className="size-3.5" />
      ) : Icon ? (
        <Icon aria-hidden className="size-4" />
      ) : null}
      {iconOnly ? null : <span>{label}</span>}
      {locked ? (
        <span id={reasonId} className="sr-only">
          Locked. Requires the {permission} permission ({PERMISSION_INFO[permission].label.toLowerCase()}).
        </span>
      ) : null}
    </button>
  );
}
