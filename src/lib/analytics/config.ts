/**
 * Public settings for the visitor analytics.
 *
 * Everything here ends up in the browser bundle, so nothing here may be secret. The
 * API token and the page's password are read on the server only (goatcounter.ts and
 * session.ts) and must never become NEXT_PUBLIC_ values.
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
