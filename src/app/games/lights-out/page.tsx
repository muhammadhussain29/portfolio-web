import { GameLayout } from "@/components/games/GameLayout";
import { LightsOut } from "@/components/games/lights-out/LightsOut";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Lights Out",
  description: "The Lights Out puzzle in the browser: turn off every light on a 5 by 5 board. Three levels, and every puzzle can be solved.",
  path: "/games/lights-out",
  keywords: ["lights out", "logic puzzle", "browser game"],
});

export default function LightsOutPage() {
  return (
    <GameLayout
      slug="lights-out"
      intro="Turn every light off. Each press also flips the lights next to it."
      footnote="The number of puzzles you have solved stays in this browser."
      help={
        <>
          <li>Pressing a light flips it and the ones above, below, left and right of it.</li>
          <li>Every puzzle can be solved in the number of moves shown, or fewer.</li>
          <li>The order doesn&apos;t matter, and pressing the same light twice changes nothing.</li>
          <li>Arrow keys move between lights. Enter or Space presses one.</li>
        </>
      }
    >
      <LightsOut />
    </GameLayout>
  );
}
