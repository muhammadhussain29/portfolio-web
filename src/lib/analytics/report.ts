/** What the analytics page and its API route exchange. Safe for the browser. */

export const ANALYTICS_API = "/api/private-analytics";

export type ErrorKind =
  | "signin"
  | "password"
  | "attempts"
  | "no-password"
  | "no-token"
  | "key"
  | "permission"
  | "busy"
  | "network"
  | "response"
  | "request";

/** A GoatCounter request that failed: which one, and what GoatCounter said. */
export interface Problem {
  endpoint: string;
  status: number;
  message: string;
}

export interface ErrorBody {
  error: ErrorKind;
  problem?: Problem;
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

/** null means that GoatCounter didn't answer that part, which isn't the same as zero. */
export interface Report {
  visits: number | null;
  visitors: number | null;
  days: DayCount[] | null;
  /** Pages by visits, most visited first. */
  pages: { path: string; count: number }[] | null;
  morePages: boolean;
  /** These four count visitors, not page visits. */
  referrers: NamedCount[] | null;
  browsers: NamedCount[] | null;
  systems: NamedCount[] | null;
  devices: NamedCount[] | null;
  /** Daily counts for the last 30 days, whatever the chosen range. */
  recent: DayCount[] | null;
  problems: Problem[];
}

const pad = (value: number) => String(value).padStart(2, "0");
const toDay = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function daysAgo(count: number): string {
  const date = new Date();
  date.setDate(date.getDate() - count);
  return toDay(date);
}

/** The start and end of a range of local days, as the UTC times GoatCounter expects. */
export function toTimes({ from, to }: DateRange): { start: string; end: string } {
  const iso = (value: string) => new Date(value).toISOString().replace(/\.\d+Z$/, "Z");
  return { start: iso(`${from}T00:00:00`), end: iso(`${to}T23:59:59`) };
}
