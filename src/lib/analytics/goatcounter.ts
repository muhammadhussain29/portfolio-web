import { VISITOR_EVENT } from "./config";

/** Browser client for the GoatCounter statistics API (https://www.goatcounter.com/help/api). */

/** The API allows four requests a second, and each call costs two: the browser's CORS preflight counts as well. */
const REQUEST_GAP_MS = 550;
const RETRY_GAP_MS = 1200;
const MAX_RETRIES = 2;
const TIMEOUT_MS = 15_000;
const MAX_PATHS = 100;

export type ApiErrorKind = "key" | "permission" | "busy" | "network" | "response";

export class AnalyticsError extends Error {
  constructor(readonly kind: ApiErrorKind) {
    super(kind);
    this.name = "AnalyticsError";
  }
}

export interface DateRange {
  /** Local calendar days, YYYY-MM-DD, both included. */
  from: string;
  to: string;
}

export interface DayCount {
  day: string;
  visits: number;
  visitors: number;
}

export interface NamedCount {
  name: string;
  count: number;
}

export interface Report {
  visits: number;
  visitors: number;
  days: DayCount[];
  /** Pages by visits, most visited first. */
  pages: { path: string; count: number }[];
  morePages: boolean;
  /** These four count visitors, not page visits. */
  referrers: NamedCount[];
  browsers: NamedCount[];
  systems: NamedCount[];
  devices: NamedCount[];
}

interface DailyStat {
  day: string;
  daily: number;
}
interface TotalResponse {
  total: number;
  total_events: number;
  stats: DailyStat[] | null;
}
interface HitsResponse {
  hits: { path: string; event: boolean; count: number; stats: DailyStat[] | null }[] | null;
  more: boolean;
}
interface StatsResponse {
  stats: { id?: string; name: string; count: number }[] | null;
}

/* ------------------------------------------------------------- Dates */

const pad = (value: number) => String(value).padStart(2, "0");
export const toDay = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function daysAgo(count: number): string {
  const date = new Date();
  date.setDate(date.getDate() - count);
  return toDay(date);
}

function rangeParams({ from, to }: DateRange): Record<string, string> {
  return {
    start: new Date(`${from}T00:00:00`).toISOString(),
    end: new Date(`${to}T23:59:59`).toISOString().replace(/\.\d+Z$/, "Z"),
  };
}

/* ----------------------------------------------------------- Requests */

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const stop = () => {
      window.clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);
    signal.addEventListener("abort", stop, { once: true });
  });

function createClient(origin: string, key: string, signal: AbortSignal) {
  return async function get<T extends object>(path: string, params: Record<string, string>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      await wait(attempt ? RETRY_GAP_MS : REQUEST_GAP_MS, signal);
      let response: Response;
      try {
        response = await fetch(`${origin}/api/v0/stats/${path}?${new URLSearchParams(params)}`, {
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
          credentials: "omit",
          cache: "no-store",
        });
      } catch {
        signal.throwIfAborted();
        // A rate-limited preflight reaches the page as a plain network error, so try again first.
        if (attempt < MAX_RETRIES) continue;
        throw new AnalyticsError("network");
      }
      if (response.status === 429 && attempt < MAX_RETRIES) continue;
      if (response.status === 429) throw new AnalyticsError("busy");
      if (response.status === 401) throw new AnalyticsError("key");
      if (response.status === 403) throw new AnalyticsError("permission");
      if (!response.ok) throw new AnalyticsError("response");
      const body: unknown = await response.json().catch(() => null);
      if (typeof body !== "object" || body === null) throw new AnalyticsError("response");
      return body as T;
    }
  };
}

const DEVICE_NAMES: Record<string, string> = {
  phone: "Phone",
  tablet: "Tablet",
  desktop: "Computer",
  desktophd: "Large screen",
  unknown: "Unknown",
};

const named = (response: StatsResponse, fallback: string): NamedCount[] =>
  (response.stats ?? []).filter((row) => row.count > 0).map((row) => ({ name: row.name || fallback, count: row.count }));

function mergeDays(total: TotalResponse, visitors: DailyStat[]): DayCount[] {
  const byDay = new Map(visitors.map((row) => [row.day, row.daily]));
  // The daily totals include events. The visitor event is the only one this site sends.
  return (total.stats ?? []).map(({ day, daily }) => {
    const count = byDay.get(day) ?? 0;
    return { day, visits: Math.max(0, daily - count), visitors: count };
  });
}

/** Loads one date range. Requests run one after another to stay under the rate limit. */
export async function loadReport(origin: string, key: string, range: DateRange, signal: AbortSignal): Promise<Report> {
  const get = createClient(origin, key, signal);
  const dates = rangeParams(range);
  const perVisitor = { ...dates, include_paths: VISITOR_EVENT, path_by_name: "true", limit: "8" };

  const total = await get<TotalResponse>("total", dates);
  const event = await get<HitsResponse>("hits", { ...perVisitor, limit: "1" });
  const hits = await get<HitsResponse>("hits", { ...dates, limit: String(MAX_PATHS) });
  const referrers = await get<StatsResponse>("toprefs", perVisitor);
  const browsers = await get<StatsResponse>("browsers", perVisitor);
  const systems = await get<StatsResponse>("systems", perVisitor);
  const sizes = await get<StatsResponse>("sizes", perVisitor);

  const visitorHit = event.hits?.find((hit) => hit.path === VISITOR_EVENT);
  return {
    visits: total.total - total.total_events,
    visitors: visitorHit?.count ?? 0,
    days: mergeDays(total, visitorHit?.stats ?? []),
    pages: (hits.hits ?? []).filter((hit) => !hit.event && hit.count > 0).map(({ path, count }) => ({ path, count })),
    morePages: hits.more,
    referrers: named(referrers, "Direct or unknown"),
    browsers: named(browsers, "Unknown"),
    systems: named(systems, "Unknown"),
    devices: (sizes.stats ?? []).filter((row) => row.count > 0).map((row) => ({ name: DEVICE_NAMES[row.id ?? ""] ?? "Unknown", count: row.count })),
  };
}

/** Daily counts for the last 30 days, for the figures that ignore the date filter. */
export async function loadRecentDays(origin: string, key: string, signal: AbortSignal): Promise<DayCount[]> {
  const get = createClient(origin, key, signal);
  const dates = rangeParams({ from: daysAgo(29), to: daysAgo(0) });
  const total = await get<TotalResponse>("total", dates);
  const event = await get<HitsResponse>("hits", { ...dates, include_paths: VISITOR_EVENT, path_by_name: "true", limit: "1" });
  return mergeDays(total, event.hits?.find((hit) => hit.path === VISITOR_EVENT)?.stats ?? []);
}
