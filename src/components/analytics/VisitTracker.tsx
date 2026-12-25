"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ANALYTICS_PATH, GOATCOUNTER_ORIGIN, IGNORE_KEY, VISITOR_EVENT } from "@/lib/analytics/config";

/** Long enough for the new page's title to be in place. */
const SETTLE_MS = 400;
const LOCAL_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/;

let firstPage = true;

function shouldCount(pathname: string): boolean {
  if (!GOATCOUNTER_ORIGIN || pathname.startsWith(ANALYTICS_PATH)) return false;
  // Local visits only count towards a local test instance.
  if (LOCAL_HOST.test(window.location.hostname) && !LOCAL_HOST.test(new URL(GOATCOUNTER_ORIGIN).hostname)) return false;
  const { doNotTrack, webdriver } = navigator;
  const { globalPrivacyControl } = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (webdriver || doNotTrack === "1" || globalPrivacyControl) return false;
  try {
    return window.localStorage.getItem(IGNORE_KEY) !== "1";
  } catch {
    return true;
  }
}

function send(params: Record<string, string>) {
  const url = `${GOATCOUNTER_ORIGIN}/count?${new URLSearchParams(params)}`;
  // Never let statistics get in the visitor's way: failures are ignored.
  if (!navigator.sendBeacon?.(url)) void fetch(url, { method: "POST", mode: "no-cors", keepalive: true }).catch(() => undefined);
}

/**
 * Tells GoatCounter which page was opened: path, title, screen size and, for the
 * first page, the referring site. No cookies, no identifiers and no query strings.
 * Does nothing until NEXT_PUBLIC_GOATCOUNTER_URL is set.
 */
export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!shouldCount(pathname)) return;
    const timer = window.setTimeout(() => {
      const size = `${window.screen.width},${window.screen.height},${window.devicePixelRatio || 1}`;
      const common = { s: size, rnd: Math.random().toString(36).slice(2, 8) };
      // document.referrer doesn't change on client navigation, so only the first page reports it.
      const referrer = firstPage && document.referrer && new URL(document.referrer).origin !== window.location.origin ? document.referrer : "";
      send({ p: pathname, t: document.title, ...(referrer ? { r: referrer } : {}), ...common });
      if (firstPage) send({ p: VISITOR_EVENT, t: "Site visit", e: "true", ...(referrer ? { r: referrer } : {}), ...common });
      firstPage = false;
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
