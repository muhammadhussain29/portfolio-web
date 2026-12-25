import { GameLayout } from "@/components/games/GameLayout";
import { Minesweeper } from "@/components/games/minesweeper/Minesweeper";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Minesweeper",
  description: "Minesweeper in the browser with three field sizes, flags, a safe first dig and a saved best time for each size.",
  path: "/games/minesweeper",
  keywords: ["minesweeper", "logic puzzle", "browser game"],
});

export default function MinesweeperPage() {
  return (
    <GameLayout
      slug="minesweeper"
      intro="Clear the field without digging up a mine. The numbers tell you how many are next to a cell."
      footnote="The best time for each size stays in this browser."
      help={
        <>
          <li>The first dig is always safe.</li>
          <li>Mark a mine with a right click, the F key, or the Flag tool. Flagged cells can&apos;t be dug by accident.</li>
          <li>Dig an open number once its mines are flagged, and the cells around it open together.</li>
          <li>Arrow keys move between cells. The clock stops while you look at another tab.</li>
        </>
      }
    >
      <Minesweeper />
    </GameLayout>
  );
}
