import type { Mark } from "@/lib/games/tic-tac-toe";
import { cn } from "@/utils/cn";
import styles from "./board.module.css";

/** X or O, drawn as strokes so they can be animated on. Decorative. */
export function MarkArt({ mark, className }: { mark: Mark; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth={13} strokeLinecap="round" className={cn(mark === "X" ? "text-accent" : "text-accent-2", className)}>
      {mark === "X" ? (
        <>
          <path pathLength={1} d="M26 26 L74 74" className={styles.stroke} />
          <path pathLength={1} d="M74 26 L26 74" className={cn(styles.stroke, styles.second)} />
        </>
      ) : (
        <circle pathLength={1} cx={50} cy={50} r={26} className={styles.stroke} transform="rotate(-90 50 50)" />
      )}
    </svg>
  );
}
