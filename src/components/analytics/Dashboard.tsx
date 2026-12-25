"use client";

import { Info, KeyRound, LockKeyhole, RefreshCw, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { GOATCOUNTER_ORIGIN, IGNORE_KEY } from "@/lib/analytics/config";
import {
  AnalyticsError,
  daysAgo,
  loadRecentDays,
  loadReport,
  type ApiErrorKind,
  type DateRange,
  type DayCount,
  type Report,
} from "@/lib/analytics/goatcounter";
import { cn } from "@/utils/cn";
import { TrafficChart } from "./TrafficChart";

export interface DashboardProps {
  /** Page names by path, to show "ChronoTrack" instead of "/projects/chronotrack". */
  titles: { projects: Record<string, string>; posts: Record<string, string> };
  onLock?: () => void;
}

/** The API key stays in this tab: sessionStorage is cleared when the tab closes. */
const KEY_STORAGE = "analytics:key";

const PRESETS = [
  { id: "today", label: "Today", days: 0 },
  { id: "7d", label: "7 days", days: 6 },
  { id: "30d", label: "30 days", days: 29 },
  { id: "90d", label: "90 days", days: 89 },
  { id: "12m", label: "12 months", days: 364 },
] as const;

const ERRORS: Record<ApiErrorKind, string> = {
  key: "GoatCounter didn't accept that API key. Check it and connect again.",
  permission: "This API key can't read statistics. Create one with the “Read statistics” permission.",
  busy: "GoatCounter is limiting requests at the moment. Wait a few seconds and refresh.",
  network: "GoatCounter couldn't be reached. Check your connection, or whether a blocker is stopping the request.",
  response: "GoatCounter sent an answer this page doesn't understand. Try again later.",
};

const UNAVAILABLE = [
  { title: "IP addresses", body: "GoatCounter doesn't store them, so there are none to show." },
  { title: "Recent activity", body: "The API returns totals only. There is no list of individual visits." },
  { title: "Repeat views", body: "Reloading a page within 8 hours counts as the same page visit." },
];

const number = new Intl.NumberFormat("en-GB");
const card = "rounded-3xl border border-border bg-surface p-5 card-shadow sm:p-6";
const input = "h-10 rounded-xl border border-border bg-surface-muted/60 px-3 text-sm text-foreground";
const primaryButton =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-60";
const quietButton =
  "inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-muted disabled:opacity-60";

function readStorage(storage: "sessionStorage" | "localStorage", key: string): string {
  try {
    return window[storage].getItem(key) ?? "";
  } catch {
    return "";
  }
}

function writeStorage(storage: "sessionStorage" | "localStorage", key: string, value: string) {
  try {
    if (value) window[storage].setItem(key, value);
    else window[storage].removeItem(key);
  } catch {
    // Storage blocked: the value lasts until the page is closed.
  }
}

/* -------------------------------------------------------------- Pieces */

function Tile({ label, value, hint }: { label: string; value: number | null; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={cn("mt-1 font-semibold tracking-tight", value === null ? "text-base text-muted" : "text-3xl text-foreground")}>
        {value === null ? "Unavailable" : number.format(value)}
      </dd>
      {hint ? <dd className="mt-1 text-xs text-muted">{hint}</dd> : null}
    </div>
  );
}

function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className={cn(card, "min-w-0")}>
      <h3 className="font-semibold tracking-tight text-foreground">{title}</h3>
      {note ? <p className="mt-0.5 text-xs text-muted">{note}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function BarList({ rows, empty }: { rows: { name: string; count: number; title?: string }[]; empty: string }) {
  if (!rows.length) return <p className="text-sm leading-relaxed text-muted">{empty}</p>;
  const max = Math.max(...rows.map((row) => row.count));
  return (
    <ol className="grid grid-cols-1 gap-3">
      {rows.map((row) => (
        <li key={row.title ?? row.name} title={row.title}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-muted-foreground">{row.name}</span>
            <span className="font-medium text-foreground tabular-nums">{number.format(row.count)}</span>
          </div>
          <div aria-hidden className="mt-1.5 h-1.5 rounded-full bg-surface-muted">
            <div className="h-full rounded-full bg-accent" style={{ width: `${(row.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

function Unavailable() {
  return (
    <section aria-labelledby="unavailable-title" className="mt-10 border-t border-border pt-8">
      <h2 id="unavailable-title" className="font-semibold tracking-tight text-foreground">Not available</h2>
      <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-3">
        {UNAVAILABLE.map((item) => (
          <div key={item.title}>
            <dt className="text-sm font-medium text-foreground">{item.title}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted">{item.body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function OwnVisits() {
  const [ignored, setIgnored] = useState(() => readStorage("localStorage", IGNORE_KEY) === "1");
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground">
      <input
        type="checkbox"
        checked={ignored}
        onChange={(event) => {
          setIgnored(event.target.checked);
          writeStorage("localStorage", IGNORE_KEY, event.target.checked ? "1" : "");
        }}
        className="size-4 accent-[var(--accent)]"
      />
      Don&apos;t count my visits from this browser
    </label>
  );
}

function Header({ children }: { children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Visitor analytics</h1>
        <p className="mt-2 text-sm text-muted">{GOATCOUNTER_ORIGIN ? `Source: ${new URL(GOATCOUNTER_ORIGIN).host}` : "No data source connected"}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/* ----------------------------------------------------------- Dashboard */

export function Dashboard({ titles, onLock }: DashboardProps) {
  const [key, setKey] = useState(() => readStorage("sessionStorage", KEY_STORAGE));
  const [connectError, setConnectError] = useState<ApiErrorKind | null>(null);

  const lock = (
    <button type="button" onClick={onLock} className={quietButton}>
      <LockKeyhole aria-hidden className="size-4" />
      Lock
    </button>
  );

  const forget = useCallback((reason: ApiErrorKind | null) => {
    writeStorage("sessionStorage", KEY_STORAGE, "");
    setConnectError(reason);
    setKey("");
  }, []);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      {!GOATCOUNTER_ORIGIN ? (
        <>
          <Header>{lock}</Header>
          <NotConnected />
        </>
      ) : !key ? (
        <>
          <Header>{lock}</Header>
          <KeyForm
            error={connectError}
            onConnect={(value) => {
              writeStorage("sessionStorage", KEY_STORAGE, value);
              setConnectError(null);
              setKey(value);
            }}
          />
          <div className="mt-6">
            <OwnVisits />
          </div>
          <Unavailable />
        </>
      ) : (
        <Statistics origin={GOATCOUNTER_ORIGIN} apiKey={key} titles={titles} lock={lock} onForget={forget} />
      )}
    </div>
  );
}

function NotConnected() {
  return (
    <>
      <div className="mt-8 flex gap-3 rounded-2xl border border-border bg-surface-muted/60 p-5 text-sm leading-relaxed text-muted-foreground">
        <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
        <div>
          <p className="font-semibold text-foreground">Visits aren&apos;t being counted yet</p>
          <p className="mt-1">
            Create a GoatCounter site, set <code className="font-mono text-[0.85em]">NEXT_PUBLIC_GOATCOUNTER_URL</code> and build the site again.
            Counting starts then; earlier visits can&apos;t be recovered.
          </p>
        </div>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {["Unique visitors", "Page visits", "Popular pages", "Popular projects and articles", "Referrers", "Browsers and devices"].map((label) => (
          <Tile key={label} label={label} value={null} />
        ))}
      </dl>
      <Unavailable />
    </>
  );
}

function KeyForm({ error, onConnect }: { error: ApiErrorKind | null; onConnect: (key: string) => void }) {
  const [value, setValue] = useState("");
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (value.trim()) onConnect(value.trim());
  };
  return (
    <form onSubmit={onSubmit} className={cn(card, "mt-8 max-w-xl")}>
      <h2 className="flex items-center gap-2 font-semibold tracking-tight text-foreground">
        <KeyRound aria-hidden className="size-4 text-accent" />
        Connect to GoatCounter
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Paste an API key that has only the “Read statistics” permission. It is sent to GoatCounter alone and kept until you close this tab.
      </p>
      <label htmlFor="api-key" className="mt-5 block text-sm font-medium text-foreground">
        API key
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          id="api-key"
          type="password"
          autoComplete="off"
          spellCheck={false}
          required
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-describedby={error ? "api-key-error" : undefined}
          className={cn(input, "min-w-0 flex-1 basis-56")}
        />
        <button type="submit" className={primaryButton}>
          Connect
        </button>
      </div>
      {error ? (
        <p id="api-key-error" role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
          {ERRORS[error]}
        </p>
      ) : null}
    </form>
  );
}

function Statistics({
  origin,
  apiKey,
  titles,
  lock,
  onForget,
}: {
  origin: string;
  apiKey: string;
  titles: DashboardProps["titles"];
  lock: ReactNode;
  onForget: (reason: ApiErrorKind | null) => void;
}) {
  const [range, setRange] = useState<DateRange>(() => ({ from: daysAgo(29), to: daysAgo(0) }));
  const [preset, setPreset] = useState<string>("30d");
  const [custom, setCustom] = useState(range);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState<{ report: Report; recent: DayCount[]; at: Date } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiErrorKind | null>(null);
  const forget = useRef(onForget);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const report = await loadReport(origin, apiKey, range, controller.signal);
        // A range that already covers the last 30 days doesn't need a second request for them.
        const covered = range.from <= daysAgo(29) && range.to >= daysAgo(0);
        const recent = covered ? report.days : await loadRecentDays(origin, apiKey, controller.signal);
        setData({ report, recent, at: new Date() });
      } catch (cause) {
        if (controller.signal.aborted) return;
        const kind = cause instanceof AnalyticsError ? cause.kind : "response";
        if (kind === "key" || kind === "permission") return forget.current(kind);
        setError(kind);
      }
      if (!controller.signal.aborted) setLoading(false);
    })();
    return () => controller.abort();
  }, [origin, apiKey, range, reload]);

  const report = data?.report;
  const today = daysAgo(0);
  const since = (from: string, field: "visits" | "visitors") =>
    data ? data.recent.filter((day) => day.day >= from && day.day <= today).reduce((sum, day) => sum + day[field], 0) : 0;

  const pick = (known: Record<string, string>) =>
    (report?.pages ?? []).filter((page) => known[page.path]).slice(0, 8).map((page) => ({ name: known[page.path], count: page.count, title: page.path }));

  return (
    <>
      <Header>
        <button type="button" onClick={() => setReload((count) => count + 1)} disabled={loading} className={quietButton}>
          <RefreshCw aria-hidden className={cn("size-4", loading && "motion-safe:animate-spin")} />
          Refresh
        </button>
        <button type="button" onClick={() => onForget(null)} className={quietButton}>
          <KeyRound aria-hidden className="size-4" />
          Forget key
        </button>
        {lock}
      </Header>

      <p role="status" className="mt-4 min-h-5 text-xs text-muted">
        {loading ? "Loading statistics. This takes a few seconds." : data ? `Updated ${data.at.toLocaleTimeString("en-GB")}` : ""}
      </p>

      {error ? (
        <div role="alert" className="mt-4 flex gap-3 rounded-2xl border border-border bg-surface p-5 text-sm text-muted-foreground">
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400" />
          <p>
            {ERRORS[error]} {data ? "The figures below are from the last successful update." : null}
          </p>
        </div>
      ) : null}

      {!data ? (
        loading ? (
          <div aria-hidden className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <span key={item} className="h-28 rounded-2xl bg-surface-muted motion-safe:animate-pulse" />
            ))}
          </div>
        ) : null
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Tile label="Page visits today" value={since(today, "visits")} hint={`${number.format(since(today, "visitors"))} visitors`} />
            <Tile label="Page visits, last 7 days" value={since(daysAgo(6), "visits")} hint={`${number.format(since(daysAgo(6), "visitors"))} visitors`} />
            <Tile label="Page visits, last 30 days" value={since(daysAgo(29), "visits")} hint={`${number.format(since(daysAgo(29), "visitors"))} visitors`} />
          </dl>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            <div role="group" aria-label="Date range" className="flex flex-wrap gap-1.5">
              {PRESETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={preset === item.id}
                  onClick={() => {
                    const next = { from: daysAgo(item.days), to: daysAgo(0) };
                    setPreset(item.id);
                    setCustom(next);
                    setRange(next);
                  }}
                  className="h-10 rounded-full border border-border bg-surface px-4 text-sm font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setPreset("custom");
                setRange(custom);
              }}
              className="flex flex-wrap items-center gap-2 text-sm text-muted"
            >
              <label htmlFor="range-from">From</label>
              <input id="range-from" type="date" required max={custom.to} value={custom.from} onChange={(event) => setCustom({ ...custom, from: event.target.value })} className={input} />
              <label htmlFor="range-to">to</label>
              <input id="range-to" type="date" required min={custom.from} max={today} value={custom.to} onChange={(event) => setCustom({ ...custom, to: event.target.value })} className={input} />
              <button type="submit" className={quietButton}>
                Apply
              </button>
            </form>
          </div>

          <div aria-busy={loading} className={cn("mt-5 transition-opacity", loading && "opacity-50")}>
            <dl className="grid grid-cols-2 gap-3">
              <Tile label="Unique visitors" value={data.report.visitors} hint="Counted once per 8 hours" />
              <Tile label="Page visits" value={data.report.visits} hint="Each page once per visitor, per 8 hours" />
            </dl>

            <section aria-labelledby="traffic-title" className={cn(card, "mt-4")}>
              <h2 id="traffic-title" className="mb-3 font-semibold tracking-tight text-foreground">Traffic</h2>
              {data.report.visits > 0 ? (
                <TrafficChart days={data.report.days} />
              ) : (
                <p className="py-10 text-center text-sm text-muted">No visits were recorded in this period.</p>
              )}
            </section>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <Panel title="Popular pages" note={data.report.morePages ? "From the 100 most visited paths" : "By page visits"}>
                <BarList rows={data.report.pages.slice(0, 8).map((page) => ({ name: page.path, count: page.count, title: page.path }))} empty="No pages in this period." />
              </Panel>
              <Panel title="Popular projects" note="By page visits">
                <BarList rows={pick(titles.projects)} empty="No case studies were opened in this period." />
              </Panel>
              <Panel title="Popular articles" note="By page visits">
                <BarList rows={pick(titles.posts)} empty="No articles were opened in this period." />
              </Panel>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Panel title="Referrers" note="By visitors">
                <BarList rows={data.report.referrers} empty="No visitors in this period." />
              </Panel>
              <Panel title="Browsers" note="By visitors">
                <BarList rows={data.report.browsers} empty="No visitors in this period." />
              </Panel>
              <Panel title="Systems" note="By visitors">
                <BarList rows={data.report.systems} empty="No visitors in this period." />
              </Panel>
              <Panel title="Devices" note="By visitors, from screen width">
                <BarList rows={data.report.devices} empty="No visitors in this period." />
              </Panel>
            </div>
          </div>
        </>
      )}

      <div className="mt-8">
        <OwnVisits />
      </div>
      <Unavailable />
    </>
  );
}
