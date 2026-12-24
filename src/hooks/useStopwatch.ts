"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Counts time while `running`, and stops while the tab or page is hidden.
 * `read()` is exact; `seconds` is for display.
 */
export function useStopwatch(running: boolean) {
  const [seconds, setSeconds] = useState(0);
  const banked = useRef(0);
  const since = useRef<number | null>(null);

  const read = useCallback(() => banked.current + (since.current === null ? 0 : performance.now() - since.current), []);

  const reset = useCallback(() => {
    banked.current = 0;
    since.current = since.current === null ? null : performance.now();
    setSeconds(0);
  }, []);

  useEffect(() => {
    if (!running) return;
    const go = () => {
      since.current ??= performance.now();
    };
    const hold = () => {
      banked.current = read();
      since.current = null;
    };
    const onVisibility = () => (document.hidden ? hold() : go());

    if (!document.hidden) go();
    const timer = window.setInterval(() => setSeconds(Math.floor(read() / 1000)), 250);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      hold();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [running, read]);

  return { seconds, read, reset };
}
