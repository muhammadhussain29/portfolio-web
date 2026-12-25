import type { VehicleKind } from "./engine";

/**
 * Everything on the road, drawn once to off-screen canvases and scaled from
 * there. Trucks borrow from Sindhi and Punjabi truck art: a carved crown,
 * scalloped borders, a painted medallion and a row of chains on the bumper.
 */

export interface Sprite {
  image: HTMLCanvasElement;
  /** Real-world size in metres. */
  width: number;
  height: number;
  /** The body behind the painted face, so vehicles have length. */
  solids?: Solid[];
}

/** A box in metres: `from` and `to` run forward from the rear, `half` is half its width. */
export interface Solid {
  half: number;
  bottom: number;
  top: number;
  from: number;
  to: number;
  side: string;
  roof?: string;
}

const PX_PER_METRE = 90;

function draw(width: number, height: number, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): Sprite {
  const image = document.createElement("canvas");
  image.width = Math.round(width * PX_PER_METRE);
  image.height = Math.round(height * PX_PER_METRE);
  const ctx = image.getContext("2d");
  if (ctx) paint(ctx, image.width, image.height);
  return { image, width, height };
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function wheels(ctx: CanvasRenderingContext2D, w: number, h: number, size: number) {
  box(ctx, w * 0.08, h - size, w * 0.17, size, size * 0.2, "#15131a");
  box(ctx, w * 0.75, h - size, w * 0.17, size, size * 0.2, "#15131a");
}

const wheelSolids = (half: number, size: number, ...at: number[]): Solid[] =>
  at.map((from) => ({ half, bottom: 0, top: size, from, to: from + size * 1.5, side: "#15131a" }));

/** A row of half-circles, the most recognisable edge in truck art. */
function scallops(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, count: number, colors: string[]) {
  const r = w / count / 2;
  for (let i = 0; i < count; i++) dot(ctx, x + r + i * r * 2, y, r, colors[i % colors.length]);
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, heart: string) {
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    dot(ctx, x + Math.cos(angle) * r * 0.62, y + Math.sin(angle) * r * 0.62, r * 0.36, petal);
  }
  dot(ctx, x, y, r * 0.4, heart);
}

const TRUCK_PAINT = [
  { body: "#c8321f", trim: "#f5b81c", panel: "#0f6e6a", petal: "#fff1cf", heart: "#e0457b" },
  { body: "#0c7a75", trim: "#ffcf3f", panel: "#a81f4a", petal: "#ffe3ec", heart: "#f08a1d" },
  { body: "#e08a16", trim: "#fdf0c8", panel: "#1f3f98", petal: "#ffd7e2", heart: "#c8321f" },
];

function truck(variant: number): Sprite {
  const c = TRUCK_PAINT[variant % TRUCK_PAINT.length];
  const solids: Solid[] = [
    { half: 1.12, bottom: 0.45, top: 2.9, from: 6.6, to: 9, side: c.panel, roof: c.trim },
    { half: 1.13, bottom: 1.8, top: 2.5, from: 7.2, to: 8.6, side: "#26303f" },
    ...wheelSolids(1.2, 0.55, 0.9, 2.1, 7.2),
    { half: 1.25, bottom: 0.5, top: 3, from: 0, to: 6.4, side: c.body, roof: "#6d5a45" },
    { half: 1.26, bottom: 2.72, top: 3, from: 0, to: 6.4, side: c.trim },
    { half: 1.26, bottom: 1.45, top: 1.75, from: 0.2, to: 6.2, side: c.panel },
    { half: 1.26, bottom: 0.5, top: 0.72, from: 0, to: 6.4, side: c.trim },
  ];
  const sprite = draw(2.6, 3.7, (ctx, w, h) => {
    wheels(ctx, w, h, h * 0.13);
    // Crown over the cab
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.moveTo(w * 0.04, h * 0.2);
    ctx.quadraticCurveTo(w * 0.14, h * 0.05, w * 0.3, h * 0.08);
    ctx.quadraticCurveTo(w * 0.42, h * 0.08, w * 0.5, 0);
    ctx.quadraticCurveTo(w * 0.58, h * 0.08, w * 0.7, h * 0.08);
    ctx.quadraticCurveTo(w * 0.86, h * 0.05, w * 0.96, h * 0.2);
    ctx.closePath();
    ctx.fill();
    flower(ctx, w * 0.5, h * 0.115, w * 0.07, c.petal, c.heart);
    dot(ctx, w * 0.24, h * 0.145, w * 0.035, c.panel);
    dot(ctx, w * 0.76, h * 0.145, w * 0.035, c.panel);
    // Tailgate
    box(ctx, w * 0.02, h * 0.18, w * 0.96, h * 0.67, w * 0.03, c.body);
    box(ctx, w * 0.07, h * 0.215, w * 0.86, h * 0.6, w * 0.02, c.trim);
    box(ctx, w * 0.09, h * 0.227, w * 0.82, h * 0.576, w * 0.015, c.body);
    scallops(ctx, w * 0.09, h * 0.235, w * 0.82, 11, [c.petal, c.trim]);
    // Two upper panels with eyes: they watch the road behind
    for (const x of [0.13, 0.53]) {
      box(ctx, w * x, h * 0.275, w * 0.34, h * 0.13, w * 0.02, c.panel);
      ctx.fillStyle = "#fffdf5";
      ctx.beginPath();
      ctx.ellipse(w * (x + 0.17), h * 0.34, w * 0.11, h * 0.032, 0, 0, Math.PI * 2);
      ctx.fill();
      dot(ctx, w * (x + 0.17), h * 0.34, w * 0.042, "#1c1420");
      dot(ctx, w * (x + 0.182), h * 0.333, w * 0.013, "#fffdf5");
    }
    // Medallion
    dot(ctx, w * 0.5, h * 0.575, w * 0.225, c.trim);
    dot(ctx, w * 0.5, h * 0.575, w * 0.2, c.panel);
    flower(ctx, w * 0.5, h * 0.575, w * 0.155, c.petal, c.heart);
    for (const x of [0.17, 0.83]) {
      flower(ctx, w * x, h * 0.49, w * 0.055, c.petal, c.trim);
      flower(ctx, w * x, h * 0.66, w * 0.055, c.trim, c.heart);
    }
    scallops(ctx, w * 0.09, h * 0.785, w * 0.82, 11, [c.trim, c.petal]);
    // Bumper, chains, lamps
    box(ctx, 0, h * 0.84, w, h * 0.055, w * 0.02, "#2a2430");
    ctx.strokeStyle = "#cfc7bb";
    ctx.lineWidth = Math.max(2, w * 0.009);
    for (let i = 0; i < 13; i++) {
      const x = w * (0.1 + i * 0.0667);
      ctx.beginPath();
      ctx.moveTo(x, h * 0.89);
      ctx.lineTo(x, h * (0.93 + (i % 2) * 0.015));
      ctx.stroke();
    }
    dot(ctx, w * 0.09, h * 0.867, w * 0.035, "#ff4a36");
    dot(ctx, w * 0.91, h * 0.867, w * 0.035, "#ff4a36");
  });
  return { ...sprite, solids };
}

function bus(variant: number): Sprite {
  const [body, stripe] = [
    ["#e9e4d8", "#c8321f"],
    ["#f0d9a0", "#0c7a75"],
    ["#d9e6ea", "#1f3f98"],
  ][variant % 3];
  const solids: Solid[] = [
    ...wheelSolids(1.2, 0.55, 1.6, 7.6),
    { half: 1.25, bottom: 0.4, top: 3.08, from: 0, to: 10, side: body, roof: "#cfc8b8" },
    { half: 1.26, bottom: 1.95, top: 2.75, from: 0.5, to: 9.7, side: "#26303f" },
    { half: 1.26, bottom: 1.42, top: 1.68, from: 0, to: 10, side: stripe },
    { half: 0.95, bottom: 3.08, top: 3.3, from: 0.3, to: 5, side: "#574736", roof: "#6d5a45" },
  ];
  const sprite = draw(2.6, 3.3, (ctx, w, h) => {
    wheels(ctx, w, h, h * 0.13);
    box(ctx, w * 0.12, 0, w * 0.76, h * 0.1, w * 0.03, "#6d5a45"); // luggage on the roof
    box(ctx, w * 0.02, h * 0.06, w * 0.96, h * 0.84, w * 0.07, body);
    box(ctx, w * 0.1, h * 0.14, w * 0.8, h * 0.28, w * 0.04, "#26303f");
    ctx.fillStyle = "rgb(255 255 255 / 0.14)";
    ctx.fillRect(w * 0.16, h * 0.15, w * 0.1, h * 0.26);
    ctx.fillStyle = stripe;
    ctx.fillRect(w * 0.02, h * 0.49, w * 0.96, h * 0.07);
    ctx.fillRect(w * 0.02, h * 0.585, w * 0.96, h * 0.02);
    scallops(ctx, w * 0.06, h * 0.66, w * 0.88, 12, [stripe, "#f5b81c"]);
    box(ctx, w * 0.36, h * 0.74, w * 0.28, h * 0.07, w * 0.01, "#f5b81c"); // blank plate
    box(ctx, w * 0.06, h * 0.72, w * 0.12, h * 0.09, w * 0.02, "#ff4a36");
    box(ctx, w * 0.82, h * 0.72, w * 0.12, h * 0.09, w * 0.02, "#ff4a36");
    box(ctx, 0, h * 0.86, w, h * 0.05, w * 0.02, "#2a2430");
  });
  return { ...sprite, solids };
}

function rickshaw(variant: number): Sprite {
  const body = ["#157a4a", "#1f5fa8", "#b9302a"][variant % 3];
  const solids: Solid[] = [
    ...wheelSolids(0.7, 0.35, 0.3, 2.3),
    { half: 0.72, bottom: 0.24, top: 0.97, from: 0, to: 2.9, side: body, roof: body },
    { half: 0.6, bottom: 0.97, top: 1.82, from: 0, to: 2.1, side: "#d9a91f", roof: "#f2c230" },
  ];
  const sprite = draw(1.55, 1.95, (ctx, w, h) => {
    wheels(ctx, w, h, h * 0.18);
    ctx.fillStyle = "#f2c230"; // canvas hood
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * 0.5);
    ctx.quadraticCurveTo(w * 0.08, h * 0.02, w * 0.5, h * 0.02);
    ctx.quadraticCurveTo(w * 0.92, h * 0.02, w * 0.94, h * 0.5);
    ctx.closePath();
    ctx.fill();
    box(ctx, w * 0.24, h * 0.16, w * 0.52, h * 0.2, w * 0.07, "#28313d");
    scallops(ctx, w * 0.08, h * 0.49, w * 0.84, 9, ["#fdf0c8", "#e0457b"]);
    box(ctx, w * 0.03, h * 0.5, w * 0.94, h * 0.38, w * 0.08, body);
    flower(ctx, w * 0.5, h * 0.68, w * 0.13, "#fdf0c8", "#f5b81c");
    dot(ctx, w * 0.14, h * 0.74, w * 0.065, "#ff4a36");
    dot(ctx, w * 0.86, h * 0.74, w * 0.065, "#ff4a36");
  });
  return { ...sprite, solids };
}

function car(body: string, shade: string, lamp: string, length = 4): Sprite {
  const solids: Solid[] = [
    ...wheelSolids(0.82, 0.34, length * 0.12, length * 0.72),
    { half: 0.84, bottom: 0.21, top: 0.9, from: 0, to: length, side: shade, roof: body },
    { half: 0.56, bottom: 0.9, top: 1.36, from: 0, to: length * 0.62, side: "#1d2433", roof: shade },
  ];
  const sprite = draw(1.8, 1.5, (ctx, w, h) => {
    wheels(ctx, w, h, h * 0.24);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(w * 0.12, h * 0.46);
    ctx.lineTo(w * 0.23, h * 0.08);
    ctx.quadraticCurveTo(w * 0.5, h * -0.02, w * 0.77, h * 0.08);
    ctx.lineTo(w * 0.88, h * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1d2433";
    ctx.beginPath();
    ctx.moveTo(w * 0.2, h * 0.42);
    ctx.lineTo(w * 0.28, h * 0.14);
    ctx.quadraticCurveTo(w * 0.5, h * 0.09, w * 0.72, h * 0.14);
    ctx.lineTo(w * 0.8, h * 0.42);
    ctx.closePath();
    ctx.fill();
    box(ctx, w * 0.03, h * 0.4, w * 0.94, h * 0.45, w * 0.08, body);
    box(ctx, w * 0.03, h * 0.7, w * 0.94, h * 0.16, w * 0.05, shade);
    box(ctx, w * 0.36, h * 0.55, w * 0.28, h * 0.11, w * 0.01, "#f3efe2");
    box(ctx, w * 0.06, h * 0.5, w * 0.17, h * 0.12, w * 0.03, lamp);
    box(ctx, w * 0.77, h * 0.5, w * 0.17, h * 0.12, w * 0.03, lamp);
  });
  return { ...sprite, solids };
}

function chaiCup(): Sprite {
  return draw(1.1, 1.3, (ctx, w, h) => {
    ctx.strokeStyle = "rgb(255 255 255 / 0.7)";
    ctx.lineWidth = w * 0.05;
    ctx.lineCap = "round";
    for (const x of [0.36, 0.5, 0.64]) {
      ctx.beginPath();
      ctx.moveTo(w * x, h * 0.28);
      ctx.bezierCurveTo(w * (x - 0.08), h * 0.2, w * (x + 0.08), h * 0.12, w * x, h * 0.03);
      ctx.stroke();
    }
    ctx.fillStyle = "rgb(255 255 255 / 0.9)"; // glass
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.33);
    ctx.lineTo(w * 0.84, h * 0.33);
    ctx.lineTo(w * 0.72, h * 0.97);
    ctx.lineTo(w * 0.28, h * 0.97);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c97a35";
    ctx.beginPath();
    ctx.moveTo(w * 0.215, h * 0.42);
    ctx.lineTo(w * 0.785, h * 0.42);
    ctx.lineTo(w * 0.68, h * 0.91);
    ctx.lineTo(w * 0.32, h * 0.91);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e6a765";
    ctx.fillRect(w * 0.215, h * 0.42, w * 0.57, h * 0.06);
  });
}

function keekar(): Sprite {
  return draw(6, 5.4, (ctx, w, h) => {
    ctx.strokeStyle = "#4b3a2b";
    ctx.lineCap = "round";
    ctx.lineWidth = w * 0.035;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h);
    ctx.quadraticCurveTo(w * 0.47, h * 0.7, w * 0.52, h * 0.5);
    ctx.moveTo(w * 0.5, h * 0.68);
    ctx.lineTo(w * 0.3, h * 0.42);
    ctx.moveTo(w * 0.51, h * 0.6);
    ctx.lineTo(w * 0.72, h * 0.36);
    ctx.stroke();
    // Flat, spreading canopy
    for (const [x, y, rx, ry, tone] of [
      [0.3, 0.36, 0.26, 0.13, "#4f6136"],
      [0.7, 0.33, 0.28, 0.14, "#4a5c33"],
      [0.5, 0.22, 0.34, 0.16, "#5c7040"],
      [0.44, 0.17, 0.2, 0.08, "#6d824c"],
    ] as const) {
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.ellipse(w * x, h * y, w * rx, h * ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function palm(): Sprite {
  return draw(5, 8, (ctx, w, h) => {
    ctx.strokeStyle = "#6b5238";
    ctx.lineWidth = w * 0.06;
    ctx.beginPath();
    ctx.moveTo(w * 0.46, h);
    ctx.quadraticCurveTo(w * 0.5, h * 0.6, w * 0.5, h * 0.26);
    ctx.stroke();
    ctx.lineCap = "round";
    ctx.lineWidth = w * 0.045;
    for (let i = 0; i < 11; i++) {
      const angle = Math.PI + (i / 10) * Math.PI;
      const reach = w * 0.45;
      ctx.strokeStyle = i % 2 ? "#4d6b34" : "#5f7f40";
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.26);
      ctx.quadraticCurveTo(
        w * 0.5 + Math.cos(angle) * reach * 0.7,
        h * 0.26 + Math.sin(angle) * reach * 0.8,
        w * 0.5 + Math.cos(angle) * reach,
        h * 0.26 + Math.sin(angle) * reach * 0.35 + h * 0.08,
      );
      ctx.stroke();
    }
    for (const x of [0.44, 0.56]) dot(ctx, w * x, h * 0.31, w * 0.05, "#b4682a");
  });
}

function pylon(): Sprite {
  return draw(7, 17, (ctx, w, h) => {
    ctx.strokeStyle = "#77717c";
    ctx.lineWidth = w * 0.022;
    ctx.beginPath();
    ctx.moveTo(w * 0.2, h);
    ctx.lineTo(w * 0.44, h * 0.28);
    ctx.lineTo(w * 0.5, 0);
    ctx.lineTo(w * 0.56, h * 0.28);
    ctx.lineTo(w * 0.8, h);
    for (let i = 0; i < 5; i++) {
      const y1 = h * (1 - i * 0.144);
      const y2 = h * (1 - (i + 1) * 0.144);
      const x1 = 0.2 + i * 0.048;
      const x2 = 0.2 + (i + 1) * 0.048;
      ctx.moveTo(w * x1, y1);
      ctx.lineTo(w * (1 - x2), y2);
      ctx.moveTo(w * (1 - x1), y1);
      ctx.lineTo(w * x2, y2);
    }
    for (const y of [0.12, 0.2, 0.28]) {
      ctx.moveTo(w * 0.06, h * y);
      ctx.lineTo(w * 0.94, h * y);
    }
    ctx.stroke();
  });
}

function milestone(): Sprite {
  return draw(0.8, 1.1, (ctx, w, h) => {
    box(ctx, 0, 0, w, h, w * 0.45, "#f3efe2");
    ctx.fillStyle = "#f2c230";
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h * 0.42, [w * 0.45, w * 0.45, 0, 0]);
    ctx.fill();
  });
}

/** Roadside tea stall with a string of bulbs. */
function dhaba(): Sprite {
  return draw(9, 4.4, (ctx, w, h) => {
    box(ctx, w * 0.06, h * 0.34, w * 0.88, h * 0.66, 0, "#8d5a3a");
    ctx.fillStyle = "#ffcf74";
    ctx.fillRect(w * 0.12, h * 0.46, w * 0.5, h * 0.36);
    ctx.fillStyle = "#5b3524";
    ctx.fillRect(w * 0.12, h * 0.76, w * 0.5, h * 0.06);
    box(ctx, w * 0.7, h * 0.48, w * 0.16, h * 0.52, 0, "#0c7a75");
    for (let i = 0; i < 3; i++) box(ctx, w * (0.18 + i * 0.14), h * 0.62, w * 0.07, h * 0.14, w * 0.01, "#c8bba4");
    const stripes = 12;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? "#fdf0c8" : "#c8321f";
      ctx.fillRect(w * (0.02 + (i * 0.96) / stripes), h * 0.2, (w * 0.96) / stripes + 1, h * 0.17);
    }
    scallops(ctx, w * 0.02, h * 0.37, w * 0.96, stripes, ["#c8321f", "#fdf0c8"]);
    for (let i = 0; i < 12; i++) dot(ctx, w * (0.06 + i * 0.08), h * (0.1 + Math.sin((i / 11) * Math.PI) * 0.06), w * 0.012, "#fff3c4");
  });
}

export type SceneryKind = "keekar" | "palm" | "pylon" | "milestone" | "dhaba";

export interface SpriteSet {
  vehicles: Record<VehicleKind, Sprite[]>;
  player: Sprite;
  chai: Sprite;
  scenery: Record<SceneryKind, Sprite>;
}

export function createSprites(): SpriteSet {
  return {
    vehicles: {
      truck: [0, 1, 2].map(truck),
      bus: [0, 1, 2].map(bus),
      rickshaw: [0, 1, 2].map(rickshaw),
      car: [car("#b9bcc4", "#8e929c", "#ff4a36"), car("#7d2433", "#5a1824", "#ff5a46"), car("#3f5a4a", "#2c4034", "#ff4a36")],
    },
    player: car("#6d73ff", "#4a45d6", "#ff6a5a", 1.6),
    chai: chaiCup(),
    scenery: { keekar: keekar(), palm: palm(), pylon: pylon(), milestone: milestone(), dhaba: dhaba() },
  };
}
