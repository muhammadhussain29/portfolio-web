"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/utils/cn";

interface DepthStageProps {
  children: ReactNode;
  className?: string;
  /** Maximum extra tilt in degrees around the X / Y axes. */
  maxTilt?: { x: number; y: number };
}

/** Large screens, precise pointer, motion allowed — everywhere else the scene stays at rest. */
const ENABLED_QUERY = "(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

/**
 * Perspective container for the hero visual. Pointer movement over the
 * surrounding section eases the scene toward the cursor by writing CSS custom
 * properties in a requestAnimationFrame loop: no React state, so no re-renders.
 * The loop only runs while the scene is on screen and not yet settled.
 */
export function DepthStage({ children, className, maxTilt = { x: 4, y: 6 } }: DepthStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const scene = sceneRef.current;
    const area = stage?.closest("section") ?? stage;
    if (!stage || !scene || !area) return;

    const media = window.matchMedia(ENABLED_QUERY);
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let frame = 0;
    let visible = true;

    const render = () => {
      frame = 0;
      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;
      scene.style.setProperty("--rx", `${current.x.toFixed(3)}deg`);
      scene.style.setProperty("--ry", `${current.y.toFixed(3)}deg`);
      const settled = Math.abs(target.x - current.x) < 0.01 && Math.abs(target.y - current.y) < 0.01;
      if (!settled && visible) frame = requestAnimationFrame(render);
    };
    const schedule = () => {
      if (!frame && visible) frame = requestAnimationFrame(render);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = stage.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (event.clientX - (rect.left + rect.width / 2)) / (rect.width * 0.9)));
      const ny = Math.max(-1, Math.min(1, (event.clientY - (rect.top + rect.height / 2)) / (rect.height * 0.9)));
      target.x = -ny * maxTilt.x;
      target.y = nx * maxTilt.y;
      schedule();
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
      schedule();
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible) schedule();
    });

    let attached = false;
    const attach = () => {
      if (attached) return;
      attached = true;
      area.addEventListener("pointermove", onMove);
      area.addEventListener("pointerleave", onLeave);
      observer.observe(stage);
    };
    const detach = () => {
      if (!attached) return;
      attached = false;
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", onLeave);
      observer.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      scene.style.removeProperty("--rx");
      scene.style.removeProperty("--ry");
    };
    const sync = () => (media.matches ? attach() : detach());

    sync();
    media.addEventListener("change", sync);
    return () => {
      media.removeEventListener("change", sync);
      detach();
    };
  }, [maxTilt.x, maxTilt.y]);

  return (
    <div ref={stageRef} className={cn("depth-stage", className)}>
      <div ref={sceneRef} className="depth-scene">
        {children}
      </div>
    </div>
  );
}
