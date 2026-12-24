"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Gamepad2, X } from "lucide-react";
import { useCallback, useEffect, useRef, type KeyboardEvent } from "react";
import { GAMES, isGamePage } from "@/data/games";
import { closePanel, openPanel, useActivePanel } from "@/lib/floating-panel";
import { cn } from "@/utils/cn";
import { GameIcon } from "./GameIcon";

const PANEL_ID = "games-panel";

/** Floating button above the assistant that lists every game. Mounted once, in the root layout. */
export function GamesLauncher() {
  const pathname = usePathname();
  const open = useActivePanel() === "games";
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  // The assistant steps aside on game pages, so the launcher takes its place.
  const alone = isGamePage(pathname);

  const close = useCallback(() => {
    closePanel("games");
    launcherRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>("[data-game]")?.focus({ preventScroll: true });
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) closePanel("games");
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Back and forward buttons change the page without a click in the panel.
  useEffect(() => () => closePanel("games"), [pathname]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Games listen for keys on the window; keys pressed here are not for them.
    event.stopPropagation();
    if (!open) return;
    if (event.key === "Escape") {
      close();
      return;
    }
    const links = [...(panelRef.current?.querySelectorAll<HTMLElement>("[data-game]") ?? [])];
    const index = links.indexOf(document.activeElement as HTMLElement);
    let next: HTMLElement | undefined;
    if (event.key === "ArrowDown") next = links[(index + 1) % links.length];
    else if (event.key === "ArrowUp") next = links.at(index <= 0 ? -1 : index - 1);
    else if (event.key === "Home") next = links[0];
    else if (event.key === "End") next = links.at(-1);
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  const label = open ? "Close games" : "Open games";

  return (
    <div ref={rootRef} onKeyDown={onKeyDown} className="print:hidden">
      <button
        ref={launcherRef}
        type="button"
        onClick={() => (open ? close() : openPanel("games"))}
        aria-expanded={open}
        aria-controls={PANEL_ID}
        aria-label={label}
        className={cn(
          "group fixed right-4 z-40 inline-flex items-center justify-center rounded-full border border-border bg-surface text-foreground shadow-[0_10px_30px_-10px_rgb(var(--shadow-color)/0.45)] transition-[transform,border-color,color] duration-300 hover:-translate-y-0.5 hover:border-accent hover:text-accent active:scale-95 sm:right-6",
          alone
            ? "bottom-[max(1rem,env(safe-area-inset-bottom))] size-11 sm:bottom-6 sm:size-14"
            : "bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.25rem)] size-14 sm:bottom-[5.75rem]",
        )}
      >
        <Gamepad2 aria-hidden className={cn("absolute size-6 transition-[opacity,transform] duration-200", open && "scale-50 rotate-45 opacity-0")} />
        <X aria-hidden className={cn("absolute size-6 transition-[opacity,transform] duration-200", !open && "scale-50 -rotate-45 opacity-0")} />
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute right-full mr-3 rounded-lg bg-foreground px-2.5 py-1 text-xs font-medium whitespace-nowrap text-background opacity-0 transition-opacity duration-200",
            !open && "group-hover:opacity-100 group-focus-visible:opacity-100",
          )}
        >
          Games
        </span>
      </button>

      <div
        ref={panelRef}
        id={PANEL_ID}
        role="dialog"
        aria-label="Games"
        inert={!open}
        className={cn(
          "fixed right-[5.25rem] bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex max-h-[calc(100dvh-6rem)] w-[min(20rem,calc(100vw-6.25rem))] origin-bottom-right flex-col overflow-hidden rounded-3xl border border-border bg-surface text-foreground shadow-[0_24px_64px_-16px_rgb(var(--shadow-color)/0.45)] sm:right-[5.75rem] sm:bottom-6",
          "duration-200 ease-out motion-reduce:transition-none",
          // Visibility is only animated on the way out: a panel that is still turning visible can't take focus.
          open ? "visible transition-[opacity,transform]" : "invisible translate-y-2 scale-95 opacity-0 transition-[opacity,transform,visibility]",
        )}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border py-2 pr-2 pl-4">
          <p className="text-sm font-semibold">Games</p>
          <button
            type="button"
            onClick={close}
            aria-label="Close games panel"
            className="inline-flex size-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <ul className="min-h-0 overflow-y-auto overscroll-contain p-2">
          {GAMES.map((game) => {
            const current = pathname === game.href;
            return (
              <li key={game.slug}>
                <Link
                  href={game.href}
                  // Nothing to preload until the visitor opens the panel.
                  prefetch={open ? undefined : false}
                  data-game
                  aria-current={current ? "page" : undefined}
                  onClick={() => closePanel("games")}
                  className="group/item flex min-h-13 items-center gap-3 rounded-2xl px-2.5 py-2 transition-colors duration-150 -outline-offset-2 hover:bg-surface-muted aria-[current=page]:bg-surface-muted"
                >
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <GameIcon slug={game.slug} className="size-[1.15rem]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{game.name}</span>
                    <span className="block text-xs text-muted">{current ? "You're here" : game.kind}</span>
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="size-4 shrink-0 -translate-x-1 text-muted opacity-0 transition-[opacity,transform] duration-200 group-hover/item:translate-x-0 group-hover/item:opacity-100 group-focus-visible/item:translate-x-0 group-focus-visible/item:opacity-100"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
