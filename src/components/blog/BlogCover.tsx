import Image from "next/image";
import type { ReactNode } from "react";
import type { BlogCover as BlogCoverKind, PostMeta } from "@/types";
import { cn } from "@/utils/cn";

/**
 * Typographic covers: a line motif per topic, drawn in theme colours. No stock
 * or generated imagery. A post can still opt into a real image via
 * `coverImage` in its frontmatter.
 */

const WORDS: Record<BlogCoverKind, string> = {
  architecture: "Architecture",
  identity: "Identity",
  keycloak: "Keycloak",
  "auth-flow": "Sessions",
  enterprise: "Practice",
  "ai-tooling": "Tooling",
};

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const MOTIFS: Record<BlogCoverKind, ReactNode> = {
  architecture: (
    <g {...stroke}>
      <path d="M120 30 200 62 120 94 40 62Z" className="text-accent" />
      <path d="M40 82 120 114 200 82" opacity={0.55} />
      <path d="M40 102 120 134 200 102" opacity={0.3} />
      <path d="M120 94v40" opacity={0.3} strokeDasharray="3 5" />
    </g>
  ),
  identity: (
    <g {...stroke}>
      <circle cx="120" cy="82" r="56" opacity={0.25} />
      <circle cx="120" cy="82" r="36" opacity={0.5} />
      <circle cx="120" cy="70" r="11" className="text-accent" />
      <path d="M100 104c4-12 12-18 20-18s16 6 20 18" className="text-accent" />
      <circle cx="176" cy="82" r="4" className="text-accent-2" fill="currentColor" />
      <circle cx="64" cy="82" r="4" fill="currentColor" opacity={0.5} />
    </g>
  ),
  keycloak: (
    <g {...stroke}>
      <rect x="26" y="56" width="52" height="52" rx="12" opacity={0.55} />
      <rect x="162" y="56" width="52" height="52" rx="12" className="text-accent" />
      <circle cx="182" cy="82" r="8" className="text-accent" />
      <path d="M190 82h12m-4 0v7" className="text-accent" />
      <path d="M84 72h70m-8-6 8 6-8 6" opacity={0.7} />
      <path d="M154 94H84m8 6-8-6 8-6" className="text-accent-2" />
    </g>
  ),
  "auth-flow": (
    <g {...stroke}>
      <rect x="40" y="48" width="64" height="40" rx="8" className="text-accent" />
      <path d="M52 62h28M52 74h40" className="text-accent" opacity={0.7} />
      <rect x="136" y="76" width="64" height="40" rx="8" opacity={0.55} />
      <path d="M148 90h28M148 102h40" opacity={0.4} />
      <path d="M112 60c30-14 58-2 70 12m-8 1 8-1-1-8" className="text-accent-2" />
      <path d="M128 112c-30 14-58 2-70-12m8-1-8 1 1 8" opacity={0.45} />
    </g>
  ),
  enterprise: (
    <g {...stroke}>
      <rect x="40" y="34" width="160" height="96" rx="10" opacity={0.5} />
      <path d="M40 54h160" opacity={0.35} />
      <rect x="54" y="66" width="40" height="50" rx="5" className="text-accent" />
      <path d="M108 72h76M108 86h60M108 100h70M108 114h44" opacity={0.45} />
      <circle cx="52" cy="44" r="2.5" fill="currentColor" opacity={0.5} />
      <circle cx="62" cy="44" r="2.5" fill="currentColor" opacity={0.5} />
    </g>
  ),
  "ai-tooling": (
    <g {...stroke}>
      <rect x="34" y="34" width="172" height="96" rx="10" opacity={0.5} />
      <path d="m52 60 12 10-12 10" className="text-accent" />
      <path d="M74 80h22" className="text-accent" />
      <path d="M52 98h96M52 112h64" opacity={0.35} />
      <path d="M164 54l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" className="text-accent-2" />
    </g>
  ),
};

interface BlogCoverProps {
  post: Pick<PostMeta, "cover" | "category" | "coverImage">;
  size?: "card" | "feature" | "hero";
  priority?: boolean;
  className?: string;
}

export function BlogCover({ post, size = "card", priority = false, className }: BlogCoverProps) {
  if (post.coverImage) {
    return (
      <div className={cn("relative overflow-hidden rounded-2xl border border-border bg-surface-muted", className)}>
        <Image
          src={post.coverImage.src}
          alt={post.coverImage.alt}
          width={post.coverImage.width}
          height={post.coverImage.height}
          priority={priority}
          sizes={size === "card" ? "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" : "(min-width: 1024px) 60vw, 100vw"}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden
      className={cn(
        "relative isolate flex overflow-hidden rounded-2xl border border-border bg-surface-muted text-muted-foreground",
        className,
      )}
    >
      <div className="bg-grid absolute inset-0 -z-10 opacity-70" />
      <div className="glow absolute -top-1/2 -right-1/4 -z-10 h-full w-3/4 opacity-60" />
      <svg
        viewBox="0 0 240 160"
        className={cn(
          "absolute top-1/2 -translate-y-1/2",
          size === "card" && "right-[-4%] h-[86%]",
          size === "feature" && "right-[2%] h-[78%]",
          size === "hero" && "right-[4%] h-[82%]",
        )}
      >
        {MOTIFS[post.cover]}
      </svg>
      <span
        className={cn(
          "relative mt-auto font-display leading-none tracking-tight text-foreground italic",
          size === "card" && "p-5 text-[2rem]",
          size === "feature" && "p-6 text-[2.5rem] sm:p-8 sm:text-[3.25rem]",
          size === "hero" && "p-6 text-[2.75rem] sm:p-10 sm:text-[4rem]",
        )}
      >
        {WORDS[post.cover]}
      </span>
    </div>
  );
}
