import { GameLayout } from "@/components/games/GameLayout";
import { Ludo } from "@/components/games/ludo/Ludo";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Ludo",
  description: "Play Ludo in the browser against the computer or with friends on the same screen, for two, three or four players.",
  path: "/games/ludo",
  keywords: ["ludo", "board game", "browser game"],
});

export default function LudoPage() {
  return (
    <GameLayout
      slug="ludo"
      intro="Race four tokens around the board. Play the computer, or up to four friends on one screen."
      footnote="A new game starts if you reload the page."
      help={
        <>
          <li>Roll a six to bring a token out. A six also earns another roll, but a third six in a row loses the turn.</li>
          <li>Land on a single opposing token to send it back. That earns another roll, and so does bringing a token home.</li>
          <li>Star cells are safe. Two tokens of one colour on the same cell are safe too.</li>
          <li>You need the exact number to get home. The first player with all four tokens home wins.</li>
          <li>When only one move is possible, it is played for you.</li>
        </>
      }
    >
      <Ludo />
    </GameLayout>
  );
}
