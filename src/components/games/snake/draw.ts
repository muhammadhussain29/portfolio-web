import { FIELD, type Cell, type SnakeGame } from "@/lib/games/snake";

const FIELD_DARK = "#0f4a43";
const FIELD_LIGHT = "#12544c";
const BODY = "#f5b81c";
const BAND = "#d8413a";

const lerp = (a: Cell, b: Cell, t: number): Cell => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Draws the field. `t` is how far the snake is between its last cell and this one, 0 to 1. */
export function drawSnake(ctx: CanvasRenderingContext2D, size: number, game: SnakeGame, t: number, clock: number): void {
  const cell = size / FIELD;
  const at = (position: Cell): Cell => [(position[0] + 0.5) * cell, (position[1] + 0.5) * cell];

  ctx.fillStyle = FIELD_DARK;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = FIELD_LIGHT;
  for (let y = 0; y < FIELD; y++) {
    for (let x = y % 2; x < FIELD; x += 2) ctx.fillRect(x * cell, y * cell, cell, cell);
  }

  if (game.food) {
    const [x, y] = at(game.food);
    const r = cell * 0.4 * (1 + Math.sin(clock * 4) * 0.05);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.5);
    // A mango, with a blush on one side.
    ctx.fillStyle = "#ffa62b";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.1, r * 0.82, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgb(226 74 51 / 0.55)";
    ctx.beginPath();
    ctx.ellipse(r * 0.3, r * 0.1, r * 0.42, r * 0.72, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7fce62";
    ctx.beginPath();
    ctx.ellipse(r * 0.42, -r * 0.92, r * 0.5, r * 0.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const { body } = game;
  const alive = game.state === "playing";
  const slide = alive ? t : 1;
  const head = lerp(body[1], body[0], slide);
  const tail = lerp(game.tailWas, body[body.length - 1], slide);
  const points = [head, ...body.slice(1), tail].map(at);

  const trace = () => {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgb(0 0 0 / 0.25)";
  ctx.lineWidth = cell * 0.86;
  trace();
  ctx.strokeStyle = alive ? BODY : "#c9a968";
  ctx.lineWidth = cell * 0.74;
  trace();
  // Bands move with the body, because the dashes are measured from the head.
  ctx.lineCap = "butt";
  ctx.strokeStyle = alive ? BAND : "#94664f";
  ctx.lineWidth = cell * 0.74;
  ctx.setLineDash([cell * 0.16, cell * 0.84]);
  ctx.lineDashOffset = -cell * 0.62;
  trace();
  ctx.setLineDash([]);

  // Face
  const [hx, hy] = at(head);
  const angle = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[game.direction];
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);
  ctx.fillStyle = alive ? BODY : "#c9a968";
  ctx.beginPath();
  ctx.ellipse(cell * 0.06, 0, cell * 0.5, cell * 0.43, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#fffdf5";
    ctx.beginPath();
    ctx.arc(cell * 0.16, side * cell * 0.21, cell * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1c1420";
    ctx.beginPath();
    ctx.arc(cell * 0.2, side * cell * 0.21, cell * (alive ? 0.075 : 0.04), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
