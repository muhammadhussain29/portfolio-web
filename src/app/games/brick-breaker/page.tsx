import { GameLayout } from "@/components/games/GameLayout";
import { BrickBreaker } from "@/components/games/brick-breaker/BrickBreaker";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Brick Breaker",
  description: "Brick Breaker in the browser with mouse, touch and keyboard controls, faster levels and a saved best score.",
  path: "/games/brick-breaker",
  keywords: ["brick breaker", "breakout game", "browser game"],
});

export default function BrickBreakerPage() {
  return (
    <GameLayout
      slug="brick-breaker"
      intro="Bounce the ball off the paddle and clear the wall. Every level is a little faster."
      footnote="Your best score stays in this browser."
      help={
        <>
          <li>Move the mouse or your finger over the field, or hold the left and right arrow keys (A and D work too).</li>
          <li>The edge of the paddle sends the ball off at a flatter angle. Use it to aim.</li>
          <li>Higher rows score more. Bricks with a light frame need two hits.</li>
          <li>P or Escape pauses. The game also pauses when you leave the tab.</li>
        </>
      }
    >
      <BrickBreaker />
    </GameLayout>
  );
}
