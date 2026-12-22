"use client";

import { useEffect, useRef } from "react";

/**
 * Progressive enhancements for a rendered article:
 *  - reveals the server-rendered "Copy" buttons on code blocks (hidden without JS)
 *    and handles them with one delegated listener;
 *  - drives the reading-progress bar from the article's scroll position.
 */
export function ArticleEnhancements({ articleId }: { articleId: string }) {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const article = document.getElementById(articleId);
    if (!article) return;

    const buttons = article.querySelectorAll<HTMLButtonElement>("[data-code-copy]");
    buttons.forEach((button) => {
      button.hidden = false;
    });

    const timers = new Map<HTMLButtonElement, number>();
    const onClick = async (event: MouseEvent) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-code-copy]");
      if (!button) return;
      const code = button.closest(".code-block")?.querySelector("pre code, pre");
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code.textContent ?? "");
        button.textContent = "Copied";
        button.dataset.copied = "true";
      } catch {
        button.textContent = "Copy failed";
      }
      window.clearTimeout(timers.get(button));
      timers.set(
        button,
        window.setTimeout(() => {
          button.textContent = "Copy";
          delete button.dataset.copied;
        }, 2000),
      );
    };
    article.addEventListener("click", onClick);

    let frame = 0;
    const update = () => {
      frame = 0;
      const bar = barRef.current;
      if (!bar) return;
      const rect = article.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const progress = total <= 0 ? 1 : Math.min(1, Math.max(0, -rect.top / total));
      bar.style.transform = `scaleX(${progress})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      article.removeEventListener("click", onClick);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
      timers.forEach((timer) => window.clearTimeout(timer));
      buttons.forEach((button) => {
        button.hidden = true;
      });
    };
  }, [articleId]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5">
      <div ref={barRef} className="h-full origin-left scale-x-0 bg-accent" />
    </div>
  );
}
