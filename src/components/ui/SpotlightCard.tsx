"use client";

import { useRef, type ComponentProps, type PointerEvent } from "react";
import { cn } from "@/utils/cn";

type SpotlightCardProps = ComponentProps<"div">;

/**
 * Card with a soft highlight that follows the pointer. Only writes two CSS
 * custom properties — no React state, no re-renders.
 */
export function SpotlightCard({ className, children, onPointerMove, ...rest }: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const node = ref.current;
    if (node && event.pointerType === "mouse") {
      const rect = node.getBoundingClientRect();
      node.style.setProperty("--x", `${event.clientX - rect.left}px`);
      node.style.setProperty("--y", `${event.clientY - rect.top}px`);
    }
    onPointerMove?.(event);
  };

  return (
    <div ref={ref} onPointerMove={handlePointerMove} className={cn("spotlight", className)} {...rest}>
      {children}
    </div>
  );
}
