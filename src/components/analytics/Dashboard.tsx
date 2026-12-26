"use client";

import { Info, LockKeyhole, RefreshCw, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GOATCOUNTER_ORIGIN, IGNORE_KEY } from "@/lib/analytics/config";
import { ANALYTICS_API, daysAgo, toTimes, type DateRange, type ErrorBody, type ErrorKind, type Problem, type Report } from "@/lib/analytics/report";
import { cn } from "@/utils/cn";
import { TrafficChart } from "./TrafficChart";

export interface DashboardProps {
  /** Page names by path, to show "ChronoTrack" instead of "/projects/chronotrack". */
  titles: { projects: Record<string, string>; posts: Record<string, string> };
  onLock?: () => void;
}

const PRESETS = [
  { id: "today", label: "Today", days: 0 },
  { id: "7d", label: "7 days", days: 6 },
  { id: "30d", label: "30 days", days: 29 },
  { id: "90d", label: "90 days", days: 89 },
  { id: "12m", label: "12 months", days: 364 },
] as const;

const ERRORS: Partial<Record<ErrorKind, string>> = {
  "no-token": "GOATCOUNTER_API_TOKEN isn't set on the server. Add a token with the “Read statistics” permission and restart it.",
  key: "GoatCounter didn't accept the API token. Check GOATCOUNTER_API_TOKEN on the server and restart it.",
  permission: "The API token can't read statistics. Create one with the “Read statistics” permission.",
  busy: "GoatCounter is limiting requests at the moment. Wait a few seconds and refresh.",
  network: "The server couldn't reach GoatCounter. Try again in a moment.",
  request: "That date range isn't valid. Choose at most two years.",
};
const SITE_ERROR = "This site's server didn't answer as expected. Try again in a moment.";

const describe = ({ endpoint, status, message }: Problem) =>
  `${endpoint} ${status ? `answered ${status}` : "gave no answer"}${message ? `: ${message}` : ""}`;

class LoadError extends Error {
  constructor(readonly body: ErrorBody | null) {
    super("The statistics didn't load");
  }
}

async function fetchReport(range: DateRange, signal: AbortSignal): Promise<Report> {
  const query = new URLSearchParams(toTimes(range));
  // A range that already covers the last 30 days doesn't need another request for them.
  if (range.from > daysAgo(29) || range.to < daysAgo(0)) {
    const recent = toTimes({ from: daysAgo(29), to: daysAgo(0) });
    query.set("recentStart", recent.start);
    query.set("recentEnd", recent.end);
  }
  const response = await fetch(`${ANALYTICS_API}?${query}`, { signal, cache: "no-store" });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok || !body) throw new LoadError(body as ErrorBody | null);
  return body as Report;
}

const UNAVAILABLE = [
  { title: "IP addresses", body: "GoatCounter doesn't store them, so there are none to show." },
  { title: "Recent activity", body: "The API returns totals only. There is no list of individual visits." },
  { title: "Repeat views", body: "Reloading a page within 8 hours counts as the same page visit." },
];

const number = new Intl.NumberFormat("en-GB");
const card = "rounded-3xl border border-border bg-surface p-5 card-shadow sm:p-6";
const input = "h-10 rounded-xl border border-border bg-surface-muted/60 px-3 text-sm text-foreground";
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

function BarList({ rows, empty }: { rows: { name: string; count: number; title?: string }[] | null | undefined; empty: string }) {
  if (!rows) return <p className="text-sm leading-relaxed text-muted">Unavailable</p>;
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
  const lock = (
    <button type="button" onClick={onLock} className={quietButton}>
      <LockKeyhole aria-hidden className="size-4" />
      Lock
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      {GOATCOUNTER_ORIGIN ? (
        <Statistics titles={titles} lock={lock} onSignedOut={onLock} />
      ) : (
        <>
          <Header>{lock}</Header>
          <NotConnected />
        </>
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

function Statistics({ titles, lock, onSignedOut }: { titles: DashboardProps["titles"]; lock: ReactNode; onSignedOut?: () => void }) {
  const [range, setRange] = useState<DateRange>(() => ({ from: daysAgo(29), to: daysAgo(0) }));
  const [preset, setPreset] = useState<string>("30d");
  const [custom, setCustom] = useState(range);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState<{ report: Report; at: Date } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ErrorBody | null>(null);
  const signedOut = useRef(onSignedOut);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const report = await fetchReport(range, controller.signal);
        setData({ report, at: new Date() });
      } catch (cause) {
        if (controller.signal.aborted) return;
        const body = cause instanceof LoadError ? cause.body : null;
        // The session ended: back to the password.
        if (body?.error === "signin") return signedOut.current?.();
        setError(body ?? { error: "response" });
      }
      if (!controller.signal.aborted) setLoading(false);
    })();
    return () => controller.abort();
  }, [range, reload]);

  const report = data?.report;
  const today = daysAgo(0);
  const since = (from: string, field: "visits" | "visitors") =>
    report?.recent?.filter((day) => day.day >= from && day.day <= today).reduce((sum, day) => sum + day[field], 0) ?? null;
  const visitorsSince = (from: string) => {
    const count = since(from, "visitors");
    return count === null ? undefined : `${number.format(count)} visitors`;
  };

  const pick = (known: Record<string, string>) =>
    report?.pages?.filter((page) => known[page.path]).slice(0, 8).map((page) => ({ name: known[page.path], count: page.count, title: page.path }));

  return (
    <>
      <Header>
        <button type="button" onClick={() => setReload((count) => count + 1)} disabled={loading} className={quietButton}>
          <RefreshCw aria-hidden className={cn("size-4", loading && "motion-safe:animate-spin")} />
          Refresh
        </button>
        {lock}
      </Header>

      <p role="status" className="mt-4 min-h-5 text-xs text-muted">
        {loading ? "Loading statistics. This takes a few seconds." : data ? `Updated ${data.at.toLocaleTimeString("en-GB")}` : ""}
      </p>

      {error ? (
        <div role="alert" className="mt-4 flex gap-3 rounded-2xl border border-border bg-surface p-5 text-sm text-muted-foreground">
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400" />
          <div className="min-w-0">
            <p>
              {ERRORS[error.error] ?? SITE_ERROR} {data ? "The figures below are from the last successful update." : null}
            </p>
            {error.problem ? <p className="mt-1 font-mono text-xs break-words text-muted">{describe(error.problem)}</p> : null}
          </div>
        </div>
      ) : null}

      {!error && report?.problems.length ? (
        <div role="alert" className="mt-4 flex gap-3 rounded-2xl border border-border bg-surface p-5 text-sm text-muted-foreground">
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400" />
          <div className="min-w-0">
            <p>GoatCounter refused part of the request, so some figures are unavailable.</p>
            <ul className="mt-1 font-mono text-xs break-words text-muted">
              {report.problems.map((problem, index) => (
                <li key={index}>{describe(problem)}</li>
              ))}
            </ul>
          </div>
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
            <Tile label="Page visits today" value={since(today, "visits")} hint={visitorsSince(today)} />
            <Tile label="Page visits, last 7 days" value={since(daysAgo(6), "visits")} hint={visitorsSince(daysAgo(6))} />
            <Tile label="Page visits, last 30 days" value={since(daysAgo(29), "visits")} hint={visitorsSince(daysAgo(29))} />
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
              <Tile label="Page visits" value={data.report.visits} hint="Page views, each page once per visitor per 8 hours" />
            </dl>

            <section aria-labelledby="traffic-title" className={cn(card, "mt-4")}>
              <h2 id="traffic-title" className="mb-3 font-semibold tracking-tight text-foreground">Traffic</h2>
              {!data.report.days ? (
                <p className="py-10 text-center text-sm text-muted">Unavailable</p>
              ) : data.report.visits ? (
                <TrafficChart days={data.report.days} />
              ) : (
                <p className="py-10 text-center text-sm text-muted">No visits were recorded in this period.</p>
              )}
            </section>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <Panel title="Popular pages" note={data.report.morePages ? "From the 100 most visited paths" : "By page visits"}>
                <BarList rows={data.report.pages?.slice(0, 8).map((page) => ({ name: page.path, count: page.count, title: page.path }))} empty="No pages in this period." />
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
