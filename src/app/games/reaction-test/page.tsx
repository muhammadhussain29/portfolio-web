import { GameLayout } from "@/components/games/GameLayout";
import { ReactionTest } from "@/components/games/reaction-test/ReactionTest";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Reaction Test",
  description: "Measure your reaction time in milliseconds over five rounds, with false-start detection, an average and a saved personal best.",
  path: "/games/reaction-test",
  keywords: ["reaction time test", "reflex test", "browser game"],
});

export default function ReactionTestPage() {
  return (
    <GameLayout
      slug="reaction-test"
      intro="Five rounds. Wait for green, then press as fast as you can."
      footnote="Your personal best stays in this browser."
      help={
        <>
          <li>Press the panel to start, then wait. Green comes after a random delay.</li>
          <li>When it turns green, click, tap or press Space.</li>
          <li>Press before green, or within a tenth of a second of it, and it counts as a false start. You replay that round.</li>
          <li>Screens and mice add a few milliseconds of their own, so compare results from the same device.</li>
        </>
      }
    >
      <ReactionTest />
    </GameLayout>
  );
}
