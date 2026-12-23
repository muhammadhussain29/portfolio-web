"use client";

import { useEffect, useState } from "react";

interface ScrollState {
  /** Page has scrolled past the threshold. */
  scrolled: boolean;
  /** User is scrolling down past the hide offset (header can tuck away). */
  hidden: boolean;
}

const INITIAL: ScrollState = { scrolled: false, hidden: false };

/**
 * Tracks scroll position and direction. Updates only happen inside the
 * (rAF-throttled) scroll listener, and only when a value actually changes.
 */
export function useScrollState(threshold = 16, hideOffset = 480): ScrollState {
  const [state, setState] = useState<ScrollState>(INITIAL);

  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      const scrolled = y > threshold;

      setState((prev) => {
        let hidden = prev.hidden;
        if (y <= hideOffset || delta < -4) hidden = false;
        else if (delta > 4) hidden = true;
        // Small jitters (|delta| <= 4) keep the previous direction.

        if (prev.scrolled === scrolled && prev.hidden === hidden) return prev;
        return { scrolled, hidden };
      });
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [threshold, hideOffset]);

  return state;
}
