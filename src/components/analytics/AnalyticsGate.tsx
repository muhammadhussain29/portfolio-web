"use client";

import { LockKeyhole } from "lucide-react";
import { useState, useSyncExternalStore, type ComponentType, type FormEvent } from "react";
import { ANALYTICS_API, type ErrorBody, type ErrorKind } from "@/lib/analytics/report";
import type { DashboardProps } from "./Dashboard";

const UNLOCKED_KEY = "analytics:unlocked";
const noSubscribe = () => () => {};

function wasUnlocked(): boolean {
  try {
    return window.sessionStorage.getItem(UNLOCKED_KEY) === "1";
  } catch {
    return false;
  }
}

const ERRORS: Partial<Record<ErrorKind, string>> = {
  password: "That password isn't right.",
  attempts: "Too many wrong passwords. Try again in ten minutes.",
  "no-password": "No password is set on the server. Add ANALYTICS_PASSWORD to its settings and restart it.",
};

/** Returns an error message, or nothing when the server accepted the password. */
async function signIn(password: string): Promise<string | undefined> {
  try {
    const response = await fetch(ANALYTICS_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (response.ok) return undefined;
    const body = (await response.json().catch(() => null)) as ErrorBody | null;
    return (body && ERRORS[body.error]) || "Signing in didn't work. Try again.";
  } catch {
    return "The site couldn't be reached. Check your connection and try again.";
  }
}

/**
 * The sign-in form. The server checks the password and guards the statistics; the
 * remembered flag here only decides whether to ask for the password again.
 */
export function AnalyticsGate({ titles }: DashboardProps) {
  const remembered = useSyncExternalStore(noSubscribe, wasUnlocked, () => false);
  const [Dashboard, setDashboard] = useState<ComponentType<DashboardProps> | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const open = async () => {
    setBusy(true);
    try {
      const { Dashboard: Loaded } = await import("./Dashboard");
      setDashboard(() => Loaded);
      setPassword("");
      setError("");
    } catch {
      setError("The dashboard couldn't load. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (remembered) return void open();
    setBusy(true);
    const problem = await signIn(password);
    if (problem) {
      setError(problem);
      setBusy(false);
      return;
    }
    try {
      window.sessionStorage.setItem(UNLOCKED_KEY, "1");
    } catch {
      // Storage blocked: the password is asked for again after a reload.
    }
    await open();
  };

  if (Dashboard) {
    return (
      <Dashboard
        titles={titles}
        onLock={async () => {
          // Even if this fails, the cookie expires by itself.
          await fetch(ANALYTICS_API, { method: "DELETE" }).catch(() => undefined);
          try {
            window.sessionStorage.removeItem(UNLOCKED_KEY);
          } catch {
            // Nothing was stored.
          }
          window.location.reload();
        }}
      />
    );
  }

  return (
    <div className="relative isolate flex min-h-[calc(100dvh-4rem)] items-center justify-center overflow-hidden px-5 py-16">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid absolute inset-0" />
        <div className="glow absolute -top-24 left-1/2 h-[30rem] w-[min(50rem,100%)] -translate-x-1/2 opacity-60" />
      </div>
      <form onSubmit={onSubmit} className="motion-rise w-full max-w-sm rounded-3xl border border-border bg-surface p-7 card-shadow sm:p-8">
        <span className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-surface-muted text-accent">
          <LockKeyhole aria-hidden className="size-5" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">Private page</h1>
        {remembered ? (
          <p className="mt-2 text-sm leading-relaxed text-muted">Already unlocked in this tab.</p>
        ) : (
          <>
            <p className="mt-2 text-sm leading-relaxed text-muted">Enter the password to continue.</p>
            {/* Lets password managers file the entry under a name. */}
            <input type="text" name="username" autoComplete="username" value="analytics" readOnly hidden />
            <label htmlFor="gate-password" className="mt-6 block text-sm font-medium text-foreground">
              Password
            </label>
            <input
              id="gate-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby="gate-error"
              className="mt-2 h-12 w-full rounded-xl border border-border bg-surface-muted/60 px-4 text-base text-foreground aria-invalid:border-red-600 dark:aria-invalid:border-red-400"
            />
          </>
        )}
        <p id="gate-error" role="alert" className="mt-2 min-h-5 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
        <button
          type="submit"
          disabled={busy}
          className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-60"
        >
          {busy ? "Opening" : "Open"}
        </button>
      </form>
    </div>
  );
}
