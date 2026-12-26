import { Check, Minus } from "lucide-react";
import { cn } from "@/utils/cn";
import { delay } from "@/utils/style";

type TokenKind = "comment" | "keyword" | "type" | "string" | "prop" | "punct" | "plain" | "bool" | "fn";
type Token = [TokenKind, string];

const TOKEN_CLASS: Record<TokenKind, string> = {
  comment: "text-zinc-400 italic",
  keyword: "text-[#c4b5fd]",
  type: "text-[#7dd3fc]",
  string: "text-[#86efac]",
  prop: "text-[#a5b4fc]",
  punct: "text-zinc-400",
  plain: "text-zinc-200",
  bool: "text-[#fca5a5]",
  fn: "text-[#fcd34d]",
};

/** Every value here comes from the CV / LinkedIn profile. */
const LINES: Token[][] = [
  [["comment", "// src/developer.ts"]],
  [
    ["keyword", "import type "],
    ["punct", "{ "],
    ["type", "Engineer"],
    ["punct", " } "],
    ["keyword", "from "],
    ["string", '"@/types"'],
    ["punct", ";"],
  ],
  [],
  [
    ["keyword", "export const "],
    ["fn", "muhammad"],
    ["punct", ": "],
    ["type", "Engineer"],
    ["punct", " = {"],
  ],
  [["prop", "  role"], ["punct", ": "], ["string", '"Junior Software Engineer"'], ["punct", ","]],
  [["prop", "  company"], ["punct", ": "], ["string", '"Intrapreneur"'], ["punct", ","]],
  [
    ["prop", "  stack"],
    ["punct", ": ["],
    ["string", '"Next.js"'],
    ["punct", ", "],
    ["string", '"React"'],
    ["punct", ", "],
    ["string", '"TypeScript"'],
    ["punct", "],"],
  ],
  [
    ["prop", "  focus"],
    ["punct", ": ["],
    ["string", '"RBAC"'],
    ["punct", ", "],
    ["string", '"SSO"'],
    ["punct", ", "],
    ["string", '"MFA"'],
    ["punct", ", "],
    ["string", '"Keycloak"'],
    ["punct", "],"],
  ],
  [["prop", "  education"], ["punct", ": "], ["string", '"BSCS · NUML · 3.85 CGPA"'], ["punct", ","]],
  [["prop", "  openToRelocate"], ["punct", ": "], ["bool", "true"], ["punct", ","]],
  [["punct", "};"]],
];

const LINE_DELAY_START = 650;
const LINE_DELAY_STEP = 70;

export function CodeWindow({ className }: { className?: string }) {
  const cursorDelay = LINE_DELAY_START + LINES.length * LINE_DELAY_STEP;

  return (
    <figure
      aria-label="Code snippet describing Muhammad's role, stack and focus areas"
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/10 bg-code shadow-[0_30px_80px_-30px_rgb(15_15_40/0.55)] ring-1 ring-black/5",
        className,
      )}
    >
      {/* Title bar */}
      <div className="flex items-center gap-3 border-b border-white/[0.07] bg-white/[0.02] px-4 py-3">
        <div className="flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-[#ff5f57]/90" />
          <span className="size-2.5 rounded-full bg-[#febc2e]/90" />
          <span className="size-2.5 rounded-full bg-[#28c840]/90" />
        </div>
        <div className="flex items-center gap-1 font-mono text-[0.7rem]">
          <span className="rounded-md bg-white/[0.07] px-2 py-1 text-zinc-200">developer.ts</span>
          <span className="hidden px-2 py-1 text-zinc-400 sm:inline">access.ts</span>
        </div>
      </div>

      {/* Code */}
      <pre className="overflow-x-auto px-4 py-5 font-mono text-[0.72rem] leading-[1.85] sm:px-5 sm:text-[0.8rem]">
        <code>
          {LINES.map((tokens, index) => (
            <span
              key={index}
              className="motion-line flex"
              style={delay(LINE_DELAY_START + index * LINE_DELAY_STEP)}
            >
              <span aria-hidden className="mr-4 inline-block w-4 shrink-0 select-none text-right text-zinc-400/90">
                {index + 1}
              </span>
              <span className="whitespace-pre">
                {tokens.length === 0
                  ? " "
                  : tokens.map(([kind, text], tokenIndex) => (
                      <span key={tokenIndex} className={TOKEN_CLASS[kind]}>
                        {text}
                      </span>
                    ))}
                {index === LINES.length - 1 ? (
                  <span
                    aria-hidden
                    className="motion-fade ml-1 inline-block h-[1.05em] w-[0.5em] translate-y-[0.18em] bg-[#a5b4fc]"
                    style={delay(cursorDelay)}
                  >
                    <span className="motion-blink block size-full bg-[#a5b4fc]" />
                  </span>
                ) : null}
              </span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}

const ACCESS_ROWS: { role: string; cells: boolean[] }[] = [
  { role: "Admin", cells: [true, true, true] },
  { role: "Manager", cells: [true, true, false] },
  { role: "Viewer", cells: [true, false, false] },
];

/** Small decorative RBAC permission matrix — illustrates the domain, not real data. */
export function AccessMatrix({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "w-56 rounded-xl border border-border bg-surface-elevated/90 p-3.5 card-shadow backdrop-blur-xl",
        className,
      )}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="font-mono text-[0.65rem] uppercase tracking-[0.18em] text-muted">Access matrix</span>
        <span className="relative flex size-2">
          <span className="motion-pulse-ring absolute inset-0 rounded-full bg-accent-2" />
          <span className="relative size-2 rounded-full bg-accent-2" />
        </span>
      </div>
      <div className="grid grid-cols-[1fr_repeat(3,1.5rem)] items-center gap-y-2 font-mono text-[0.68rem]">
        <span />
        {["R", "W", "D"].map((perm) => (
          <span key={perm} className="text-center text-muted">
            {perm}
          </span>
        ))}
        {ACCESS_ROWS.map((row) => (
          <div key={row.role} className="contents">
            <span className="text-muted-foreground">{row.role}</span>
            {row.cells.map((allowed, i) => (
              <span
                key={i}
                className={cn(
                  "mx-auto inline-flex size-[1.1rem] items-center justify-center rounded-[0.3rem]",
                  allowed ? "bg-accent-soft text-accent" : "bg-surface-muted text-muted/60",
                )}
              >
                {allowed ? <Check className="size-3" strokeWidth={3} /> : <Minus className="size-3" />}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
