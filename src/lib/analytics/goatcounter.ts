import "server-only";
import { GOATCOUNTER_ORIGIN, VISITOR_EVENT } from "./config";
import type { DayCount, ErrorKind, NamedCount, Problem, Report } from "./report";

/**
 * Server client for the GoatCounter statistics API (https://www.goatcounter.com/help/api).
 * The token is read from GOATCOUNTER_API_TOKEN and never leaves the server.
 */

/** The API allows four requests a second. */
const REQUEST_GAP_MS = 300;
const RETRY_GAP_MS = 1200;
const MAX_RETRIES = 2;
const TIMEOUT_MS = 15_000;
const MAX_PATHS = 100;

export interface Times {
  start: string;
  end: string;
}

export class AnalyticsError extends Error {
  constructor(
    readonly kind: ErrorKind,
    readonly problem?: Problem,
  ) {
    super(kind);
    this.name = "AnalyticsError";
  }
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

const readToken = () => process.env.GOATCOUNTER_API_TOKEN?.trim() ?? "";

/** Requests of every open dashboard share one queue, so together they stay under the limit. */
let nextSlot = 0;
async function takeSlot(gap: number) {
  const now = Date.now();
  const slot = Math.max(now, nextSlot);
  nextSlot = slot + gap;
  if (slot > now) await new Promise((resolve) => setTimeout(resolve, slot - now));
}

/** GoatCounter's own explanation, shortened, and never with the token in it. */
function explain(body: string, token: string): string {
  let message = "";
  try {
    const parsed = JSON.parse(body) as { error?: unknown; errors?: unknown };
    message = typeof parsed.error === "string" ? parsed.error : parsed.errors ? JSON.stringify(parsed.errors) : "";
  } catch {
    message = /^\s*</.test(body) ? "" : body;
  }
  return message.replaceAll(token, "[token]").replace(/\s+/g, " ").trim().slice(0, 200);
}

async function get<T extends object>(path: string, params: Record<string, string>, signal: AbortSignal): Promise<T> {
  const token = readToken();
  const endpoint = `/api/v0/stats/${path}`;
  for (let attempt = 0; ; attempt++) {
    await takeSlot(attempt ? RETRY_GAP_MS : REQUEST_GAP_MS);
    signal.throwIfAborted();
    let response: Response;
    let body: string;
    try {
      response = await fetch(`${GOATCOUNTER_ORIGIN}${endpoint}?${new URLSearchParams(params)}`, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
        cache: "no-store",
      });
      body = await response.text();
    } catch {
      signal.throwIfAborted();
      throw new AnalyticsError("network", { endpoint, status: 0, message: "" });
    }
    if (response.status === 429 && attempt < MAX_RETRIES) continue;

    let parsed: unknown = null;
    if (response.ok) {
      try {
        parsed = JSON.parse(body);
      } catch {
        // Reported below as an answer that isn't JSON.
      }
      if (typeof parsed === "object" && parsed !== null) return parsed as T;
    }
    const problem: Problem = { endpoint, status: response.status, message: response.ok ? "The answer is not JSON" : explain(body, token) };
    console.error(JSON.stringify({ scope: "analytics", ...problem }));
    const kinds: Record<number, ErrorKind> = { 401: "key", 403: "permission", 429: "busy" };
    throw new AnalyticsError(kinds[response.status] ?? "response", problem);
  }
}

const DEVICE_NAMES: Record<string, string> = {
  phone: "Phone",
  tablet: "Tablet",
  desktop: "Computer",
  desktophd: "Large screen",
  unknown: "Unknown",
};

const named = (response: StatsResponse | null, name: (row: { id?: string; name: string }) => string): NamedCount[] | null =>
  response && (response.stats ?? []).filter((row) => row.count > 0).map((row) => ({ name: name(row), count: row.count }));

function mergeDays(total: TotalResponse | null, event: HitsResponse | null): DayCount[] | null {
  if (!total || !event) return null;
  const visitors = new Map(findVisitors(event)?.stats?.map((row) => [row.day, row.daily]));
  // The daily totals include events. The visitor event is the only one this site sends.
  return (total.stats ?? []).map(({ day, daily }) => {
    const count = visitors.get(day) ?? 0;
    return { day, visits: Math.max(0, daily - count), visitors: count };
  });
}

const findVisitors = (event: HitsResponse | null) => event?.hits?.find((hit) => hit.path === VISITOR_EVENT);

/**
 * Loads one range, and the last 30 days when the range doesn't cover them. If
 * GoatCounter refuses a single request, that part becomes null and is listed under
 * `problems`. Errors that concern every request (key, limit, network) are thrown.
 */
export async function loadReport(range: Times, recentRange: Times | null, signal: AbortSignal): Promise<Report> {
  if (!GOATCOUNTER_ORIGIN || !readToken()) throw new AnalyticsError("no-token");
  const problems: Problem[] = [];
  const part = async <T extends object>(path: string, params: Record<string, string>): Promise<T | null> => {
    try {
      return await get<T>(path, params, signal);
    } catch (error) {
      if (!(error instanceof AnalyticsError) || error.kind !== "response" || !error.problem) throw error;
      problems.push(error.problem);
      return null;
    }
  };

  const onlyVisitors = { include_paths: VISITOR_EVENT, path_by_name: "true" };
  const perVisitor = { ...range, ...onlyVisitors, limit: "8" };

  const total = await part<TotalResponse>("total", { ...range });
  const event = await part<HitsResponse>("hits", { ...perVisitor, limit: "1" });
  const hits = await part<HitsResponse>("hits", { ...range, limit: String(MAX_PATHS) });
  const referrers = await part<StatsResponse>("toprefs", perVisitor);
  const browsers = await part<StatsResponse>("browsers", perVisitor);
  const systems = await part<StatsResponse>("systems", perVisitor);
  const sizes = await part<StatsResponse>("sizes", perVisitor);

  const days = mergeDays(total, event);
  const recent = recentRange
    ? mergeDays(await part<TotalResponse>("total", { ...recentRange }), await part<HitsResponse>("hits", { ...recentRange, ...onlyVisitors, limit: "1" }))
    : days;

  return {
    visits: total && total.total - total.total_events,
    visitors: event && (findVisitors(event)?.count ?? 0),
    days,
    pages: hits && (hits.hits ?? []).filter((hit) => !hit.event && hit.count > 0).map(({ path, count }) => ({ path, count })),
    morePages: hits?.more ?? false,
    referrers: named(referrers, (row) => row.name || "Direct or unknown"),
    browsers: named(browsers, (row) => row.name || "Unknown"),
    systems: named(systems, (row) => row.name || "Unknown"),
    devices: named(sizes, (row) => DEVICE_NAMES[row.id ?? ""] ?? "Unknown"),
    recent,
    problems,
  };
}
