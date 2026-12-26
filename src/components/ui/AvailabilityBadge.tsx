import { AVAILABILITY } from "@/data/availability";
import { cn } from "@/utils/cn";

const DOT: Record<typeof AVAILABILITY.status, string> = {
  open: "bg-emerald-500",
  limited: "bg-amber-500",
  closed: "bg-muted",
};

/** Small status pill driven by src/data/availability.ts. */
export function AvailabilityBadge({ className }: { className?: string }) {
  if (AVAILABILITY.status === "closed") return null;

  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur",
        className,
      )}
    >
      <span aria-hidden className="relative flex size-2">
        <span className={cn("motion-pulse-ring absolute inset-0 rounded-full opacity-60", DOT[AVAILABILITY.status])} />
        <span className={cn("relative size-2 rounded-full", DOT[AVAILABILITY.status])} />
      </span>
      {AVAILABILITY.headline}
    </p>
  );
}
