import { PLAYER_LENGTH, SUNRISE_AT, VEHICLE_LENGTH, VIEW_DISTANCE, type Run } from "./engine";
import type { SceneryKind, Sprite, SpriteSet } from "./sprites";

/**
 * Draws one frame. The road is a perspective projection of a path that bends
 * and rolls with distance; the world is painted in daylight colours, darkened
 * for the time of night, and then lit again by lamps.
 */

const LANE_WIDTH = 3.6;
const ROAD_HALF = LANE_WIDTH * 1.5;
const SHOULDER = 1.5;
/** Distance from the camera to the player's front bumper. */
const PLAYER_Z = 9;
/** Where the player's car is drawn: a little closer than its bumper. */
const CAR_Z = PLAYER_Z - PLAYER_LENGTH * 0.35;
const NEAR = 3.2;
const FAR = VIEW_DISTANCE + PLAYER_Z;
const SAMPLES = 64;

export interface View {
  ctx: CanvasRenderingContext2D;
  sprites: SpriteSet;
  width: number;
  height: number;
  /** Skips screen shake and speed lines. */
  calm: boolean;
}

/* ------------------------------------------------------------ Time of day */

type RGB = readonly [number, number, number];
interface Light {
  at: number;
  top: RGB;
  middle: RGB;
  horizon: RGB;
  /** How dark the world is, 0-1. */
  night: number;
}

const LIGHTS: Light[] = [
  { at: 0, top: [44, 38, 92], middle: [142, 70, 118], horizon: [255, 150, 92], night: 0.34 },
  { at: 700, top: [16, 18, 54], middle: [44, 38, 96], horizon: [136, 74, 116], night: 0.6 },
  { at: 1500, top: [7, 9, 30], middle: [16, 21, 58], horizon: [40, 48, 98], night: 0.74 },
  { at: 3000, top: [8, 11, 36], middle: [20, 28, 72], horizon: [58, 66, 118], night: 0.7 },
  { at: 3800, top: [40, 56, 118], middle: [150, 108, 142], horizon: [255, 172, 116], night: 0.36 },
  { at: SUNRISE_AT + 200, top: [92, 142, 204], middle: [186, 196, 204], horizon: [255, 214, 150], night: 0.06 },
  { at: 7000, top: [84, 146, 212], middle: [158, 196, 220], horizon: [240, 222, 186], night: 0 },
  { at: 8600, top: [74, 84, 156], middle: [206, 128, 118], horizon: [255, 170, 98], night: 0.16 },
  { at: 9600, top: [44, 38, 92], middle: [142, 70, 118], horizon: [255, 150, 92], night: 0.34 },
];
const DAY_LENGTH = 9600;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRgb = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const css = (c: RGB, alpha = 1) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])} / ${alpha})`;

function lightAt(distance: number): Light {
  const d = distance % DAY_LENGTH;
  const next = LIGHTS.findIndex((light) => light.at > d);
  const b = LIGHTS[next];
  const a = LIGHTS[next - 1];
  const t = (d - a.at) / (b.at - a.at);
  return { at: d, top: mixRgb(a.top, b.top, t), middle: mixRgb(a.middle, b.middle, t), horizon: mixRgb(a.horizon, b.horizon, t), night: mix(a.night, b.night, t) };
}

/* -------------------------------------------------------------- Projection */

/** The motorway's centre line and height, as smooth functions of distance. */
const bend = (d: number) => 20 * Math.sin(d / 150) + 3.4 * Math.sin(d / 63);
const bendSlope = (d: number) => (20 / 150) * Math.cos(d / 150) + (3.4 / 63) * Math.cos(d / 63);
const roll = (d: number) => 2.4 * Math.sin(d / 180);
const rollSlope = (d: number) => (2.4 / 180) * Math.cos(d / 180);

interface Camera {
  d: number;
  x: number;
  height: number;
  focal: number;
  centre: number;
  horizon: number;
}

/** World metres (x from the centre line, y up, z ahead of the camera) to screen pixels. */
function project(camera: Camera, x: number, y: number, z: number) {
  const scale = camera.focal / z;
  const curve = bend(camera.d + z) - bend(camera.d) - bendSlope(camera.d) * z;
  const rise = roll(camera.d + z) - roll(camera.d) - rollSlope(camera.d) * z;
  return {
    x: camera.centre + (x - camera.x + curve) * scale,
    y: camera.horizon + (camera.height - y - rise) * scale,
    scale,
  };
}

const laneToMetres = (lane: number) => (lane - 1) * LANE_WIDTH;

/** Stable pseudo-random value for a roadside slot. */
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/* ------------------------------------------------------------------- Parts */

function drawSky(view: View, light: Light, horizon: number, camera: Camera) {
  const { ctx, width } = view;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 4);
  sky.addColorStop(0, css(light.top));
  sky.addColorStop(0.62, css(light.middle));
  sky.addColorStop(1, css(light.horizon));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizon + 40);

  const drift = bendSlope(camera.d) * width * 0.9;

  const stars = Math.max(0, (light.night - 0.42) / 0.32);
  if (stars > 0) {
    for (let i = 0; i < 90; i++) {
      const x = (((hash(i) * width * 1.4 - drift * 0.5) % (width * 1.4)) + width * 1.4) % (width * 1.4);
      const y = hash(i + 200) * horizon * 0.85;
      ctx.fillStyle = `rgb(255 250 235 / ${stars * (0.25 + hash(i + 400) * 0.7)})`;
      const size = hash(i + 600) > 0.85 ? 2 : 1.2;
      ctx.fillRect(x, y, size, size);
    }
  }

  // Moon crosses the night, sun climbs from the horizon at dawn.
  const moon = light.at > 500 && light.at < 3700 ? (light.at - 500) / 3200 : null;
  if (moon !== null) {
    const x = width * (0.16 + moon * 0.6) - drift * 0.5;
    const y = horizon * (0.62 - Math.sin(moon * Math.PI) * 0.4);
    const r = Math.max(9, horizon * 0.065);
    ctx.fillStyle = "rgb(255 244 214 / 0.1)";
    ctx.beginPath();
    ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff4d8";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (light.at > 3700) {
    const climb = Math.min(1, (light.at - 3700) / 1400) * (light.at > 7000 ? Math.max(0, 1 - (light.at - 7000) / 2300) : 1);
    const x = width * 0.56 - drift * 0.5;
    const y = horizon * (1.08 - climb * 0.62);
    const r = horizon * 0.13;
    const glow = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 4.5);
    glow.addColorStop(0, "rgb(255 226 160 / 0.75)");
    glow.addColorStop(1, "rgb(255 200 130 / 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, horizon + 30);
    ctx.fillStyle = "#fff1c9";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Low hills, sliding with the bends.
  for (const [depth, height, tone] of [
    [0.5, 0.16, 0.55],
    [0.8, 0.09, 0.8],
  ] as const) {
    ctx.fillStyle = css(mixRgb(light.horizon, [92, 72, 74], tone));
    ctx.beginPath();
    ctx.moveTo(0, horizon + 40);
    for (let x = 0; x <= width + 16; x += 16) {
      const p = (x + drift * depth) / width;
      ctx.lineTo(x, horizon + 3 - horizon * height * (0.45 + 0.3 * Math.sin(p * 5.1 + depth * 9) + 0.25 * Math.sin(p * 11.7 + depth * 4)));
    }
    ctx.lineTo(width, horizon + 40);
    ctx.fill();
  }
}

function drawRoad(view: View, camera: Camera, light: Light) {
  const { ctx, width, height } = view;
  const zs = Array.from({ length: SAMPLES }, (_, i) => NEAR * Math.pow(FAR / NEAR, i / (SAMPLES - 1)));
  const horizonY = Math.min(...zs.slice(-20).map((z) => project(camera, 0, 0, z).y));

  const ground = ctx.createLinearGradient(0, horizonY, 0, height);
  ground.addColorStop(0, css(mixRgb([201, 160, 116], light.horizon, 0.35)));
  ground.addColorStop(0.25, "rgb(190 150 106)");
  ground.addColorStop(1, "rgb(164 124 84)");
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  const ribbon = (from: number, to: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (const z of zs) {
      const p = project(camera, from, 0, z);
      ctx.lineTo(p.x, p.y);
    }
    for (const z of [...zs].reverse()) {
      const p = project(camera, to, 0, z);
      ctx.lineTo(p.x, p.y);
    }
    ctx.fill();
  };
  /** World-anchored strips repeating every `period` metres. */
  const strips = (from: number, to: number, period: number, length: number, reach: number, fill: string) => {
    ctx.fillStyle = fill;
    for (let start = Math.floor(camera.d / period) * period; start < camera.d + reach; start += period) {
      const z1 = Math.max(NEAR, start - camera.d);
      const z2 = start + length - camera.d;
      if (z2 <= NEAR) continue;
      const a = project(camera, from, 0, z1);
      const b = project(camera, to, 0, z1);
      const c = project(camera, to, 0, z2);
      const e = project(camera, from, 0, z2);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(e.x, e.y);
      ctx.fill();
    }
  };

  // Scrub on the verge gives the ground its speed.
  strips(-30, -ROAD_HALF - SHOULDER, 16, 8, 150, "rgb(120 92 58 / 0.13)");
  strips(ROAD_HALF + SHOULDER, 30, 16, 8, 150, "rgb(120 92 58 / 0.13)");

  ribbon(-ROAD_HALF - SHOULDER, ROAD_HALF + SHOULDER, "#8c7f74");
  ribbon(-ROAD_HALF, ROAD_HALF, "#565260");
  strips(-ROAD_HALF, ROAD_HALF, 24, 12, 140, "rgb(255 255 255 / 0.028)");
  for (const side of [-1, 1]) {
    ribbon(side * (ROAD_HALF - 0.32), side * (ROAD_HALF - 0.12), "#f2c230");
    strips(side * (ROAD_HALF + 0.05), side * (ROAD_HALF + 0.5), 6, 3, 130, "#f3efe2");
    strips(side * (LANE_WIDTH / 2) - 0.09, side * (LANE_WIDTH / 2) + 0.09, 12, 5, 190, "#efeadf");
  }
  return horizonY;
}

const NIGHT_TINT = "13 14 44";
const shades = new WeakMap<Sprite, { level: number; sprite: Sprite }>();

/**
 * A copy of the sprite darkened for the time of night. Tinting each sprite,
 * not the screen, keeps tall ones even where they cross the horizon. Light
 * changes slowly, so the copy is only redrawn every so often.
 */
function shade(sprite: Sprite, night: number): Sprite {
  const level = Math.round(night * 0.86 * 24) / 24;
  if (level === 0) return sprite;
  const cached = shades.get(sprite);
  if (cached?.level === level) return cached.sprite;
  const image = cached?.sprite.image ?? document.createElement("canvas");
  image.width = sprite.image.width;
  image.height = sprite.image.height;
  const ctx = image.getContext("2d");
  if (!ctx) return sprite;
  ctx.drawImage(sprite.image, 0, 0);
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = `rgb(${NIGHT_TINT} / ${level})`;
  ctx.fillRect(0, 0, image.width, image.height);
  const shaded = { ...sprite, image };
  shades.set(sprite, { level, sprite: shaded });
  return shaded;
}

function place(ctx: CanvasRenderingContext2D, sprite: Sprite, x: number, y: number, scale: number, tilt = 0) {
  const w = sprite.width * scale;
  const h = sprite.height * scale;
  if (w < 0.8) return;
  if (!tilt) {
    ctx.drawImage(sprite.image, x - w / 2, y - h, w, h);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.drawImage(sprite.image, -w / 2, -h, w, h);
  ctx.restore();
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = "rgb(20 14 26 / 0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.56, Math.max(1, w * 0.09), 0, 0, Math.PI * 2);
  ctx.fill();
}

interface Item {
  z: number;
  draw: () => void;
}

const SCENERY_EVERY = 17;

function sceneryAt(slot: number): { kind: SceneryKind; side: number; offset: number } {
  const roll = hash(slot);
  const side = hash(slot + 0.5) > 0.5 ? 1 : -1;
  if (slot % 41 === 20) return { kind: "dhaba", side, offset: 7.5 };
  if (slot % 9 === 0) return { kind: "pylon", side: 1, offset: 17 };
  if (slot % 7 === 3) return { kind: "milestone", side: -1, offset: 1.6 };
  return { kind: roll > 0.62 ? "palm" : "keekar", side, offset: 5 + hash(slot + 7) * 16 };
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  if (r < 0.6 || alpha <= 0.01) return;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, `rgb(${color} / ${alpha})`);
  gradient.addColorStop(1, `rgb(${color} / 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/* ------------------------------------------------------------------- Frame */

/** `shake` is 0-1 and fades after a crash. `clock` only drives blinking lamps and steam. */
export function drawFrame(view: View, run: Run, clock: number, shake: number): void {
  const { ctx, sprites, width, height, calm } = view;
  const light = lightAt(run.distance);
  const horizon = height * (width < height ? 0.36 : 0.38);
  const focal = Math.min(width * 0.62, height * 1.02);
  const playerX = laneToMetres(run.x);
  const camera: Camera = {
    d: run.distance,
    x: playerX * 0.62,
    focal,
    centre: width / 2,
    horizon,
    // Puts the player's wheels just above the bottom edge, or above the horn button on phones.
    height: ((height - (width < 640 ? 82 : height * 0.045) - horizon) * CAR_Z) / focal,
  };

  ctx.save();
  if (shake > 0 && !calm) ctx.translate(Math.sin(clock * 71) * shake * 9, Math.cos(clock * 57) * shake * 6);
  ctx.clearRect(-20, -20, width + 40, height + 40);

  const lamps: (() => void)[] = [];
  const far = project(camera, 0, 0, FAR);
  drawSky(view, light, far.y, camera);
  drawRoad(view, camera, light);
  // Night falls on the ground here; sprites carry their own shade.
  if (light.night > 0.01) {
    ctx.fillStyle = `rgb(${NIGHT_TINT} / ${light.night * 0.86})`;
    ctx.fillRect(-20, far.y, width + 40, height - far.y + 20);
  }

  const items: Item[] = [];

  for (let slot = Math.ceil((camera.d + NEAR) / SCENERY_EVERY); slot * SCENERY_EVERY < camera.d + FAR; slot++) {
    const z = slot * SCENERY_EVERY - camera.d;
    const scenery = sceneryAt(slot);
    const sprite = shade(sprites.scenery[scenery.kind], light.night);
    const x = scenery.side * (ROAD_HALF + SHOULDER + scenery.offset);
    items.push({
      z,
      draw: () => {
        const p = project(camera, x, 0, z);
        place(ctx, sprite, p.x, p.y, p.scale);
        if (scenery.kind === "dhaba") {
          lamps.push(() => {
            glow(ctx, p.x - p.scale * 1.2, p.y - p.scale * 1.7, p.scale * 6, "255 184 92", 0.75);
            for (let i = 0; i < 6; i++) glow(ctx, p.x + (i - 2.5) * p.scale * 1.4, p.y - p.scale * 3.7, p.scale * 0.8, "255 236 170", 0.9);
          });
        }
        if (scenery.kind === "milestone") lamps.push(() => glow(ctx, p.x, p.y - p.scale * 0.6, p.scale * 0.9, "255 236 200", Math.min(0.5, p.scale / 60)));
      },
    });
  }

  for (const vehicle of run.vehicles) {
    const z = vehicle.z + PLAYER_Z;
    if (z < NEAR || z > FAR) continue;
    const sprite = shade(sprites.vehicles[vehicle.kind][vehicle.paint], light.night);
    items.push({
      z,
      draw: () => {
        const p = project(camera, laneToMetres(vehicle.x), 0, z);
        shadow(ctx, p.x, p.y, sprite.width * p.scale);
        place(ctx, sprite, p.x, p.y, p.scale, (vehicle.lane - vehicle.x) * 0.05);
        const lampY = p.y - sprite.height * p.scale * (vehicle.kind === "bus" ? 0.24 : vehicle.kind === "truck" ? 0.13 : 0.3);
        const reach = sprite.width * p.scale * 0.42;
        lamps.push(() => {
          glow(ctx, p.x - reach, lampY, p.scale * 0.75, "255 60 40", 0.85);
          glow(ctx, p.x + reach, lampY, p.scale * 0.75, "255 60 40", 0.85);
        });
        const turning = vehicle.weave?.state === "signalling" || Math.abs(vehicle.lane - vehicle.x) > 0.05;
        if (turning && Math.floor(clock * 6) % 2 === 0) {
          const to = vehicle.weave?.state === "signalling" ? vehicle.weave.to : vehicle.lane;
          const side = Math.sign(to - vehicle.x) || 1;
          const blinkX = p.x + side * sprite.width * p.scale * 0.46;
          const blinkY = p.y - sprite.height * p.scale * 0.5;
          ctx.fillStyle = "#ffb01f";
          ctx.beginPath();
          ctx.arc(blinkX, blinkY, Math.max(2, p.scale * 0.2), 0, Math.PI * 2);
          ctx.fill();
          lamps.push(() => glow(ctx, blinkX, blinkY, Math.max(8, p.scale * 1.6), "255 176 31", 1));
        }
      },
    });
  }

  for (const chai of run.chais) {
    const z = chai.z + PLAYER_Z;
    if (z < NEAR || z > FAR) continue;
    items.push({
      z,
      draw: () => {
        const p = project(camera, laneToMetres(chai.lane), 0, z);
        shadow(ctx, p.x, p.y, p.scale * 0.8);
        const bob = calm ? 0.35 : 0.35 + Math.sin(clock * 5 + chai.id) * 0.12;
        lamps.push(() => {
          glow(ctx, p.x, p.y - p.scale * (bob + 0.6), p.scale * 1.9, "255 190 100", 0.8);
          place(ctx, sprites.chai, p.x, p.y - p.scale * bob, p.scale);
        });
      },
    });
  }

  const player = project(camera, playerX, 0, CAR_Z);
  const steering = run.lane - run.x;
  items.push({
    z: CAR_Z,
    draw: () => {
      shadow(ctx, player.x, player.y, sprites.player.width * player.scale);
      place(ctx, shade(sprites.player, light.night), player.x, player.y, player.scale, Math.max(-1, Math.min(1, steering)) * 0.09 + (run.crashed ? 0.16 : 0));
    },
  });

  items.sort((a, b) => b.z - a.z).forEach((item) => item.draw());

  const beam = Math.max(0, light.night - 0.1);
  ctx.globalCompositeOperation = "lighter";
  if (beam > 0) {
    const near = project(camera, playerX, 0, PLAYER_Z + 1.5);
    const tip = project(camera, playerX, 0, 75);
    const spread = LANE_WIDTH * 0.42;
    const gradient = ctx.createLinearGradient(0, near.y, 0, tip.y);
    gradient.addColorStop(0, `rgb(255 232 176 / ${beam * 0.13})`);
    gradient.addColorStop(1, "rgb(255 232 176 / 0)");
    ctx.fillStyle = gradient;
    // Nested cones, so the edge of the light fades instead of ending in a line.
    for (const size of [0.4, 0.6, 0.8, 1]) {
      const wide = LANE_WIDTH * 1.7 * tip.scale * size;
      const narrow = spread * near.scale * size;
      ctx.beginPath();
      ctx.moveTo(near.x - narrow, near.y);
      ctx.lineTo(tip.x - wide, tip.y);
      ctx.lineTo(tip.x + wide, tip.y);
      ctx.lineTo(near.x + narrow, near.y);
      ctx.fill();
    }
    const reach = sprites.player.width * player.scale * 0.35;
    for (const side of [-1, 1]) glow(ctx, player.x + side * reach, player.y - player.scale * 0.82, player.scale * 0.7, "255 70 50", beam);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  const lampStrength = Math.min(1, light.night * 1.7);
  if (lampStrength > 0.05) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = lampStrength;
  }
  // Farthest lamps were queued first, so nearer cups and lights end up on top.
  lamps.forEach((lamp) => lamp());
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";

  // Cups stay readable in every light.
  for (const chai of [...run.chais].sort((a, b) => b.z - a.z)) {
    const z = chai.z + PLAYER_Z;
    if (z < PLAYER_Z - 1 || z > FAR) continue;
    const blocked = run.vehicles.some((v) => v.z + VEHICLE_LENGTH[v.kind] < chai.z && v.z > 0 && Math.abs(v.x - chai.lane) < 0.5);
    if (blocked) continue;
    const p = project(camera, laneToMetres(chai.lane), 0, z);
    const bob = calm ? 0.35 : 0.35 + Math.sin(clock * 5 + chai.id) * 0.12;
    place(ctx, sprites.chai, p.x, p.y - p.scale * bob, p.scale);
  }

  if (!calm && !run.crashed) {
    const rush = Math.max(0, (run.speed - 36) / 24);
    if (rush > 0) {
      ctx.strokeStyle = `rgb(255 255 255 / ${0.16 * rush})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 14; i++) {
        const angle = hash(i + 50) * Math.PI * 2;
        const phase = (clock * 1.9 + hash(i + 90)) % 1;
        const r1 = Math.max(width, height) * (0.34 + phase * 0.4);
        const r2 = r1 + 30 + 50 * rush;
        ctx.moveTo(width / 2 + Math.cos(angle) * r1, far.y + Math.sin(angle) * r1);
        ctx.lineTo(width / 2 + Math.cos(angle) * r2, far.y + Math.sin(angle) * r2);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}
