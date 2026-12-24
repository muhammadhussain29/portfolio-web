import { GameLayout } from "@/components/games/GameLayout";
import { TicTacToe } from "@/components/games/tic-tac-toe/TicTacToe";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Tic Tac Toe",
  description: "Play Tic Tac Toe in the browser against a friend or the computer, with three difficulty levels and a saved scoreboard.",
  path: "/games/tic-tac-toe",
  keywords: ["tic tac toe", "noughts and crosses", "browser game"],
});

export default function TicTacToePage() {
  return (
    <GameLayout
      slug="tic-tac-toe"
      intro="Three in a row wins. Play the computer, or a friend on the same screen."
      footnote="Scores for each opponent stay in this browser."
      help={
        <>
          <li>Take turns marking a cell. Three in a row, column or diagonal wins.</li>
          <li>X opens the first round. After that, the opener changes every round.</li>
          <li>Easy plays anywhere. Medium takes a win and blocks yours. Hard looks at every possible ending, so a draw is the best you can get.</li>
        </>
      }
    >
      <TicTacToe />
    </GameLayout>
  );
}
