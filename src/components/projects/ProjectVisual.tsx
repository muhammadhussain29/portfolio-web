import {
  Banknote,
  CalendarCheck,
  Check,
  CircleDollarSign,
  Droplets,
  Dumbbell,
  Eye,
  FileText,
  Gauge,
  GraduationCap,
  Navigation,
  Package,
  Plus,
  ScanLine,
  ShoppingBag,
  Sun,
  Truck,
  Wind,
} from "lucide-react";
import type { ProjectVisualKind } from "@/types";
import { cn } from "@/utils/cn";
import { cssVars, delay } from "@/utils/style";
import { LiveTimer } from "./LiveTimer";

/**
 * Abstract, illustrative motifs for each project — deliberately not mock
 * screenshots. CSS and SVG (plus one live clock), animated only when motion is allowed.
 */
export function ProjectVisual({ kind, className }: { kind: ProjectVisualKind; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "relative isolate overflow-hidden rounded-2xl border border-border bg-surface-muted",
        className,
      )}
    >
      <div className="bg-dots absolute inset-0 opacity-70" />
      <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_70%_20%,var(--accent-soft),transparent_70%)]" />
      {kind === "trade-in" && <TradeInVisual />}
      {kind === "time-tracking" && <TimeTrackingVisual />}
      {kind === "load-balancer" && <LoadBalancerVisual />}
      {kind === "marquee" && <MarqueeVisual />}
      {kind === "scroll-pin" && <ScrollPinVisual />}
      {kind === "notes" && <NotesVisual />}
      {kind === "weather" && <WeatherVisual />}
      {kind === "community" && <CommunityVisual />}
      {kind === "storefront" && <StorefrontVisual />}
      {kind === "morph" && <MorphVisual />}
      {kind === "portal" && <PortalVisual />}
      {kind === "attendance" && <AttendanceVisual />}
    </div>
  );
}

/* ------------------------------------------------------------ Nexus */

/** One loop of the scene, in seconds. Also the duration of the `lb-*` animations in globals.css. */
const LB_LOOP = 9;
const BACKEND_Y = [30, 80, 130];

const linkTo = (server: number) => `M154 80C188 80 186 ${BACKEND_Y[server]} 218 ${BACKEND_Y[server]}`;

/**
 * Which backend each request goes to, one every 0.75 s. server-2 (index 1) is down for the
 * first half of the loop, so it only gets requests that arrive after it has recovered.
 */
const REQUESTS = [0, 2, 0, 2, 0, 1, 2, 0, 1, 2, 0, 2];

function LoadBalancerVisual() {
  return (
    <div className="relative flex h-full items-center justify-center p-5">
      <svg viewBox="0 0 320 160" className="h-full max-h-56 w-full" fill="none" strokeWidth={1.5} strokeLinecap="round">
        <path d="M14 80h84" className="stroke-foreground/30" />
        <path d={linkTo(0)} className="stroke-[color-mix(in_srgb,var(--accent)_45%,var(--surface-muted))]" />
        <path d={linkTo(1)} className="stroke-border-strong" strokeDasharray="3 6" />
        <path d={linkTo(1)} className="motion-lb-recover stroke-[color-mix(in_srgb,var(--accent)_45%,var(--surface-muted))] opacity-0" />
        <path d={linkTo(2)} className="stroke-[color-mix(in_srgb,var(--accent)_45%,var(--surface-muted))]" />

        {/* Requests travel under the balancer and into a backend; three still dots without motion. */}
        {REQUESTS.map((server, i) => (
          <circle
            key={i}
            r={3.5}
            className="motion-lb-request fill-accent motion-reduce:hidden"
            style={{
              offsetPath: `path("M14 80H154${linkTo(server).slice("M154 80".length)}H232")`,
              animationDelay: `${(i * LB_LOOP) / REQUESTS.length - LB_LOOP}s`,
            }}
          />
        ))}
        {[20, 44, 68].map((x) => (
          <circle key={x} cx={x} cy={80} r={3.5} className="hidden fill-accent motion-reduce:block" />
        ))}

        {BACKEND_Y.map((y, i) => (
          <g key={y}>
            <rect x={218} y={y - 16} width={88} height={32} rx={9} className="fill-surface stroke-border" />
            <circle cx={233} cy={y} r={3.5} className={i === 1 ? "fill-[#f43f5e]" : "fill-[#10b981]"} />
            {i === 1 ? <circle cx={233} cy={y} r={3.5} className="motion-lb-recover fill-[#10b981] opacity-0" /> : null}
            <text x={244} y={y + 3.5} className="fill-muted-foreground font-mono text-[10px]" stroke="none">
              server-{i + 1}
            </text>
          </g>
        ))}
        <rect x={98} y={52} width={56} height={56} rx={16} className="fill-surface stroke-accent" />
        <path d="M112 80h10m0 0 14-12m-14 12h16m-16 0 14 12" className="stroke-accent" strokeWidth={2} />
      </svg>
    </div>
  );
}

/* ------------------------------------------------- We Think Elastic */

function ScrollPinVisual() {
  const words = ["EXPERTISE", "MOTION", "STORY", "EXPERTISE", "MOTION", "STORY"];
  return (
    <div className="relative flex h-full flex-col justify-center gap-6 py-8">
      <div className="mask-fade-x overflow-hidden">
        <div className="motion-marquee flex w-max gap-8" style={{ animationDuration: "18s" }}>
          {words.map((word, i) => (
            <span
              key={i}
              className={cn(
                "font-display text-6xl leading-none italic sm:text-7xl",
                i % 2 === 0 ? "text-foreground" : "text-transparent [-webkit-text-stroke:1px_var(--muted)]",
              )}
            >
              {word}
            </span>
          ))}
        </div>
      </div>
      <div className="mx-auto flex w-2/3 items-center gap-3">
        <span className="font-mono text-[0.6rem] uppercase tracking-widest text-muted">scroll</span>
        <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-border-strong">
          <span className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-accent" />
        </span>
        <span className="font-mono text-[0.6rem] uppercase tracking-widest text-muted">pin</span>
      </div>
      <span className="motion-float absolute top-1/4 right-[18%] size-14 rounded-full border border-accent/60 bg-accent-soft backdrop-blur-sm" />
    </div>
  );
}

/* --------------------------------------------------------- Notes app */

const NOTES = [
  { rotate: "-rotate-6", offset: "-translate-x-16 translate-y-3" },
  { rotate: "rotate-3", offset: "translate-x-14 -translate-y-2" },
  { rotate: "-rotate-1", offset: "" },
];

function NotesVisual() {
  return (
    <div className="relative flex h-full items-center justify-center">
      <span className="absolute top-6 left-6 font-display text-5xl text-foreground/[0.07] italic sm:text-6xl">Docs…</span>
      {NOTES.map((note, i) => (
        <div
          key={i}
          className={cn(
            "motion-float absolute w-40 rounded-xl border border-border bg-surface p-4 card-shadow sm:w-44",
            note.rotate,
            note.offset,
          )}
          style={delay(i * 500)}
        >
          <div className="h-2 w-2/3 rounded-full bg-foreground/70" />
          <div className="mt-3 space-y-1.5">
            <div className="h-1.5 rounded-full bg-foreground/15" />
            <div className="h-1.5 w-5/6 rounded-full bg-foreground/15" />
            <div className="h-1.5 w-3/5 rounded-full bg-foreground/15" />
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="font-mono text-[0.55rem] text-muted">DD-Mon-YYYY</span>
            <span className="h-1.5 w-6 rounded-full bg-accent/60" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------- WeatherWise */

const FORECAST = [62, 74, 58, 80, 70, 52, 66];

function WeatherVisual() {
  return (
    <div className="relative flex h-full flex-col justify-center gap-6 p-6 sm:p-8">
      <div className="flex items-center gap-4">
        <span className="motion-float relative inline-flex size-16 items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-[#fbbf24]/25 blur-md" />
          <Sun className="relative size-12 text-[#f59e0b]" strokeWidth={1.5} />
        </span>
        <div className="space-y-2">
          <div className="h-2.5 w-28 rounded-full bg-foreground/70" />
          <div className="h-2 w-20 rounded-full bg-foreground/20" />
        </div>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-[0.6rem] text-muted card-shadow">
          <Navigation className="size-3 text-accent" />
          GEOLOCATION
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {[Droplets, Eye, Gauge, Wind].map((Icon, i) => (
          <span key={i} className="flex items-center justify-center rounded-lg border border-border bg-surface py-2.5 card-shadow">
            <Icon className="size-4 text-accent" />
          </span>
        ))}
      </div>
      <div className="flex h-16 items-end gap-1.5">
        {FORECAST.map((height, i) => (
          <span
            key={i}
            className="motion-rise flex-1 rounded-t-md bg-gradient-to-t from-accent/30 to-accent/80"
            style={{ height: `${height}%`, ...delay(i * 60) }}
          />
        ))}
      </div>
    </div>
  );
}

/* ----------------------------------------------------- TechSociety */

const COUNTDOWN = [
  { value: "13", label: "Days" },
  { value: "23", label: "Hours" },
  { value: "59", label: "Min" },
];

function CommunityVisual() {
  return (
    <div className="relative flex h-full items-center justify-center p-6">
      <div className="w-full max-w-xs rounded-xl border border-border bg-surface p-4 card-shadow">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <CalendarCheck className="size-4" />
          </span>
          <div className="flex-1 space-y-1.5">
            <div className="h-2 w-2/3 rounded-full bg-foreground/70" />
            <div className="h-1.5 w-1/3 rounded-full bg-foreground/20" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {COUNTDOWN.map((unit, i) => (
            <span
              key={unit.label}
              className="motion-rise flex flex-col items-center rounded-lg bg-gradient-to-br from-[#231f7e] to-[#12104a] py-2.5 text-white"
              style={delay(i * 90)}
            >
              <span className="text-lg leading-none font-semibold tabular-nums">{unit.value}</span>
              <span className="mt-1 text-[0.6rem] text-white/75">{unit.label}</span>
            </span>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex -space-x-2">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="size-6 rounded-full border-2 border-surface bg-foreground/20" />
            ))}
          </div>
          <span className="h-5 w-16 rounded-full bg-[#2dd4cf]/70" />
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- FitSync */

/** Membership tiers as documented in the README. */
const TIERS = [
  { name: "Basic", price: "$29" },
  { name: "Standard", price: "$49" },
  { name: "Premium", price: "$79" },
];

function StorefrontVisual() {
  return (
    <div className="relative flex h-full items-center justify-center gap-3 p-6">
      {TIERS.map((tier, i) => (
        <div
          key={tier.name}
          className={cn(
            "motion-float flex w-24 flex-col items-center rounded-xl border bg-surface px-3 py-5 card-shadow sm:w-28",
            i === 1 ? "-translate-y-3 border-[#ef4444]/50" : "border-border",
          )}
          style={delay(i * 400)}
        >
          {i === 1 ? <Dumbbell className="mb-2 size-4 text-[#ef4444]" /> : <span className="mb-2 size-4" />}
          <span className="font-mono text-[0.6rem] uppercase tracking-widest text-muted">{tier.name}</span>
          <span className="mt-1 text-xl font-semibold tracking-tight text-foreground">{tier.price}</span>
          <span className="font-mono text-[0.55rem] text-muted">/mo</span>
          <div className="mt-3 w-full space-y-1.5">
            <div className="h-1 rounded-full bg-foreground/15" />
            <div className="h-1 w-4/5 rounded-full bg-foreground/15" />
          </div>
          <span
            className={cn(
              "mt-4 h-5 w-full rounded-full",
              i === 1 ? "bg-gradient-to-r from-[#ef4444] to-[#f97316]" : "bg-foreground/10",
            )}
          />
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------ FashionVista */

function MorphVisual() {
  return (
    <div className="relative flex h-full items-center justify-center">
      <div className="motion-morph size-44 rounded-[42%_58%_63%_37%/41%_44%_56%_59%] bg-gradient-to-br from-[#f472b6] via-[#c084fc] to-accent opacity-80 sm:size-52" />
      <ShoppingBag className="absolute size-10 text-white/90" strokeWidth={1.5} />
      <div className="absolute bottom-6 flex gap-2">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn("h-1.5 rounded-full transition-all", i === 0 ? "w-6 bg-foreground/70" : "w-1.5 bg-foreground/25")}
          />
        ))}
      </div>
      <span className="motion-float absolute top-8 right-8 rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-[0.6rem] text-muted card-shadow">
        useGSAP
      </span>
    </div>
  );
}

/* ------------------------------------------------ Student portal */

function PortalVisual() {
  return (
    <div className="relative flex h-full items-center justify-center p-6">
      <div className="w-full max-w-xs rounded-xl border border-border bg-surface p-4 card-shadow">
        <div className="flex items-center gap-3 border-b border-border pb-3">
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-accent-soft text-accent">
            <GraduationCap className="size-4" />
          </span>
          <div className="flex-1 space-y-1.5">
            <div className="h-2 w-2/3 rounded-full bg-foreground/70" />
            <div className="h-1.5 w-1/3 rounded-full bg-foreground/20" />
          </div>
          <span className="rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-[0.55rem] text-accent">AJAX</span>
        </div>
        <div className="mt-3 space-y-2">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="flex items-center gap-2">
              <span className="h-1.5 w-10 rounded-full bg-foreground/25" />
              <span className="h-1.5 flex-1 rounded-full bg-foreground/12" />
              <span
                className={cn(
                  "inline-flex size-4 items-center justify-center rounded",
                  row === 3 ? "bg-surface-muted text-muted" : "bg-accent-soft text-accent",
                )}
              >
                {row === 3 ? <Plus className="size-3" /> : <Check className="size-3" strokeWidth={3} />}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------- Attendance system */

const ATTENDANCE: boolean[][] = [
  [true, true, false, true, true],
  [true, true, true, true, false],
  [false, true, true, true, true],
  [true, true, true, false, true],
];

function AttendanceVisual() {
  return (
    <div className="relative flex h-full items-center justify-center p-6">
      <div className="rounded-xl border border-border bg-surface p-4 card-shadow">
        <div className="mb-3 flex items-center justify-between gap-6">
          <span className="inline-flex items-center gap-1.5 font-mono text-[0.6rem] uppercase tracking-widest text-muted">
            <CalendarCheck className="size-3.5 text-accent" />
            Slots 1–5
          </span>
          <span className="h-1.5 w-12 rounded-full bg-accent/50" />
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {ATTENDANCE.flatMap((row, r) =>
            row.map((present, c) => (
              <span
                key={`${r}-${c}`}
                className={cn(
                  "motion-rise inline-flex size-8 items-center justify-center rounded-md font-mono text-[0.6rem] font-semibold",
                  present ? "bg-accent-soft text-accent" : "bg-surface-muted text-muted",
                )}
                style={delay((r * 5 + c) * 30)}
              >
                {present ? "P" : "A"}
              </span>
            )),
          )}
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- Game-Swap */

const BARCODE = [3, 1, 2, 1, 1, 3, 2, 1, 3, 1, 1, 2, 3, 1, 2, 2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1];

const PIPELINE = [
  { icon: ScanLine, label: "Scan" },
  { icon: CircleDollarSign, label: "Value" },
  { icon: Package, label: "Pack" },
  { icon: Truck, label: "Ship" },
  { icon: Banknote, label: "Payout" },
];

function TradeInVisual() {
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-8 p-6 sm:p-10">
      {/* Barcode + scan line */}
      <div className="relative rounded-xl border border-border bg-surface px-6 py-5 card-shadow">
        <div className="flex h-20 items-stretch gap-[3px]">
          {BARCODE.map((width, i) => (
            <span key={i} className="rounded-[1px] bg-foreground/85" style={{ width: `${width * 2}px` }} />
          ))}
        </div>
        <div
          className="motion-scan absolute inset-x-3 top-4 h-0.5 rounded-full bg-accent shadow-[0_0_18px_2px_var(--accent)]"
          style={cssVars({ "--scan-distance": "4.6rem" })}
        />
        <p className="mt-3 text-center font-mono text-[0.65rem] tracking-[0.3em] text-muted">UPC · SCANDIT</p>
      </div>

      {/* Pipeline */}
      <ol className="flex w-full max-w-md items-center justify-between">
        {PIPELINE.map(({ icon: Icon, label }, i) => (
          <li key={label} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-2">
              <span
                className="motion-float inline-flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-accent card-shadow"
                style={delay(i * 300)}
              >
                <Icon className="size-[1.05rem]" />
              </span>
              <span className="font-mono text-[0.62rem] uppercase tracking-wider text-muted">{label}</span>
            </div>
            {i < PIPELINE.length - 1 ? (
              <span className="mx-1 mb-6 h-px flex-1 bg-gradient-to-r from-border-strong via-accent/50 to-border-strong" />
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

/* -------------------------------------------------------- ChronoTrack */

const BARS = [42, 68, 55, 82, 61, 30, 18];
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

function TimeTrackingVisual() {
  return (
    <div className="relative grid h-full grid-cols-[auto_1fr] items-center gap-5 p-6 sm:gap-7 sm:p-8">
      <LiveTimer />

      {/* Weekly bars */}
      <div className="flex h-full flex-col justify-center gap-3">
        <div className="flex h-24 items-end gap-1.5 sm:h-28">
          {BARS.map((height, i) => (
            <span
              key={i}
              className={cn(
                "motion-rise flex-1 rounded-t-md",
                i === 3 ? "bg-accent" : "bg-foreground/15",
              )}
              style={{ height: `${height}%`, ...delay(i * 60) }}
            />
          ))}
        </div>
        <div className="flex gap-1.5">
          {DAYS.map((day, i) => (
            <span key={i} className="flex-1 text-center font-mono text-[0.6rem] text-muted">
              {day}
            </span>
          ))}
        </div>
      </div>

      {/* Invoice chip */}
      <div className="col-span-2 flex items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-2.5 card-shadow">
        <span className="inline-flex items-center gap-2 font-mono text-[0.68rem] text-muted-foreground">
          <FileText className="size-3.5 text-accent" />
          INV-YYYYMMDD.pdf
        </span>
        <span className="rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[0.6rem] font-medium text-accent">
          PAID PLAN
        </span>
      </div>
    </div>
  );
}

/* --------------------------------------------------- Solana-inspired */

const MARQUEE_TILES = [
  "from-[#9945ff] to-[#14f195]",
  "from-[#14f195] to-[#00c2ff]",
  "from-[#00c2ff] to-[#9945ff]",
  "from-[#9945ff] to-[#ff6bcb]",
  "from-[#14f195] to-[#9945ff]",
];

function MarqueeVisual() {
  const tiles = [...MARQUEE_TILES, ...MARQUEE_TILES];

  return (
    <div className="motion-marquee-pause relative flex h-full flex-col justify-center gap-3 py-8">
      {[0, 1].map((row) => (
        <div key={row} className="mask-fade-x overflow-hidden">
          <div
            className="motion-marquee flex w-max gap-3"
            style={row === 1 ? { animationDirection: "reverse", animationDuration: "28s" } : undefined}
          >
            {tiles.map((gradient, i) => (
              <span
                key={`${row}-${i}`}
                className={cn(
                  "h-16 shrink-0 rounded-xl bg-gradient-to-br opacity-90 sm:h-20",
                  (i + row) % 3 === 0 ? "w-36 sm:w-44" : "w-24 sm:w-28",
                  gradient,
                )}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
