import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { OtherGameLink } from "@/components/games/OtherGameLink";
import { NightRun } from "@/components/games/night-run/NightRun";
import { Container } from "@/components/ui/Container";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "M9 Night Run",
  description:
    "A small arcade racer in the browser: weave through painted trucks on the motorway out of Hyderabad, collect chai and drive until sunrise.",
  path: "/play",
  keywords: ["browser game", "arcade racing game", "canvas game", "truck art"],
});

const TIPS = [
  { title: "Close calls pay best", body: "Leave a lane at the last moment and you score 50 points, times your combo. Another one within a few seconds raises the combo." },
  { title: "Chai refills the horn", body: "Each glass is worth points and one horn, up to three. The horn asks the vehicle ahead to change lanes, if there is room." },
  { title: "Watch the indicators", body: "Later on, some drivers change lanes. They always signal first." },
];

export default function PlayPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="flex-1 pt-24 pb-16 sm:pt-28 sm:pb-20">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <Breadcrumbs
              items={[
                { name: "Home", path: "/" },
                { name: "Games", path: "/games" },
                { name: "M9 Night Run", path: "/play" },
              ]}
            />
            <OtherGameLink current="night-run" />
          </div>
          <h1 className="sr-only">M9 Night Run, a small arcade racer</h1>
          <div className="mt-4">
            <NightRun />
          </div>
          <p className="mt-4 text-sm text-muted">
            <span className="pointer-coarse:hidden">Arrow keys or A and D steer, Space sounds the horn, P pauses, R restarts. </span>
            <span className="hidden pointer-coarse:inline">Tap the left or right side to steer. </span>
            Your best score stays in this browser.
          </p>

          <section aria-labelledby="tips-title" className="mt-14 border-t border-border pt-10">
            <h2 id="tips-title" className="text-2xl font-semibold tracking-tight text-foreground">
              How to score more
            </h2>
            <ul className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-3">
              {TIPS.map((tip) => (
                <li key={tip.title}>
                  <h3 className="font-semibold text-foreground">{tip.title}</h3>
                  <p className="mt-1.5 leading-relaxed text-muted">{tip.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-10 max-w-2xl text-sm leading-relaxed text-muted">
              The road is loosely based on the M-9 motorway between Hyderabad, where I live, and Karachi. The trucks borrow from Pakistani truck
              art. Everything is drawn in code on a 2D canvas, with no image or audio files.
            </p>
          </section>
        </Container>
      </main>
      <Footer />
    </>
  );
}
