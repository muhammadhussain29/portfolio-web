import { GameLayout } from "@/components/games/GameLayout";
import { MemoryMatch } from "@/components/games/memory-match/MemoryMatch";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Memory Match",
  description: "A card-matching memory game in the browser with three sizes, a timer, a move counter and a saved best score for each size.",
  path: "/games/memory-match",
  keywords: ["memory game", "card matching game", "browser game"],
});

export default function MemoryMatchPage() {
  return (
    <GameLayout
      slug="memory-match"
      intro="Turn over two cards at a time. Remember where things are, and find every pair."
      footnote="The best score for each size stays in this browser."
      help={
        <>
          <li>Turn over two cards. If they match, they stay face up.</li>
          <li>If they don&apos;t, they turn back after a moment. You can carry on without waiting.</li>
          <li>You start with 100 points per pair. Each miss costs 10, and each second costs 2.</li>
          <li>The clock starts with your first card and stops while you look at another tab.</li>
        </>
      }
    >
      <MemoryMatch />
    </GameLayout>
  );
}
