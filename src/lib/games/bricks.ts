/** Brick Breaker rules on a 100 by 100 field. No drawing and no timers here. */

export const FIELD = 100;
export const COLS = 8;
export const ROWS = 5;
export const BRICK = { top: 11, height: 5, width: FIELD / COLS };
export const PADDLE = { y: 92, width: 20, height: 2.6 };
export const BALL = 1.7;
export const LIVES = 3;

const PADDLE_SPEED = 105;
/** Seconds the ball rests on the paddle before each serve. */
const SERVE = 0.8;
/** The ball never moves further than this in one go, so it can't pass through a brick. */
const MAX_STEP = 1;
const START_SPEED = 56;
const LEVEL_SPEED = 7;
const MAX_SPEED = 98;

export interface BrickGame {
  /** Hits left per brick, in reading order. 0 is gone. */
  bricks: number[];
  /** Centre of the paddle. */
  paddle: number;
  ball: { x: number; y: number; dx: number; dy: number };
  /** Seconds until the serve; 0 while the ball is in play. */
  serve: number;
  level: number;
  lives: number;
  score: number;
  over: boolean;
}

/** Where the paddle should go: a direction from the keys, or a position from a finger or mouse. */
export type PaddleInput = { move: -1 | 0 | 1 } | { to: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const speedOf = (level: number) => Math.min(MAX_SPEED, START_SPEED + (level - 1) * LEVEL_SPEED);

/** The top row takes two hits from level 2, the second row as well from level 4. */
const wall = (level: number) => Array.from({ length: ROWS * COLS }, (_, index) => (Math.floor(index / COLS) < Math.min(2, Math.floor(level / 2)) ? 2 : 1));
const rest = (paddle: number) => ({ x: paddle, y: PADDLE.y - BALL, dx: 0, dy: 0 });

export function newBricks(): BrickGame {
  return { bricks: wall(1), paddle: FIELD / 2, ball: rest(FIELD / 2), serve: SERVE, level: 1, lives: LIVES, score: 0, over: false };
}

/** Points for a brick: higher rows are worth more. */
const points = (row: number) => (ROWS - row) * 10;

function hitBrick(game: BrickGame): void {
  const { ball, bricks } = game;
  const row = Math.floor((ball.y - BRICK.top) / BRICK.height);
  // Look at the rows and columns the ball can touch.
  for (let r = Math.max(0, row - 1); r <= Math.min(ROWS - 1, row + 1); r++) {
    const col = Math.floor(ball.x / BRICK.width);
    for (let c = Math.max(0, col - 1); c <= Math.min(COLS - 1, col + 1); c++) {
      const index = r * COLS + c;
      if (!bricks[index]) continue;
      const left = c * BRICK.width;
      const top = BRICK.top + r * BRICK.height;
      const nearX = clamp(ball.x, left, left + BRICK.width);
      const nearY = clamp(ball.y, top, top + BRICK.height);
      const gapX = ball.x - nearX;
      const gapY = ball.y - nearY;
      if (gapX * gapX + gapY * gapY > BALL * BALL) continue;

      if (Math.abs(gapX) > Math.abs(gapY)) ball.dx = Math.abs(ball.dx) * Math.sign(gapX);
      else ball.dy = Math.abs(ball.dy) * (Math.sign(gapY) || -Math.sign(ball.dy));
      bricks[index] -= 1;
      if (!bricks[index]) game.score += points(r);
      return;
    }
  }
}

/** Advances the game by `seconds`. Returns a new game; the old one is left alone. */
export function step(before: BrickGame, seconds: number, input: PaddleInput): BrickGame {
  if (before.over) return before;
  const game: BrickGame = { ...before, bricks: [...before.bricks], ball: { ...before.ball } };
  const half = PADDLE.width / 2;
  const target = "to" in input ? input.to : game.paddle + input.move * PADDLE_SPEED * seconds;
  game.paddle = clamp(target, half, FIELD - half);

  if (game.serve > 0) {
    game.serve = Math.max(0, game.serve - seconds);
    game.ball = rest(game.paddle);
    if (game.serve > 0) return game;
    // Serve toward the side with more room.
    const angle = game.paddle > FIELD / 2 ? -0.42 : 0.42;
    game.ball.dx = Math.sin(angle);
    game.ball.dy = -Math.cos(angle);
  }

  const { ball } = game;
  let distance = speedOf(game.level) * seconds;
  while (distance > 0) {
    const move = Math.min(MAX_STEP, distance);
    distance -= move;
    ball.x += ball.dx * move;
    ball.y += ball.dy * move;

    if (ball.x < BALL) ball.dx = Math.abs(ball.dx);
    else if (ball.x > FIELD - BALL) ball.dx = -Math.abs(ball.dx);
    if (ball.y < BALL) ball.dy = Math.abs(ball.dy);
    ball.x = clamp(ball.x, BALL, FIELD - BALL);
    hitBrick(game);

    const onPaddle = ball.y + BALL >= PADDLE.y && ball.y < PADDLE.y + PADDLE.height && Math.abs(ball.x - game.paddle) <= half + BALL;
    if (ball.dy > 0 && onPaddle) {
      // The further from the middle, the flatter the bounce. Never flat enough to get stuck.
      const angle = clamp((ball.x - game.paddle) / half, -1, 1) * 1.05;
      ball.dx = Math.sin(angle);
      ball.dy = -Math.cos(angle);
      ball.y = PADDLE.y - BALL;
    }

    if (ball.y > FIELD + BALL) {
      game.lives -= 1;
      game.over = game.lives === 0;
      game.serve = SERVE;
      if (!game.over) game.ball = rest(game.paddle);
      return game;
    }
    if (game.bricks.every((hits) => hits === 0)) {
      game.level += 1;
      game.bricks = wall(game.level);
      game.serve = SERVE;
      game.ball = rest(game.paddle);
      return game;
    }
  }
  return game;
}
