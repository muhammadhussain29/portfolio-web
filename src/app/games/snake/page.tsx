import { GameLayout } from "@/components/games/GameLayout";
import { Snake } from "@/components/games/snake/Snake";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Snake",
  description: "Classic Snake in the browser with keyboard and swipe controls, three speeds and a saved best score for each.",
  path: "/games/snake",
  keywords: ["snake game", "arcade game", "browser game"],
});

export default function SnakePage() {
  return (
    <GameLayout
      slug="snake"
      intro="Eat the mangoes, grow longer, and stay clear of the walls and your own tail."
      footnote="The best score for each speed stays in this browser."
      help={
        <>
          <li>Steer with the arrow keys or W, A, S and D. On a phone, swipe on the field.</li>
          <li>You can keep your finger down and swipe around several corners.</li>
          <li>P or Escape pauses. The game also pauses when you leave the tab.</li>
        </>
      }
    >
      <Snake />
    </GameLayout>
  );
}
