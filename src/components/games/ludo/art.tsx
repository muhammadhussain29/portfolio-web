import { COLOURS, SAFE_CELLS, TRACK_SPOTS, spotOf, type Colour } from "@/lib/games/ludo";

export const PAINT: Record<Colour, { name: string; base: string; dark: string; tint: string }> = {
  red: { name: "Red", base: "#d8413a", dark: "#8f1f1c", tint: "#f8d4d0" },
  green: { name: "Green", base: "#1f9a5a", dark: "#0f5a33", tint: "#cdebd9" },
  yellow: { name: "Yellow", base: "#eeb111", dark: "#8a5f00", tint: "#fbe9b4" },
  blue: { name: "Blue", base: "#3a6fdc", dark: "#1c3f8d", tint: "#d2dffa" },
};

/** Each colour also has its own shape, for players who can't tell the colours apart. */
function Mark({ colour }: { colour: Colour }) {
  switch (colour) {
    case "red":
      return <circle cx="12" cy="12" r="4" />;
    case "green":
      return <path d="M12 7.4 16.4 15.4H7.6Z" />;
    case "yellow":
      return <rect x="8.4" y="8.4" width="7.2" height="7.2" rx="0.8" />;
    case "blue":
      return <path d="M10.4 7.4h3.2v3h3v3.2h-3v3h-3.2v-3h-3v-3.2h3Z" />;
  }
}

export function TokenArt({ colour, className }: { colour: Colour; className?: string }) {
  const { base, dark } = PAINT[colour];
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <ellipse cx="12" cy="13.6" rx="10" ry="9.6" fill={dark} />
      <circle cx="12" cy="11.4" r="10" fill={base} stroke="#fff" strokeWidth="1.3" />
      <g fill="#fff">
        <Mark colour={colour} />
      </g>
    </svg>
  );
}

const YARDS: Record<Colour, [x: number, y: number]> = { red: [0, 0], green: [9, 0], yellow: [9, 9], blue: [0, 9] };
const STARTS = new Map(COLOURS.map((colour, index) => [index * 13, colour]));
const CENTRE: Record<Colour, string> = { red: "6,6 7.5,7.5 6,9", green: "6,6 9,6 7.5,7.5", yellow: "9,6 9,9 7.5,7.5", blue: "6,9 7.5,7.5 9,9" };
const STAR = "M0-.34.1-.11.34-.1.15.06.21.3 0 .16-.21.3-.15.06-.34-.1-.1-.11Z";

/** The empty board. The cells keep their light paint in both themes, like a real one. */
export function LudoBoard({ seats = COLOURS }: { seats?: readonly Colour[] }) {
  return (
    <svg aria-hidden viewBox="0 0 15 15" className="absolute inset-0 size-full">
      <rect width="15" height="15" fill="#fbf8f1" />
      {COLOURS.map((colour) => {
        const [x, y] = YARDS[colour];
        const { base, tint } = PAINT[colour];
        return (
          <g key={colour} opacity={seats.includes(colour) ? 1 : 0.35}>
            <rect x={x} y={y} width="6" height="6" fill={base} />
            <rect x={x + 1} y={y + 1} width="4" height="4" rx="0.7" fill="#fbf8f1" />
            {[0, 1, 2, 3].map((token) => {
              const [row, col] = spotOf(colour, -1, token);
              return <circle key={token} cx={col + 0.5} cy={row + 0.5} r="0.66" fill={tint} stroke={base} strokeWidth="0.06" />;
            })}
          </g>
        );
      })}
      {TRACK_SPOTS.map(([row, col], index) => {
        const start = STARTS.get(index);
        return (
          <g key={index}>
            <rect x={col} y={row} width="1" height="1" fill={start ? PAINT[start].base : "#fbf8f1"} stroke="#b9b1a3" strokeWidth="0.035" />
            {SAFE_CELLS.includes(index) ? <path d={STAR} transform={`translate(${col + 0.5} ${row + 0.5})`} fill={start ? "#fff" : "#a59b8a"} /> : null}
          </g>
        );
      })}
      {COLOURS.map((colour) => (
        <g key={colour} fill={PAINT[colour].base}>
          {[51, 52, 53, 54, 55].map((step) => {
            const [row, col] = spotOf(colour, step, 0);
            return <rect key={step} x={col} y={row} width="1" height="1" stroke="#fbf8f1" strokeWidth="0.035" />;
          })}
          <polygon points={CENTRE[colour]} stroke="#fbf8f1" strokeWidth="0.05" />
        </g>
      ))}
    </svg>
  );
}

const PIPS: Record<number, [number, number][]> = {
  1: [[12, 12]],
  2: [[7, 7], [17, 17]],
  3: [[7, 7], [12, 12], [17, 17]],
  4: [[7, 7], [17, 7], [7, 17], [17, 17]],
  5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]],
  6: [[7, 6.5], [17, 6.5], [7, 12], [17, 12], [7, 17.5], [17, 17.5]],
};

export function DieArt({ value, className }: { value: number; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#fffdf8" stroke="#d6cdbd" />
      {PIPS[value].map(([x, y], index) => (
        <circle key={index} cx={x} cy={y} r={value === 1 ? 3 : 2.2} fill={value === 1 ? "#d8413a" : "#26212e"} />
      ))}
    </svg>
  );
}
