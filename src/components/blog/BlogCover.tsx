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
  components: "Components",
  "design-system": "Systems",
  performance: "Performance",
  permissions: "Permissions",
  cookies: "Cookies",
  api: "Services",
  containers: "Containers",
  "decision-trees": "Forests",
  rtl: "Direction",
  accessibility: "Access",
  balancing: "Balance",
  circuit: "Resilience",
  "rate-limit": "Limits",
  cache: "Caching",
  streams: "Realtime",
  webhooks: "Webhooks",
  transactions: "Transactions",
  graph: "Queries",
  testing: "Testing",
  pipeline: "Delivery",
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
  components: (
    <g {...stroke}>
      <rect x="36" y="30" width="168" height="100" rx="10" opacity={0.45} />
      <rect x="50" y="44" width="64" height="72" rx="6" opacity={0.35} />
      <rect x="126" y="44" width="64" height="30" rx="6" className="text-accent" fill="currentColor" fillOpacity={0.14} />
      <rect x="126" y="86" width="64" height="30" rx="6" opacity={0.35} />
      <circle cx="158" cy="59" r="4" className="text-accent" fill="currentColor" />
    </g>
  ),
  "design-system": (
    <g {...stroke}>
      <circle cx="74" cy="56" r="20" className="text-accent" />
      <rect x="110" y="36" width="40" height="40" rx="8" opacity={0.6} />
      <path d="M186 36l22 40h-44z" opacity={0.4} />
      <path d="M54 100h92M54 116h56" opacity={0.4} />
      <rect x="160" y="94" width="48" height="26" rx="13" className="text-accent-2" />
    </g>
  ),
  performance: (
    <g {...stroke}>
      <path d="M58 116a66 66 0 1 1 124 0" opacity={0.4} />
      <path d="M58 116a66 66 0 0 1 100-86" className="text-accent" strokeWidth={3} />
      <path d="M120 92l28-36" className="text-accent-2" />
      <circle cx="120" cy="92" r="5" className="text-accent-2" fill="currentColor" />
    </g>
  ),
  permissions: (
    <g {...stroke}>
      <path d="M48 58h144M48 82h144M48 106h144M84 34v96M120 34v96M156 34v96" opacity={0.3} />
      <path d="m96 70 5 5 9-10M60 46l5 5 9-10M60 70l5 5 9-10M132 94l5 5 9-10M60 94l5 5 9-10M96 94l5 5 9-10" className="text-accent" />
      <path d="M168 66l8 8m0-8-8 8M132 42l8 8m0-8-8 8" className="text-accent-2" />
    </g>
  ),
  cookies: (
    <g {...stroke}>
      <path d="M120 26a56 56 0 1 0 56 56 18 18 0 0 1-22-16 20 20 0 0 1-22-22 18 18 0 0 1-12-18Z" className="text-accent" />
      <circle cx="98" cy="68" r="5" opacity={0.6} />
      <circle cx="124" cy="92" r="5" opacity={0.6} />
      <circle cx="94" cy="106" r="4" opacity={0.6} />
      <circle cx="146" cy="110" r="4" opacity={0.6} />
      <path d="M182 34v14M175 41h14" className="text-accent-2" />
    </g>
  ),
  api: (
    <g {...stroke}>
      <rect x="28" y="52" width="60" height="56" rx="10" opacity={0.5} />
      <rect x="152" y="52" width="60" height="56" rx="10" className="text-accent" />
      <path d="M50 70l-9 10 9 10M66 70l9 10-9 10" opacity={0.7} />
      <path d="M168 72h28M168 88h18" className="text-accent" />
      <path d="M96 72h48m-7-6 7 6-7 6M144 92H96m7-6-7 6 7 6" className="text-accent-2" />
    </g>
  ),
  containers: (
    <g {...stroke}>
      <rect x="44" y="84" width="44" height="32" rx="4" opacity={0.5} />
      <rect x="98" y="84" width="44" height="32" rx="4" opacity={0.5} />
      <rect x="152" y="84" width="44" height="32" rx="4" opacity={0.5} />
      <rect x="71" y="44" width="44" height="32" rx="4" className="text-accent" />
      <rect x="125" y="44" width="44" height="32" rx="4" className="text-accent-2" />
      <path d="M82 44v32M93 44v32M104 44v32M136 44v32M147 44v32M158 44v32M55 84v32M66 84v32M77 84v32" opacity={0.25} />
      <path d="M32 128h176" opacity={0.4} />
    </g>
  ),
  "decision-trees": (
    <g {...stroke}>
      <path d="M120 40 80 76M120 40l40 36M80 76l-22 36M80 76l22 36M160 76l-22 36M160 76l22 36" opacity={0.45} />
      <circle cx="120" cy="38" r="8" className="text-accent" fill="currentColor" fillOpacity={0.2} />
      <circle cx="80" cy="76" r="7" />
      <circle cx="160" cy="76" r="7" className="text-accent" />
      <circle cx="58" cy="114" r="5" opacity={0.5} />
      <circle cx="102" cy="114" r="5" opacity={0.5} />
      <circle cx="138" cy="114" r="5" opacity={0.5} />
      <circle cx="182" cy="114" r="6" className="text-accent-2" fill="currentColor" />
    </g>
  ),
  rtl: (
    <g {...stroke}>
      <rect x="30" y="36" width="82" height="92" rx="8" opacity={0.45} />
      <rect x="128" y="36" width="82" height="92" rx="8" className="text-accent" />
      <path d="M42 54h28M42 72h52M42 86h44M42 100h50" opacity={0.45} />
      <path d="M198 54h-28M198 72h-52M198 86h-44M198 100h-50" className="text-accent" opacity={0.75} />
      <path d="M112 146h16m-5-4 5 4-5 4M128 18h-16m5-4-5 4 5 4" className="text-accent-2" />
    </g>
  ),
  accessibility: (
    <g {...stroke}>
      <circle cx="120" cy="80" r="54" opacity={0.35} />
      <circle cx="120" cy="50" r="7" className="text-accent" />
      <path d="M90 68c18 6 42 6 60 0M120 72v24M120 96l-15 24M120 96l15 24" className="text-accent" />
      <rect x="186" y="60" width="30" height="40" rx="6" className="text-accent-2" strokeDasharray="4 4" />
    </g>
  ),
  balancing: (
    <g {...stroke}>
      <circle cx="46" cy="80" r="16" opacity={0.5} />
      <rect x="96" y="58" width="44" height="44" rx="12" className="text-accent" />
      <path d="M62 80h34" opacity={0.5} />
      <path d="M140 80c20 0 20-44 40-44M140 80h40M140 80c20 0 20 44 40 44" className="text-accent" opacity={0.7} />
      <rect x="180" y="24" width="40" height="24" rx="6" opacity={0.55} />
      <rect x="180" y="68" width="40" height="24" rx="6" className="text-accent-2" />
      <rect x="180" y="112" width="40" height="24" rx="6" opacity={0.55} />
    </g>
  ),
  circuit: (
    <g {...stroke}>
      <circle cx="60" cy="84" r="7" className="text-accent" />
      <circle cx="180" cy="84" r="7" className="text-accent" />
      <path d="M22 84h31M187 84h31" opacity={0.5} />
      <path d="M66 80l74-42" className="text-accent" strokeWidth={2.5} />
      <path d="M173 78a60 60 0 0 0-26-34m1 9-1-9 9-1" className="text-accent-2" />
      <path d="M100 126h40M108 136h24" opacity={0.35} />
    </g>
  ),
  "rate-limit": (
    <g {...stroke}>
      <path d="M84 48h72l-8 78a8 8 0 0 1-8 8h-40a8 8 0 0 1-8-8z" opacity={0.5} />
      <path d="M88 90h64" className="text-accent" />
      <circle cx="104" cy="108" r="7" className="text-accent" />
      <circle cx="124" cy="116" r="7" className="text-accent" />
      <circle cx="136" cy="102" r="5" className="text-accent" />
      <path d="M120 16v20m-6-6 6 6 6-6" className="text-accent-2" />
      <path d="M160 126h34m-7-6 7 6-7 6" className="text-accent-2" opacity={0.8} />
    </g>
  ),
  cache: (
    <g {...stroke}>
      <ellipse cx="70" cy="46" rx="32" ry="11" className="text-accent" />
      <path d="M38 46v32c0 6 14 11 32 11s32-5 32-11V46" className="text-accent" />
      <ellipse cx="172" cy="74" rx="34" ry="12" opacity={0.5} />
      <path d="M138 74v42c0 7 15 12 34 12s34-5 34-12V74M138 95c0 7 15 12 34 12s34-5 34-12" opacity={0.5} />
      <path d="M106 56c14 0 22 4 28 12m-9-1 9 1 1-9" className="text-accent-2" strokeDasharray="4 4" />
    </g>
  ),
  streams: (
    <g {...stroke}>
      <path d="M24 56c20-26 36 26 56 0s36 26 56 0 36 26 56 0" className="text-accent" />
      <path d="M24 86h164m-9-7 9 7-9 7" opacity={0.55} />
      <path d="M216 114H52m9-7-9 7 9 7" className="text-accent-2" />
      <circle cx="80" cy="86" r="3.5" fill="currentColor" opacity={0.6} />
      <circle cx="124" cy="86" r="3.5" fill="currentColor" opacity={0.6} />
      <circle cx="150" cy="114" r="3.5" className="text-accent-2" fill="currentColor" />
    </g>
  ),
  webhooks: (
    <g {...stroke}>
      <rect x="28" y="48" width="56" height="64" rx="10" opacity={0.5} />
      <path d="M40 66h32M40 80h22" opacity={0.4} />
      <path d="M92 80h48m-9-7 9 7-9 7" className="text-accent" />
      <rect x="150" y="40" width="62" height="80" rx="12" className="text-accent" />
      <path d="M168 78l9 9 18-20" className="text-accent-2" strokeWidth={2.5} />
      <path d="M92 104c12 14 34 14 48 0" opacity={0.35} strokeDasharray="4 5" />
    </g>
  ),
  transactions: (
    <g {...stroke}>
      <rect x="60" y="30" width="120" height="100" rx="12" strokeDasharray="5 6" opacity={0.5} />
      <path d="M78 54h60M78 76h84M78 98h48" opacity={0.45} />
      <circle cx="180" cy="116" r="20" className="text-accent" fill="var(--surface)" />
      <path d="M171 116l6 6 12-13" className="text-accent" />
      <path d="M44 60a28 28 0 0 0 0 40m-8-3 8 3 2-9" className="text-accent-2" />
    </g>
  ),
  graph: (
    <g {...stroke}>
      <path d="M120 26l50 28v56l-50 28-50-28V54z" opacity={0.45} />
      <path d="M120 26l50 84H70z" className="text-accent" />
      <circle cx="120" cy="26" r="6" className="text-accent" fill="currentColor" />
      <circle cx="170" cy="110" r="6" className="text-accent" fill="currentColor" />
      <circle cx="70" cy="110" r="6" className="text-accent" fill="currentColor" />
      <circle cx="170" cy="54" r="5" className="text-accent-2" />
      <circle cx="70" cy="54" r="5" className="text-accent-2" />
      <circle cx="120" cy="138" r="5" className="text-accent-2" />
    </g>
  ),
  testing: (
    <g {...stroke}>
      <rect x="44" y="30" width="152" height="100" rx="10" opacity={0.45} />
      <path d="M62 56l6 6 11-12M62 82l6 6 11-12" className="text-accent" />
      <path d="M62 104l12 12m0-12-12 12" className="text-accent-2" />
      <path d="M94 56h78M94 82h58M94 110h70" opacity={0.45} />
    </g>
  ),
  pipeline: (
    <g {...stroke}>
      <circle cx="44" cy="80" r="15" className="text-accent" />
      <circle cx="120" cy="50" r="15" opacity={0.6} />
      <circle cx="120" cy="110" r="15" opacity={0.6} />
      <circle cx="196" cy="80" r="15" className="text-accent-2" />
      <path d="M58 74l48-18M58 86l48 18M134 56l48 18M134 104l48-18" opacity={0.45} />
      <path d="M38 80l5 5 8-9" className="text-accent" />
      <path d="M196 88V73m-6 6 6-6 6 6" className="text-accent-2" />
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
