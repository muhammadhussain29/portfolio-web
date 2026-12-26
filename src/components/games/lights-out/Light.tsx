import { cn } from "@/utils/cn";

/** One lamp, also used for the still on the games page. */
export function Light({ on }: { on: boolean }) {
  return (
    <span
      className={cn(
        "block size-full rounded-2xl border transition-colors duration-200 motion-reduce:transition-none",
        on ? "border-[#ffe49a] bg-[#f5b81c]" : "border-white/10 bg-white/[0.07]",
      )}
    />
  );
}
