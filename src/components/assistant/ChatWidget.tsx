"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, RotateCw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ComponentType, type KeyboardEvent } from "react";
import { BrandMark } from "@/components/layout/BrandMark";
import { isGamePage } from "@/data/games";
import { closePanel, openPanel, useActivePanel } from "@/lib/floating-panel";
import { OPEN_ASSISTANT_EVENT } from "@/lib/ask/open";
import type { KnowledgeBase } from "@/lib/ask/types";
import { cn } from "@/utils/cn";
import type { ConversationProps } from "./Conversation";

const LOAD_TIMEOUT_MS = 12_000;
const PANEL_ID = "assistant-panel";

type Load =
  | { status: "idle" | "loading" | "error" }
  | { status: "ready"; knowledge: KnowledgeBase; Conversation: ComponentType<ConversationProps> };

function isKnowledgeBase(value: unknown): value is KnowledgeBase {
  return typeof value === "object" && value !== null && "projects" in value && "profile" in value && "posts" in value;
}

/** The answer engine and its data are only downloaded when the chat is first opened. */
async function loadAssistant() {
  const [module, knowledge] = await Promise.all([
    import("./Conversation"),
    fetch("/api/assistant", { signal: AbortSignal.timeout(LOAD_TIMEOUT_MS) }).then((response) => {
      if (!response.ok) throw new Error(`Assistant data: ${response.status}`);
      return response.json() as Promise<unknown>;
    }),
  ]);
  if (!isKnowledgeBase(knowledge)) throw new Error("Assistant data: unexpected shape");
  return { knowledge, Conversation: module.Conversation };
}

const isSheet = () => window.matchMedia("(max-width: 639px)").matches;

/** Floating portfolio assistant, mounted once in the root layout so it survives navigation. */
export function ChatWidget() {
  const pathname = usePathname();
  const [visibility, setVisibility] = useState<"closed" | "open" | "closing">("closed");
  const [load, setLoad] = useState<Load>({ status: "idle" });
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const loading = useRef(false);
  // On game pages the button would sit on top of the board.
  const hidden = isGamePage(pathname);
  const open = visibility === "open" && !hidden;

  const start = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    setLoad({ status: "loading" });
    try {
      setLoad({ status: "ready", ...(await loadAssistant()) });
    } catch {
      loading.current = false;
      setLoad({ status: "error" });
    }
  }, []);

  const show = useCallback(() => {
    setVisibility("open");
    void start();
  }, [start]);

  const close = useCallback(() => {
    const animate = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    setVisibility(animate ? "closing" : "closed");
    launcherRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    window.addEventListener(OPEN_ASSISTANT_EVENT, show);
    return () => window.removeEventListener(OPEN_ASSISTANT_EVENT, show);
  }, [show]);

  // Only one floating panel at a time: opening the games list closes the chat.
  const gamesOpen = useActivePanel() === "games";
  if (gamesOpen && visibility === "open") setVisibility("closed");

  useEffect(() => {
    if (!open) return;
    openPanel("chat");
    return () => closePanel("chat");
  }, [open]);

  // Move focus into the panel, and stop the page scrolling behind the full-screen sheet.
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
    if (!isSheet()) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previous;
    };
  }, [open]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
      return;
    }
    // The mobile sheet covers the page, so keep Tab inside it.
    if (event.key !== "Tab" || !isSheet()) return;
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input, [tabindex='0']")];
    const first = items[0];
    const last = items.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === event.currentTarget)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  if (hidden) return null;

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={open ? close : show}
        aria-expanded={open}
        aria-controls={PANEL_ID}
        aria-label={open ? "Close the portfolio assistant" : "Open the portfolio assistant"}
        className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 inline-flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-[0_10px_30px_-8px_rgb(var(--shadow-color)/0.55)] transition-[transform,background-color] duration-300 hover:-translate-y-0.5 hover:bg-accent-strong active:scale-95 sm:right-6 sm:bottom-6 print:hidden"
      >
        <MessageCircle aria-hidden className={cn("absolute size-6 transition-[opacity,transform] duration-200", open && "scale-50 rotate-45 opacity-0")} />
        <X aria-hidden className={cn("absolute size-6 transition-[opacity,transform] duration-200", !open && "scale-50 -rotate-45 opacity-0")} />
      </button>

      <div
        ref={panelRef}
        id={PANEL_ID}
        role="dialog"
        aria-label="Portfolio assistant"
        tabIndex={-1}
        hidden={visibility === "closed"}
        inert={visibility !== "open"}
        data-closing={visibility === "closing" || undefined}
        onKeyDown={onKeyDown}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && visibility === "closing") setVisibility("closed");
        }}
        className={cn(
          "chat-panel fixed z-[70] flex-col overflow-hidden bg-surface text-foreground outline-none",
          visibility === "closed" ? "hidden" : "flex",
          "inset-0 h-dvh pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]",
          "sm:inset-auto sm:right-[5.75rem] sm:bottom-6 sm:h-[min(38rem,calc(100dvh-7rem))] sm:w-[25rem] sm:rounded-2xl sm:border sm:border-border sm:p-0 sm:shadow-[0_24px_64px_-16px_rgb(var(--shadow-color)/0.45)]",
        )}
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
          <BrandMark />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">Portfolio assistant</p>
            <p className="text-xs text-muted">Rule-based, answers from this site</p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close chat"
            className="inline-flex size-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        {load.status === "ready" ? (
          <load.Conversation
            knowledge={load.knowledge}
            open={open}
            onNavigate={() => {
              // The sheet covers the page on phones, so a followed link closes it.
              if (isSheet()) setVisibility("closed");
            }}
          />
        ) : load.status === "error" ? (
          <div role="alert" className="flex flex-1 flex-col items-start justify-center gap-4 p-6 text-sm">
            <p className="text-base font-semibold text-foreground">The assistant couldn&apos;t load</p>
            <p className="leading-relaxed text-muted">Check your connection and try again. The contact page works without it.</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  panelRef.current?.focus({ preventScroll: true });
                  void start();
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <RotateCw aria-hidden className="size-4" />
                Try again
              </button>
              <Link
                href="/contact"
                onClick={() => setVisibility("closed")}
                className="inline-flex h-10 items-center rounded-full border border-border px-4 font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-muted"
              >
                Contact page
              </Link>
            </div>
          </div>
        ) : (
          <div role="status" className="flex flex-1 flex-col justify-end gap-3 p-4">
            <span className="sr-only">Loading the assistant</span>
            <span aria-hidden className="h-16 w-4/5 animate-pulse rounded-2xl bg-surface-muted" />
            <span aria-hidden className="h-9 w-3/5 animate-pulse rounded-full bg-surface-muted" />
            <span aria-hidden className="h-9 w-2/3 animate-pulse rounded-full bg-surface-muted" />
          </div>
        )}
      </div>
    </>
  );
}
