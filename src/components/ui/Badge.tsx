import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface BadgeProps {
  children: ReactNode;
  tone?: "neutral" | "accent";
  className?: string;
}

export function Badge({ children, tone = "neutral", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-[0.7rem] leading-none tracking-tight transition-colors duration-300",
        tone === "neutral" && "border-border bg-surface-muted/70 text-muted-foreground",
        tone === "accent" && "border-accent/25 bg-accent-soft text-accent",
        className,
      )}
    >
      {children}
    </span>
  );
}
