"use client";

import { useCallback, useEffect, useReducer, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import Link from "next/link";
import { Check, Pause, Play, RotateCcw, Timer, X } from "lucide-react";
import { PERMISSION_INFO, PERSONAS } from "@/data/rbac";
import { PERMISSIONS, ROLE_IDS, ROLES, type Permission } from "@/lib/rbac/policy";
import {
  INITIAL_STATE,
  ROUND_MS,
  TOKEN_PHASE_MS,
  VERDICT_LABEL,
  WRONG_PENALTY_MS,
  accuracy,
  explain,
  gameReducer,
  multiplierFor,
  nextCard,
  type RequestCard,
  type Verdict,
} from "@/lib/gatekeeper/engine";
import { cn } from "@/utils/cn";

const ENDPOINTS = Object.fromEntries(PERMISSIONS.map((p) => [p, PERMISSION_INFO[p].endpoint])) as Record<
  Permission,
  string
>;

const ANSWERS: { verdict: Verdict; key: string; title: string; hint: string }[] = [
  { verdict: 200, key: "1", title: "200 OK", hint: "Let it through" },
  { verdict: 401, key: "2", title: "401", hint: "Not signed in" },
  { verdict: 403, key: "3", title: "403", hint: "Signed in, not allowed" },
];

/* --------------------------------------------------------- Best score */

const BEST_KEY = "gatekeeper:best";
const BEST_EVENT = "gatekeeper-best";

function readBest(): number {
  try {
    const value = Number(window.localStorage.getItem(BEST_KEY));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

function subscribeBest(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(BEST_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(BEST_EVENT, callback);
  };
}

function useBestScore(): number {
  return useSyncExternalStore(subscribeBest, readBest, () => 0);
}

function saveBest(score: number) {
  try {
    if (score > readBest()) {
      window.localStorage.setItem(BEST_KEY, String(score));
      window.dispatchEvent(new Event(BEST_EVENT));
    }
  } catch {
    // Storage unavailable (private mode, blocked): the best score just isn't kept.
  }
}

/* ---------------------------------------------------------- Component */

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

function describeCard(card: RequestCard): string {
  const caller =
    card.token === "missing"
      ? "no token"
      : `${ROLES[card.role].label} token${card.token === "expired" ? ", expired" : ""}`;
  return `${card.endpoint}, ${caller}, requires ${card.permission}.`;
}

export function Gatekeeper() {
  const [state, dispatch] = useReducer(gameReducer, INITIAL_STATE);
  const [remaining, setRemaining] = useState(ROUND_MS);
  const [paused, setPaused] = useState(false);
  const [bestBefore, setBestBefore] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const best = useBestScore();

  // Clock, kept outside React state: only read in handlers and the ticker.
  const clock = useRef({ start: 0, pausedTotal: 0, pausedAt: null as number | null });
  const nextId = useRef(1);
  const penalty = useRef(0);
  const warned = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    penalty.current = state.penaltyMs;
  }, [state.penaltyMs]);

  const activeElapsed = useCallback((now: number) => {
    const c = clock.current;
    return now - c.start - c.pausedTotal - (c.pausedAt === null ? 0 : now - c.pausedAt);
  }, []);

  const start = useCallback(() => {
    const now = performance.now();
    clock.current = { start: now, pausedTotal: 0, pausedAt: null };
    nextId.current = 1;
    penalty.current = 0;
    warned.current = false;
    const card = nextCard({ id: nextId.current, elapsedMs: 0, endpoints: ENDPOINTS, rand: Math.random });
    setBestBefore(readBest());
    setRemaining(ROUND_MS);
    setPaused(false);
    setAnnouncement(`Round started. 45 seconds. First request: ${describeCard(card)}`);
    dispatch({ type: "start", card, now });
    const panel = panelRef.current;
    if (panel) {
      panel.focus({ preventScroll: true });
      // On small screens the policy sits above the game: bring the answers into view.
      const rect = panel.getBoundingClientRect();
      if (rect.bottom > window.innerHeight || rect.top < 0) {
        const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
        panel.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" });
      }
    }
  }, []);

  const answer = useCallback(
    (verdict: Verdict) => {
      if (state.status !== "playing" || paused || !state.card) return;
      const now = performance.now();
      const elapsed = activeElapsed(now);
      if (ROUND_MS - elapsed - penalty.current <= 0) return;
      const card = state.card;
      nextId.current += 1;
      const next = nextCard({
        id: nextId.current,
        elapsedMs: elapsed,
        previous: card,
        endpoints: ENDPOINTS,
        rand: Math.random,
      });
      const unlocked = elapsed >= TOKEN_PHASE_MS;
      const correct = verdict === card.verdict;
      setAnnouncement(
        `${correct ? "Correct" : `Wrong, it was ${VERDICT_LABEL[card.verdict]}. Minus 3 seconds`}. ${
          unlocked && !state.tokensUnlocked ? "New rule: tokens can now be expired or missing. " : ""
        }Next: ${describeCard(next)}`,
      );
      dispatch({ type: "answer", cardId: card.id, verdict, now, next, tokensUnlocked: unlocked });
    },
    [activeElapsed, paused, state.card, state.status, state.tokensUnlocked],
  );

  // Ticker: derives the time left from the clock, so it never drifts.
  useEffect(() => {
    if (state.status !== "playing") return;
    const id = window.setInterval(() => {
      if (clock.current.pausedAt !== null) return;
      const left = Math.max(0, ROUND_MS - activeElapsed(performance.now()) - penalty.current);
      setRemaining(left);
      if (left <= 10_000 && !warned.current) {
        warned.current = true;
        setAnnouncement("10 seconds left.");
      }
      if (left <= 0) dispatch({ type: "end" });
    }, 100);
    return () => window.clearInterval(id);
  }, [activeElapsed, state.status]);

  // Pause while the tab is hidden; resume where it left off.
  useEffect(() => {
    if (state.status !== "playing") return;
    const onVisibility = () => {
      const now = performance.now();
      const c = clock.current;
      if (document.hidden && c.pausedAt === null) {
        c.pausedAt = now;
        setPaused(true);
      } else if (!document.hidden && c.pausedAt !== null) {
        c.pausedTotal += now - c.pausedAt;
        c.pausedAt = null;
        setPaused(false);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [state.status]);

  // Keyboard: 1 / 2 / 3 while playing. Never steals keys from text fields.
  useEffect(() => {
    if (state.status !== "playing") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || isEditable(event.target)) return;
      const choice = ANSWERS.find((item) => item.key === event.key);
      if (!choice) return;
      event.preventDefault();
      answer(choice.verdict);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, state.status]);

  // Round over: keep the best score and move focus to the result.
  useEffect(() => {
    if (state.status !== "over") return;
    saveBest(state.score);
    // Only take focus if the player is still in the game, not typing elsewhere.
    const active = document.activeElement;
    if (!active || active === document.body || panelRef.current?.contains(active)) {
      resultsRef.current?.focus({ preventScroll: false });
    }
  }, [state.status, state.score]);

  const seconds = Math.ceil(remaining / 1000);
  const low = state.status === "playing" && remaining <= 10_000;
  const feedback = state.feedback;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div
        ref={panelRef}
        tabIndex={-1}
        aria-labelledby="gatekeeper-panel-title"
        className="relative flex min-h-[25rem] flex-col overflow-hidden rounded-3xl border border-border bg-surface card-shadow outline-none"
      >
        <h3 id="gatekeeper-panel-title" className="sr-only">
          Gatekeeper game
        </h3>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </p>

        {/* HUD */}
        <div className="flex items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xs text-muted">Score</span>
            <span className="font-mono text-lg font-semibold tabular-nums text-foreground">{state.score}</span>
          </div>
          <span
            key={multiplierFor(state.streak)}
            className={cn(
              "rounded-full border px-2 py-0.5 font-mono text-[0.7rem]",
              multiplierFor(state.streak) > 1
                ? "lab-pop border-accent/30 bg-accent-soft text-accent"
                : "border-border text-muted",
            )}
            title="Every 5 correct answers in a row raise the multiplier, up to x4"
          >
            x{multiplierFor(state.streak)}
            <span className="sr-only"> score multiplier</span>
          </span>
          <span className="hidden text-xs text-muted sm:inline">
            Streak <span className="font-mono text-foreground tabular-nums">{state.streak}</span>
          </span>
          <div
            className={cn(
              "ml-auto flex items-center gap-1.5 font-mono text-sm tabular-nums",
              low ? "text-rose-700 dark:text-rose-400" : "text-foreground",
            )}
          >
            <Timer aria-hidden className="size-4" />
            <span>
              0:{String(state.status === "idle" ? 45 : seconds).padStart(2, "0")}
              <span className="sr-only"> seconds left</span>
            </span>
          </div>
          {state.status === "playing" ? (
            <button
              type="button"
              onClick={start}
              aria-label="Restart round"
              title="Restart round"
              className="-mr-1.5 inline-flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw aria-hidden className="size-4" />
            </button>
          ) : null}
        </div>
        <div className="h-1 bg-surface-muted" aria-hidden>
          <div
            className={cn(
              "h-full origin-left transition-[transform,background-color] duration-100 ease-linear",
              low ? "bg-rose-500" : "bg-accent",
            )}
            style={{ transform: `scaleX(${state.status === "idle" ? 1 : remaining / ROUND_MS})` }}
          />
        </div>

        {state.status === "idle" ? <IdleScreen best={best} onStart={start} /> : null}

        {state.status === "playing" && state.card ? (
          <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
            <RequestView card={state.card} />

            <div className="grid grid-cols-3 gap-2 sm:gap-3" role="group" aria-label="Respond with">
              {ANSWERS.map((item) => (
                <button
                  key={item.verdict}
                  type="button"
                  onClick={() => answer(item.verdict)}
                  disabled={paused}
                  aria-keyshortcuts={item.key}
                  className={cn(
                    "group relative flex min-h-16 touch-manipulation flex-col items-start justify-start gap-0.5 rounded-2xl border border-border bg-surface-muted/50 px-3 py-2.5 text-left transition-[border-color,background-color,transform] duration-150",
                    "hover:border-border-strong hover:bg-surface-muted active:scale-[0.98] disabled:opacity-50",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <span className="font-mono text-base font-semibold text-foreground sm:text-lg">{item.title}</span>
                  <span className="text-[0.7rem] leading-tight text-muted sm:text-xs">{item.hint}</span>
                  <kbd
                    aria-hidden
                    className="absolute top-2 right-2 hidden rounded border border-border bg-surface px-1.5 font-mono text-[0.65rem] text-muted sm:block"
                  >
                    {item.key}
                  </kbd>
                </button>
              ))}
            </div>

            <div className="min-h-12" aria-hidden>
              {feedback ? (
                <p
                  key={feedback.cardId}
                  className={cn(
                    "flex items-start gap-2 text-sm",
                    feedback.correct ? "lab-rise text-accent-2" : "lab-shake text-rose-700 dark:text-rose-400",
                  )}
                >
                  {feedback.correct ? (
                    <Check className="mt-0.5 size-4 shrink-0" />
                  ) : (
                    <X className="mt-0.5 size-4 shrink-0" />
                  )}
                  <span>
                    {feedback.correct
                      ? `${VERDICT_LABEL[feedback.expected]}. +${feedback.points}`
                      : `It was ${VERDICT_LABEL[feedback.expected]}. −${WRONG_PENALTY_MS / 1000} s`}
                    {!feedback.correct ? (
                      <span className="block text-xs text-muted">
                        {explain(state.mistakes[state.mistakes.length - 1].card)}
                      </span>
                    ) : null}
                  </span>
                </p>
              ) : (
                <p className="text-xs text-muted">Press 1, 2 or 3, or tap a response.</p>
              )}
            </div>

            {paused ? (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-surface/90 backdrop-blur-sm">
                <Pause aria-hidden className="size-6 text-muted" />
                <p className="font-medium text-foreground">Paused while the tab was hidden</p>
                <p className="text-sm text-muted">The clock resumes when you come back.</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {state.status === "over" ? (
          <ResultsScreen
            state={state}
            best={Math.max(best, state.score)}
            isNewBest={state.score > bestBefore && state.score > 0}
            headingRef={resultsRef}
            onRestart={start}
          />
        ) : null}
      </div>

      <CheatSheet tokensActive={state.tokensUnlocked} />
    </div>
  );
}

/* ---------------------------------------------------------- Subviews */

function IdleScreen({ best, onStart }: { best: number; onStart: () => void }) {
  return (
    <div className="flex flex-1 flex-col justify-center gap-5 p-5 sm:p-8">
      <div>
        <p className="text-lg font-semibold text-foreground">You are the API middleware.</p>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          Requests arrive one at a time. Answer each one the way a server should: check the token first, then the
          role&apos;s permissions. 45 seconds, and a wrong answer costs 3 of them.
        </p>
      </div>
      <ul className="grid gap-2 text-sm">
        {ANSWERS.map((item) => (
          <li key={item.verdict} className="flex items-baseline gap-3">
            <span className="w-16 shrink-0 font-mono font-semibold text-foreground">{item.verdict}</span>
            <span className="text-muted">{item.hint}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={onStart}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <Play aria-hidden className="size-4" />
          Start round
        </button>
        {best > 0 ? (
          <span className="text-sm text-muted">
            Your best: <span className="font-mono text-foreground tabular-nums">{best}</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}

function RequestView({ card }: { card: RequestCard }) {
  const [method, ...pathParts] = card.endpoint.split(" ");
  const persona = PERSONAS[card.role];
  return (
      <div
        key={card.id}
        className="lab-card-in overflow-hidden rounded-2xl border border-border bg-code font-mono text-[0.8rem] leading-relaxed text-zinc-300 sm:text-sm"
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
          <span className="min-w-0 truncate">
            <span className="font-semibold text-teal-300">{method}</span>{" "}
            <span className="text-zinc-100">{pathParts.join(" ")}</span>
          </span>
          <span className="shrink-0 text-[0.7rem] text-zinc-400">#{card.id}</span>
        </div>
        <dl className="grid gap-1 px-4 py-3">
          <div className="flex flex-wrap gap-x-2">
            <dt className="text-zinc-400">Authorization:</dt>
            <dd>
              {card.token === "missing" ? (
                <span className="text-amber-300">(no header)</span>
              ) : (
                <>
                  Bearer eyJhbGciOi…{" "}
                  {card.token === "expired" ? <span className="text-amber-300">expired 4 min ago</span> : null}
                </>
              )}
            </dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="text-zinc-400">token.role:</dt>
            <dd>
              {card.token === "missing" ? (
                <span className="text-zinc-400">n/a</span>
              ) : (
                <>
                  <span className="text-indigo-300">&quot;{card.role}&quot;</span>{" "}
                  <span className="text-zinc-400">({persona.name})</span>
                </>
              )}
            </dd>
          </div>
          <div className="flex flex-wrap gap-x-2">
            <dt className="text-zinc-400">requires:</dt>
            <dd className="text-zinc-100">{card.permission}</dd>
          </div>
        </dl>
      </div>
  );
}

function ResultsScreen({
  state,
  best,
  isNewBest,
  headingRef,
  onRestart,
}: {
  state: typeof INITIAL_STATE;
  best: number;
  isNewBest: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onRestart: () => void;
}) {
  const stats = [
    { label: "Accuracy", value: `${accuracy(state)}%` },
    { label: "Answered", value: String(state.answered) },
    { label: "Best streak", value: String(state.bestStreak) },
    { label: "Your best", value: String(best) },
  ];
  return (
    <div className="lab-rise flex flex-1 flex-col gap-5 p-5 sm:p-7">
      <div>
        <h3 ref={headingRef} tabIndex={-1} className="text-sm text-muted outline-none">
          Time. You scored
          <span className="mt-1 block font-mono text-5xl font-semibold tracking-tight text-foreground tabular-nums">
            {state.score}
          </span>
          {isNewBest ? <span className="sr-only">, a new best.</span> : null}
        </h3>
        {isNewBest ? (
          <p className="lab-pop mt-2 inline-flex rounded-full border border-accent/30 bg-accent-soft px-2.5 py-1 font-mono text-[0.7rem] text-accent">
            New best
          </p>
        ) : null}
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((item) => (
          <div key={item.label} className="rounded-xl border border-border bg-surface-muted/50 px-3 py-2.5">
            <dt className="text-xs text-muted">{item.label}</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-foreground tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>
      {state.mistakes.length ? (
        <div>
          <h4 className="text-sm font-semibold text-foreground">What tripped you up</h4>
          <ul className="mt-2 grid gap-2">
            {state.mistakes.slice(-3).map(({ card, answered }) => (
              <li key={card.id} className="rounded-xl border border-border px-3 py-2.5 text-sm">
                <span className="font-mono text-xs text-foreground">{card.endpoint}</span>
                <span className="mt-0.5 block text-xs text-muted">
                  You said {answered}. {explain(card)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : state.answered > 0 ? (
        <p className="text-sm text-muted">No mistakes. The server would be proud.</p>
      ) : null}
      <div>
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <RotateCcw aria-hidden className="size-4" />
          Play again
        </button>
      </div>
    </div>
  );
}

function CheatSheet({ tokensActive }: { tokensActive: boolean }) {
  return (
    <aside
      aria-labelledby="gatekeeper-policy-title"
      className="order-first rounded-3xl border border-border bg-surface p-4 sm:p-5 lg:order-none"
    >
      <h3 id="gatekeeper-policy-title" className="text-sm font-semibold text-foreground">
        The policy
      </h3>
      <p className="mt-1 text-xs text-muted">Each role has everything the one above it has.</p>
      <ol className="mt-3 grid gap-2 lg:gap-3">
        {ROLE_IDS.map((id) => {
          const parent = ROLES[id].inherits;
          return (
          <li key={id}>
            <p className="text-xs font-medium text-foreground">
              {ROLES[id].label}
              {parent ? (
                <span className="font-normal text-muted"> = {ROLES[parent].label} +</span>
              ) : null}
            </p>
            <ul className="mt-1 flex flex-wrap gap-1">
              {ROLES[id].grants.map((permission) => (
                <li
                  key={permission}
                  className="rounded-md border border-border bg-surface-muted/60 px-1.5 py-0.5 font-mono text-[0.68rem] text-muted-foreground"
                >
                  {permission}
                </li>
              ))}
            </ul>
          </li>
          );
        })}
      </ol>
      <p
        className={cn(
          "mt-3 rounded-xl border px-3 py-2 text-xs leading-relaxed transition-colors duration-300 lg:mt-4",
          tokensActive ? "border-accent/30 bg-accent-soft text-foreground" : "border-dashed border-border text-muted",
        )}
      >
        <span className="font-mono font-semibold">401 first:</span> a missing or expired token fails before any
        permission check.{" "}
        {tokensActive ? "Live now." : `Joins the round after ${TOKEN_PHASE_MS / 1000} seconds.`}
      </p>
      <p className="mt-3 hidden text-[0.7rem] leading-relaxed text-muted lg:block">
        Same policy as the{" "}
        <Link href="/rbac-playground" className="underline underline-offset-2 hover:text-foreground">
          RBAC Playground
        </Link>
        .
      </p>
    </aside>
  );
}

