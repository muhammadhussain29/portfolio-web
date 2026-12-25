"use client";

import { LockKeyhole } from "lucide-react";
import { useState, useSyncExternalStore, type ComponentType, type FormEvent } from "react";
import { PASSWORD_SHA256 } from "@/lib/analytics/config";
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

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Keeps casual visitors out of the dashboard. This is not authentication: it runs
 * in the browser and can be bypassed there. The statistics themselves need the
 * GoatCounter API key, which is not part of this site.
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
    if (!window.crypto?.subtle) {
      setError("This page needs HTTPS (or localhost) to check the password.");
      return;
    }
    if ((await sha256(password)) !== PASSWORD_SHA256) {
      setError("That password isn't right.");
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
        onLock={() => {
          try {
            window.sessionStorage.removeItem(UNLOCKED_KEY);
          } catch {
            // Nothing was stored.
          }
          // A full reload also drops the API key held in memory.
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
