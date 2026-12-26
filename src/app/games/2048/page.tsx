import { Game2048 } from "@/components/games/2048/Game2048";
import { GameLayout } from "@/components/games/GameLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "2048",
  description: "Play 2048 in the browser: slide the tiles, join matching numbers and reach 2048. Works with arrow keys or swipes, with undo and a saved best score.",
  path: "/games/2048",
  keywords: ["2048", "puzzle game", "browser game"],
});

export default function Game2048Page() {
  return (
    <GameLayout
      slug="2048"
      intro="Slide the tiles, join the ones that match, and keep going until you make 2048."
      footnote="Your best score stays in this browser."
      help={
        <>
          <li>
            <span className="pointer-coarse:hidden">Press an arrow key and every tile slides that way.</span>
            <span className="hidden pointer-coarse:inline">Swipe on the board and every tile slides that way.</span>
          </li>
          <li>Two tiles with the same number join into one worth both. That number is added to your score.</li>
          <li>Each move adds a new tile. The game ends when the board is full and nothing matches.</li>
          <li>Restart replays the same opening tiles. New game deals different ones.</li>
        </>
      }
    >
      <Game2048 />
    </GameLayout>
  );
}
