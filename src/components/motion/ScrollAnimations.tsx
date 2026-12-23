"use client";

import { useEffect } from "react";

/**
 * One client island that adds scroll-driven motion to server-rendered markup:
 *
 * - `[data-reveal]`              fades/slides a single element in
 * - `[data-reveal-group]`        staggers its `[data-reveal-item]` children
 * - `[data-parallax="0.2"]`      subtle scrubbed parallax (value = strength)
 * - `[data-draw]`                scales a line from 0 → 1 while scrolling its section
 *
 * Reveals animate opacity only (never visibility), so content that has not
 * been revealed yet can still receive keyboard focus and be found with
 * find-in-page; focusing or finding it scrolls it in, which reveals it.
 *
 * GSAP is loaded lazily, once the browser is idle after hydration, so it never
 * competes with first render (it is ~110 KB of JavaScript). Content is never
 * hidden by CSS: only elements still below the fold when GSAP starts are
 * hidden, and everything is reverted on unmount. Nothing runs when the user
 * prefers reduced motion.
 */
export function ScrollAnimations() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let revert: (() => void) | undefined;

    const start = async () => {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const mm = gsap.matchMedia();
      revert = () => mm.revert();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const fold = window.innerHeight * 0.92;
        const isBelowFold = (el: Element) => el.getBoundingClientRect().top > fold;

        gsap.utils
          .toArray<HTMLElement>("[data-reveal]")
          .filter(isBelowFold)
          .forEach((el) => {
            gsap.fromTo(
              el,
              { opacity: 0, y: 28 },
              {
                opacity: 1,
                y: 0,
                duration: 0.9,
                ease: "power3.out",
                scrollTrigger: { trigger: el, start: "top 88%", once: true },
              },
            );
          });

        gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
          const items = gsap.utils
            .toArray<HTMLElement>(group.querySelectorAll("[data-reveal-item]"))
            .filter(isBelowFold);
          if (items.length === 0) return;

          gsap.set(items, { opacity: 0, y: 32 });
          ScrollTrigger.batch(items, {
            start: "top 90%",
            once: true,
            onEnter: (batch) =>
              gsap.to(batch, {
                opacity: 1,
                y: 0,
                duration: 0.8,
                ease: "power3.out",
                stagger: 0.09,
                overwrite: true,
              }),
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
          const strength = Number(el.dataset.parallax) || 0.15;
          gsap.to(el, {
            yPercent: strength * -100,
            ease: "none",
            scrollTrigger: {
              trigger: el.closest("section") ?? el,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-draw]").forEach((el) => {
          gsap.fromTo(
            el,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              transformOrigin: "top center",
              scrollTrigger: {
                trigger: el.parentElement ?? el,
                start: "top 70%",
                end: "bottom 60%",
                scrub: 0.6,
              },
            },
          );
        });
      });
    };

    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
    const handle = idle(() => void start(), { timeout: 1500 });

    return () => {
      cancelled = true;
      cancelIdle(handle);
      revert?.();
    };
  }, []);

  return null;
}
