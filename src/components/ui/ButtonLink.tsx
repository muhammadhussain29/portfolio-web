import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/utils/cn";

type Variant = "primary" | "secondary" | "panel" | "panel-outline";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-foreground text-background hover:bg-accent hover:text-accent-foreground",
  secondary:
    "border border-border-strong bg-surface text-foreground hover:border-foreground hover:bg-surface-muted",
  /** On bg-panel surfaces, which are dark in both themes. */
  panel: "bg-panel-foreground text-panel hover:bg-accent hover:text-accent-foreground",
  "panel-outline": "border border-panel-foreground/35 text-panel-foreground hover:border-panel-foreground hover:bg-panel-foreground/10",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-12 px-6 text-[0.95rem] gap-2",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "group/button inline-flex shrink-0 items-center justify-center rounded-full font-medium tracking-tight transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.97]",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

type ButtonLinkProps = Omit<ComponentProps<"a">, "href"> & {
  href: string;
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  /** Opens in a new tab with safe rel attributes. */
  external?: boolean;
};

/**
 * Internal routes use next/link; external URLs, mailto: and file downloads
 * use a plain anchor.
 */
export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  external,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  const classes = buttonClasses(variant, size, className);
  const isInternalRoute = href.startsWith("/") && !rest.download && !external;

  if (isInternalRoute) {
    return (
      <Link href={href} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <a
      href={href}
      className={classes}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...rest}
    >
      {children}
    </a>
  );
}
