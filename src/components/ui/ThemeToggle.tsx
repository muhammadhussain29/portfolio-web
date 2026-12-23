"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, type MouseEvent } from "react";
import {
  applyTheme,
  getDocumentTheme,
  getStoredTheme,
  getSystemTheme,
  persistTheme,
} from "@/lib/theme";
import { cn } from "@/utils/cn";
import type { ResolvedTheme } from "@/types";

interface ThemeToggleProps {
  className?: string;
}

/**
 * The visible icon is chosen purely with CSS (`dark:` variant), so server and
 * client markup are identical and there is nothing to hydrate-mismatch.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  // Follow OS theme changes for visitors who haven't picked a theme yet.
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (getStoredTheme() === null) applyTheme(getSystemTheme());
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const handleToggle = (event: MouseEvent<HTMLButtonElement>) => {
    const next: ResolvedTheme = getDocumentTheme() === "dark" ? "light" : "dark";
    persistTheme(next);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;

    if (reduceMotion) {
      applyTheme(next);
      return;
    }

    if (typeof document.startViewTransition !== "function") {
      root.classList.add("theme-transition");
      applyTheme(next);
      window.setTimeout(() => root.classList.remove("theme-transition"), 400);
      return;
    }

    // Circular reveal expanding from the toggle button.
    const { clientX, clientY } = event;
    const x = clientX || window.innerWidth - 40;
    const y = clientY || 40;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    const transition = document.startViewTransition(() => applyTheme(next));
    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
          },
          {
            duration: 550,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {
        /* transition skipped — theme is already applied */
      });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Toggle colour theme"
      title="Toggle colour theme"
      className={cn(
        "group relative inline-flex size-9 items-center justify-center rounded-full border border-border bg-surface/70 text-muted-foreground transition-[color,border-color,background-color,transform] duration-300 hover:border-border-strong hover:text-foreground active:scale-95",
        className,
      )}
    >
      <Sun
        aria-hidden
        className="size-[1.05rem] transition-transform duration-500 group-hover:rotate-45 dark:hidden"
      />
      <Moon
        aria-hidden
        className="hidden size-[1.05rem] transition-transform duration-500 group-hover:-rotate-12 dark:block"
      />
    </button>
  );
}
