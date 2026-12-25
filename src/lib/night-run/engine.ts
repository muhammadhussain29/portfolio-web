/**
 * M9 Night Run: game rules without any drawing, input or timing code.
 *
 * Distances are metres, times are seconds, and lateral positions are lane
 * units (0, 1, 2 are lane centres). `step` mutates the run in place because it
 * is called every frame; randomness is injected, so runs can be replayed and
 * tested headlessly.
 */

export const LANES = 3;
/** How far ahead traffic exists. */
export const VIEW_DISTANCE = 260;
/** Everyone else drives at one speed, so gaps between rows never close up. */
export const TRAFFIC_SPEED = 17;
export const PLAYER_LENGTH = 4;
/** Steering eases in and out: top sideways speed, how hard it aims for the lane, how fast it responds. */
const STEER_SPEED = 8.5;
const STEER_AIM = 17;
const STEER_RESPONSE = 42;
/** Overlap below this many lanes counts as contact; forgiving on purpose. */
const HIT_WIDTH = 0.58;
export const MAX_HORNS = 3;
const COMBO_SECONDS = 4.5;
export const MAX_COMBO = 9;
/** A pass counts as close if you left the lane this long before contact, or less. */
const CLOSE_CALL_SECONDS = 0.5;
/** Distance at which the sun comes up. */
export const SUNRISE_AT = 4200;

export type VehicleKind = "truck" | "bus" | "rickshaw" | "car";

export const VEHICLE_LENGTH: Record<VehicleKind, number> = { truck: 9, bus: 10, rickshaw: 3, car: 4 };

export interface Vehicle {
  id: number;
  row: number;
  kind: VehicleKind;
  /** Paint variant, 0-2. */
  paint: number;
  /** Lane it is heading for, and where it is now. */
  lane: number;
  x: number;
  /** Rear bumper, metres ahead of the player's front bumper. Negative once passed. */
  z: number;
  weave: null | { to: number; state: "waiting" | "signalling" | "done" };
  /** Seconds since the player was last in line with it. */
  alignedAgo: number;
  passed: boolean;
}

export interface Chai {
  id: number;
  lane: number;
  z: number;
}

export interface Run {
  time: number;
  distance: number;
  speed: number;
  lane: number;
  x: number;
  /** Sideways speed in lanes per second. */
  vx: number;
  score: number;
  combo: number;
  comboLeft: number;
  horns: number;
  closeCalls: number;
  chaiCount: number;
  vehicles: Vehicle[];
  chais: Chai[];
  /** Metres ahead at which the next row appears. */
  nextRowIn: number;
  lastOpenLanes: number[];
  seq: number;
  sunrise: boolean;
  crashed: boolean;
}

export type RunEvent =
  | { type: "close"; points: number; combo: number }
  | { type: "chai"; points: number; horn: boolean }
  | { type: "horn" }
  | { type: "horn-blocked"; reason: "empty" | "nobody" | "no-room" }
  | { type: "sunrise" }
  | { type: "crash" };

export type Random = () => number;

export function createRun(): Run {
  return {
    time: 0,
    distance: 0,
    speed: speedAt(0),
    lane: 1,
    x: 1,
    vx: 0,
    score: 0,
    combo: 1,
    comboLeft: 0,
    horns: 1,
    closeCalls: 0,
    chaiCount: 0,
    vehicles: [],
    chais: [],
    nextRowIn: 130,
    lastOpenLanes: [0, 1, 2],
    seq: 1,
    sunrise: false,
    crashed: false,
  };
}

/* ------------------------------------------------------------ Difficulty */

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** 29 m/s at the start, easing towards 60. */
export function speedAt(time: number): number {
  return 29 + 31 * (1 - Math.exp(-time / 75));
}

/** Clear seconds between one row and the next. This is what makes every pattern beatable. */
export function gapSeconds(time: number): number {
  return 1.2 - 0.52 * clamp(time / 110, 0, 1);
}

const wallChance = (time: number) => clamp(0.12 + time / 130, 0, 0.72);
const weaveChance = (time: number) => (time < 18 ? 0 : clamp((time - 18) / 110, 0, 0.45));

/* ---------------------------------------------------------------- Traffic */

function pick<T>(items: readonly T[], random: Random): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

function spawnRow(run: Run, random: Random): void {
  const row = run.seq++;
  const z = run.nextRowIn;
  const wall = random() < wallChance(run.time);
  const allLanes = [0, 1, 2];

  // Walls leave exactly one lane open; other rows leave two.
  const openLane = pick(allLanes, random);
  const blocked = wall ? allLanes.filter((lane) => lane !== openLane) : [pick(allLanes, random)];

  let longest = 0;
  for (const lane of blocked) {
    const kind = pick<VehicleKind>(["truck", "truck", "bus", "rickshaw", "car"], random);
    longest = Math.max(longest, VEHICLE_LENGTH[kind]);
    const vehicle: Vehicle = { id: run.seq++, row, kind, paint: Math.floor(random() * 3), lane, x: lane, z, weave: null, alignedAgo: Infinity, passed: false };
    if (!wall && random() < weaveChance(run.time)) {
      const to = lane === 1 ? pick([0, 2], random) : 1;
      vehicle.weave = { to, state: "waiting" };
    }
    run.vehicles.push(vehicle);
  }

  const open = allLanes.filter((lane) => !blocked.includes(lane));
  // The furthest move the player could need to make between the two rows.
  const farthest = Math.max(...run.lastOpenLanes.map((from) => Math.min(...open.map((to) => Math.abs(to - from)))));
  run.lastOpenLanes = open;

  const closing = speedAt(run.time + 4) - TRAFFIC_SPEED;
  const clear = closing * (gapSeconds(run.time) + (farthest > 1 ? 0.18 : 0));
  const spacing = longest + PLAYER_LENGTH + clear;

  if (random() < 0.34) {
    run.chais.push({ id: run.seq++, lane: pick(allLanes, random), z: z + longest + PLAYER_LENGTH + clear * 0.45 });
  }
  run.nextRowIn += spacing;
}

function moveVehicle(vehicle: Vehicle, closing: number, dt: number): void {
  const secondsAway = vehicle.z / Math.max(closing, 1);
  if (vehicle.weave) {
    if (vehicle.weave.state === "waiting" && secondsAway < 2.6) vehicle.weave.state = "signalling";
    if (vehicle.weave.state === "signalling" && secondsAway < 1.6) {
      vehicle.lane = vehicle.weave.to;
      vehicle.weave.state = "done";
    }
  }
  vehicle.x += clamp(vehicle.lane - vehicle.x, -2.4 * dt, 2.4 * dt);
}

/* ----------------------------------------------------------------- Player */

export function steer(run: Run, direction: -1 | 1): void {
  if (!run.crashed) run.lane = clamp(run.lane + direction, 0, LANES - 1);
}

/** The vehicle a horn would move: the nearest one ahead in the player's lane. */
export function hornTarget(run: Run): Vehicle | undefined {
  const reach = Math.max(30, (run.speed - TRAFFIC_SPEED) * 2.4);
  return run.vehicles
    .filter((vehicle) => vehicle.z > 0 && vehicle.z < reach && vehicle.lane === run.lane)
    .sort((a, b) => a.z - b.z)[0];
}

/** Asks the vehicle ahead to change lanes. Costs a charge only when it can. */
export function honk(run: Run): RunEvent {
  if (run.horns === 0) return { type: "horn-blocked", reason: "empty" };
  const target = hornTarget(run);
  if (!target) return { type: "horn-blocked", reason: "nobody" };
  const room = [target.lane - 1, target.lane + 1].find(
    (lane) => lane >= 0 && lane < LANES && !run.vehicles.some((other) => other.row === target.row && other.id !== target.id && other.lane === lane),
  );
  if (room === undefined) return { type: "horn-blocked", reason: "no-room" };
  target.lane = room;
  target.weave = null;
  run.horns -= 1;
  return { type: "horn" };
}

function raiseCombo(run: Run): number {
  run.combo = run.comboLeft > 0 ? Math.min(MAX_COMBO, run.combo + 1) : 2;
  run.comboLeft = COMBO_SECONDS;
  return run.combo;
}

/* ------------------------------------------------------------------- Step */

/** Longest slice simulated at once, so nothing can skip through a vehicle. */
const MAX_STEP = 1 / 60;

export function step(run: Run, dt: number, random: Random): RunEvent[] {
  const events: RunEvent[] = [];
  let left = dt;
  while (left > 1e-6 && !run.crashed) {
    const slice = Math.min(left, MAX_STEP);
    advance(run, slice, random, events);
    left -= slice;
  }
  return events;
}

function advance(run: Run, dt: number, random: Random, events: RunEvent[]): void {
  run.time += dt;
  run.speed = speedAt(run.time);
  const travelled = run.speed * dt;
  const closing = run.speed - TRAFFIC_SPEED;
  run.distance += travelled;
  run.score += travelled;
  const wanted = clamp((run.lane - run.x) * STEER_AIM, -STEER_SPEED, STEER_SPEED);
  run.vx += (wanted - run.vx) * Math.min(1, STEER_RESPONSE * dt);
  run.x = clamp(run.x + run.vx * dt, 0, LANES - 1);

  run.comboLeft = Math.max(0, run.comboLeft - dt);
  if (run.comboLeft === 0) run.combo = 1;

  run.nextRowIn -= closing * dt;
  while (run.nextRowIn < VIEW_DISTANCE) spawnRow(run, random);

  for (const vehicle of run.vehicles) {
    vehicle.z -= closing * dt;
    moveVehicle(vehicle, closing, dt);
    const inLine = Math.abs(vehicle.x - run.x) < HIT_WIDTH;
    vehicle.alignedAgo = inLine ? 0 : vehicle.alignedAgo + dt;

    const overlapping = vehicle.z < 0 && vehicle.z + VEHICLE_LENGTH[vehicle.kind] > -PLAYER_LENGTH;
    if (overlapping && inLine) {
      run.crashed = true;
      events.push({ type: "crash" });
      return;
    }
    if (!vehicle.passed && vehicle.z < 0) {
      vehicle.passed = true;
      if (vehicle.alignedAgo < CLOSE_CALL_SECONDS) {
        run.closeCalls += 1;
        const combo = raiseCombo(run);
        const points = 50 * combo;
        run.score += points;
        events.push({ type: "close", points, combo });
      }
    }
  }
  run.vehicles = run.vehicles.filter((vehicle) => vehicle.z > -30);

  // Chai rides along with the traffic, so it stays in the gap it was placed in.
  run.chais = run.chais.filter((chai) => {
    chai.z -= closing * dt;
    if (chai.z < 1 && chai.z > -PLAYER_LENGTH && Math.abs(chai.lane - run.x) < 0.6) {
      run.chaiCount += 1;
      const points = 25 * run.combo;
      run.score += points;
      if (run.comboLeft > 0) run.comboLeft = COMBO_SECONDS;
      const horn = run.horns < MAX_HORNS;
      if (horn) run.horns += 1;
      events.push({ type: "chai", points, horn });
      return false;
    }
    return chai.z > -10;
  });

  if (!run.sunrise && run.distance >= SUNRISE_AT) {
    run.sunrise = true;
    run.score += 1000;
    events.push({ type: "sunrise" });
  }
}
