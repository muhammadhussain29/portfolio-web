import type { ProjectStatus } from "@/types";
import { cn } from "@/utils/cn";

const STYLES: Record<ProjectStatus, string> = {
  Complete: "border-accent-2/30 bg-accent-2/10 text-accent-2",
  "Frontend Prototype": "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  "Partially Implemented": "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-400",
};

export function StatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.68rem] leading-none",
        STYLES[status],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
