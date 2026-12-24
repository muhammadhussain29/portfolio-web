/** Shared control styles for the playground's admin surfaces. */

const buttonBase =
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 font-medium whitespace-nowrap transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50";

export const smallButton = `${buttonBase} h-9 text-sm text-foreground hover:border-border-strong hover:bg-surface-muted`;
export const tinyButton = `${buttonBase} h-8 text-xs text-foreground hover:border-border-strong hover:bg-surface-muted`;
export const dangerButton = `${buttonBase} h-9 text-sm text-rose-700 hover:border-rose-500/40 hover:bg-rose-500/10 dark:text-rose-400`;

/** 16px on small screens so iOS doesn't zoom when a field gains focus. */
export const fieldClass =
  "h-9 rounded-lg border border-border bg-surface px-2.5 text-base text-foreground placeholder:text-muted sm:text-sm";
