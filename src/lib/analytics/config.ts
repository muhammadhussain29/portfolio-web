/**
 * Settings for the visitor analytics.
 *
 * Everything here ends up in the browser bundle, so nothing here may be secret.
 * The GoatCounter API key in particular must never become a NEXT_PUBLIC_ value:
 * the owner types it into the dashboard instead.
 */

export const ANALYTICS_PATH = "/private-analytics";

function parseOrigin(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

/**
 * The GoatCounter site, or null while no provider is connected. Inlined at build time.
 * The variable may hold the site address or its /count endpoint.
 */
export const GOATCOUNTER_ORIGIN = parseOrigin(process.env.NEXT_PUBLIC_GOATCOUNTER_URL);

/** GoatCounter's official counting script. Its origin is allowed in next.config.ts. */
export const GOATCOUNTER_SCRIPT = "https://gc.zgo.at/count.js";

/**
 * Event sent next to the first page of a visit. GoatCounter counts a path once per
 * visitor per 8-hour session, so the total of this one event is the number of
 * unique visitors, which it doesn't otherwise report.
 */
export const VISITOR_EVENT = "site-visit";

/** Set in localStorage by the dashboard to leave the owner's own browser out of the numbers. */
export const IGNORE_KEY = "analytics:ignore";

/**
 * SHA-256 of the dashboard password. This is a curtain, not a lock: the check runs
 * in the browser, where anyone can read this hash or step around it. What protects
 * the statistics is the GoatCounter API key.
 */
const DEFAULT_PASSWORD_SHA256 = "e86f78a8a3caf0b60d8e74e5942aa6d86dc150cd3c03338aef25b7d2d7e3acc7";
export const PASSWORD_SHA256 = (process.env.NEXT_PUBLIC_ANALYTICS_PASSWORD_SHA256?.trim() || DEFAULT_PASSWORD_SHA256).toLowerCase();
