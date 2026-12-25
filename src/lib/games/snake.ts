/** Snake rules on a square field with solid walls. Randomness is passed in. */

export const FIELD = 15;
export type Random = () => number;
export type Cell = readonly [x: number, y: number];
export type Direction = "up" | "down" | "left" | "right";

const MOVES: Record<Direction, Cell> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE: Record<Direction, Direction> = { up: "down", down: "up", left: "right", right: "left" };
/** Quick double turns are remembered; more than this would feel like lag. */
const QUEUE = 2;

export interface SnakeGame {
  /** Head first. */
  body: Cell[];
  /** Where the tail was before the last move, for smooth drawing. */
  tailWas: Cell;
  direction: Direction;
  queue: Direction[];
  /** Null once the field is full. */
  food: Cell | null;
  eaten: number;
  state: "playing" | "crashed" | "won";
}

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

function placeFood(body: Cell[], random: Random): Cell | null {
  const free: Cell[] = [];
  for (let y = 0; y < FIELD; y++) {
    for (let x = 0; x < FIELD; x++) if (!body.some((part) => same(part, [x, y]))) free.push([x, y]);
  }
  return free.length ? free[Math.min(free.length - 1, Math.floor(random() * free.length))] : null;
}

export function newSnake(random: Random): SnakeGame {
  const middle = Math.floor(FIELD / 2);
  const body: Cell[] = [[5, middle], [4, middle], [3, middle]];
  return { body, tailWas: [2, middle], direction: "right", queue: [], food: placeFood(body, random), eaten: 0, state: "playing" };
}

/** Queues a turn. Reversing or repeating the last one does nothing. */
export function turn(game: SnakeGame, direction: Direction): SnakeGame {
  const last = game.queue.at(-1) ?? game.direction;
  if (game.state !== "playing" || game.queue.length >= QUEUE || direction === last || direction === OPPOSITE[last]) return game;
  return { ...game, queue: [...game.queue, direction] };
}

export function tick(game: SnakeGame, random: Random): SnakeGame {
  if (game.state !== "playing") return game;
  const [direction = game.direction, ...queue] = game.queue;
  const [dx, dy] = MOVES[direction];
  const head: Cell = [game.body[0][0] + dx, game.body[0][1] + dy];
  const eats = game.food !== null && same(head, game.food);
  // The tail moves out of the way, unless the snake is growing.
  const rest = eats ? game.body : game.body.slice(0, -1);
  if (head[0] < 0 || head[1] < 0 || head[0] >= FIELD || head[1] >= FIELD || rest.some((part) => same(part, head))) {
    return { ...game, direction, queue: [], state: "crashed" };
  }
  const body = [head, ...rest];
  const food = eats ? placeFood(body, random) : game.food;
  return { body, tailWas: game.body[game.body.length - 1], direction, queue, food, eaten: game.eaten + (eats ? 1 : 0), state: food ? "playing" : "won" };
}
