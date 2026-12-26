import { BALL, BRICK, COLS, FIELD, PADDLE, type BrickGame } from "@/lib/games/bricks";

/** One colour per row, from the same painted-truck palette as the other games. */
export const ROW_COLOURS = ["#d8413a", "#f5b81c", "#1f9d8f", "#6a62ea", "#e0457b"];
export const FIELD_COLOUR = "#1b1a33";

export function drawBricks(ctx: CanvasRenderingContext2D, size: number, game: BrickGame): void {
  const unit = size / FIELD;
  ctx.fillStyle = FIELD_COLOUR;
  ctx.fillRect(0, 0, size, size);

  game.bricks.forEach((hits, index) => {
    if (!hits) return;
    const row = Math.floor(index / COLS);
    const x = (index % COLS) * BRICK.width + 0.5;
    const y = BRICK.top + row * BRICK.height + 0.5;
    ctx.fillStyle = ROW_COLOURS[row];
    ctx.beginPath();
    ctx.roundRect(x * unit, y * unit, (BRICK.width - 1) * unit, (BRICK.height - 1) * unit, unit);
    ctx.fill();
    if (hits > 1) {
      // A frame marks bricks that need a second hit.
      ctx.strokeStyle = "#fff4d8";
      ctx.lineWidth = unit * 0.7;
      ctx.stroke();
    }
  });

  ctx.fillStyle = "#fff4d8";
  ctx.beginPath();
  ctx.roundRect((game.paddle - PADDLE.width / 2) * unit, PADDLE.y * unit, PADDLE.width * unit, PADDLE.height * unit, (PADDLE.height / 2) * unit);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(game.ball.x * unit, game.ball.y * unit, BALL * unit, 0, Math.PI * 2);
  ctx.fill();
}
