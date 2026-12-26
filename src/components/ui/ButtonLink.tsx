import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/utils/cn";

type Variant = "primary" | "secondary" | "ghost" | "inverse";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-foreground text-background hover:bg-accent hover:text-accent-foreground shadow-[0_8px_24px_-12px_rgb(var(--shadow-color)/0.5)]",
  secondary:
    "border border-border-strong bg-surface/80 text-foreground backdrop-blur hover:border-border-strong hover:bg-surface-muted",
  ghost: "text-muted-foreground hover:text-foreground hover:bg-surface-muted",
  /** For use on bg-foreground surfaces. */
  inverse: "bg-background text-foreground hover:bg-accent hover:text-accent-foreground",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-12 px-6 text-[0.95rem] gap-2",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "group/button inline-flex shrink-0 items-center justify-center rounded-full font-medium tracking-tight transition-[background-color,color,border-color,transform,box-shadow] duration-300 active:scale-[0.97]",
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
