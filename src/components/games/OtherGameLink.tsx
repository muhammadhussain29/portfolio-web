import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GAMES, type GameEntry } from "@/data/games";

/** Takes the player straight from one game to the other. */
export function OtherGameLink({ current }: { current: GameEntry["slug"] }) {
  const other = GAMES.find((game) => game.slug !== current);
  if (!other) return null;
  return (
    <Link href={other.href} className="group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground">
      Play {other.name}
      <ArrowRight aria-hidden className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  );
}
