import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GAMES, type GameSlug } from "@/data/games";

/** Leads to the next game in the list, so a visitor can go through them all. */
export function OtherGameLink({ current }: { current: GameSlug }) {
  const next = GAMES[(GAMES.findIndex((game) => game.slug === current) + 1) % GAMES.length];
  return (
    <Link href={next.href} className="group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground">
      Play {next.name}
      <ArrowRight aria-hidden className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  );
}
