import { cn } from "@/utils/cn";

interface BrandMarkProps {
  className?: string;
}

/** Typographic "MH" monogram. */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex size-9 items-center justify-center overflow-hidden rounded-[0.7rem] bg-foreground text-background transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-6 group-hover:scale-105",
        className,
      )}
    >
      <span className="font-display text-[1.15rem] italic leading-none tracking-tight">M</span>
      <span className="-ml-px text-[0.8rem] font-semibold leading-none tracking-tighter">H</span>
      <span className="absolute right-1 bottom-1 size-1 rounded-full bg-accent" />
    </span>
  );
}
