"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ANALYTICS_PATH, GOATCOUNTER_ORIGIN, GOATCOUNTER_SCRIPT, IGNORE_KEY, VISITOR_EVENT } from "@/lib/analytics/config";

/** The parts of GoatCounter's count.js used here: https://www.goatcounter.com/help/js */
interface GoatCounter {
  no_onload?: boolean;
  no_events?: boolean;
  allow_local?: boolean;
  get_data?: (vars?: object) => Record<string, unknown>;
  count?: (vars: { path: string; title: string; referrer: string; event?: boolean }) => void;
}

declare global {
  interface Window {
    goatcounter?: GoatCounter;
  }
}

/** Long enough for the new page's title to be in place. */
const SETTLE_MS = 400;
const LOCAL_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/;

let script: Promise<GoatCounter | null> | undefined;
let lastPath: string | undefined;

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
    // count.js reads localStorage too and would throw.
    return false;
  }
}

/** Adds count.js once per page load. Resolves to null if it is blocked or offline. */
function loadScript(): Promise<GoatCounter | null> {
  script ??= new Promise((resolve) => {
    // Next.js changes pages without reloading, so the tracker counts them itself.
    window.goatcounter = { no_onload: true, no_events: true, allow_local: true };
    const element = document.createElement("script");
    element.async = true;
    element.src = GOATCOUNTER_SCRIPT;
    element.dataset.goatcounter = `${GOATCOUNTER_ORIGIN}/count`;
    element.onerror = () => resolve(null);
    element.onload = () => {
      const counter = window.goatcounter;
      const getData = counter?.get_data;
      if (!counter?.count || !getData) return resolve(null);
      // count.js adds the query string to every hit. It can hold personal details, so drop it.
      counter.get_data = (vars) => ({ ...getData(vars), q: "" });
      resolve(counter);
    };
    document.head.append(element);
  });
  return script;
}

function externalReferrer(): string {
  try {
    return new URL(document.referrer).origin === window.location.origin ? "" : document.referrer;
  } catch {
    return "";
  }
}

/**
 * Tells GoatCounter which page was opened: path, title, screen width and, for the
 * first page, the referring site. No cookies, no identifiers and no query strings.
 * Does nothing until NEXT_PUBLIC_GOATCOUNTER_URL is set, and a blocked script or
 * a failed request never affects the page.
 */
export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!shouldCount(pathname)) return;
    let active = true;
    // Strict Mode's extra effect run is cancelled here before anything is sent.
    const timer = window.setTimeout(async () => {
      const counter = await loadScript();
      if (!active || !counter?.count || pathname === lastPath) return;
      const first = lastPath === undefined;
      lastPath = pathname;
      // document.referrer doesn't change on client navigation, so only the first page reports it.
      const referrer = first ? externalReferrer() : "";
      counter.count({ path: pathname, title: document.title, referrer });
      if (first) counter.count({ path: VISITOR_EVENT, title: "Site visit", referrer, event: true });
    }, SETTLE_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [pathname]);

  return null;
}
