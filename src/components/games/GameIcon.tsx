import { CarFront, Grid2x2, Hash, SquareStack, Zap, type LucideIcon } from "lucide-react";
import type { GameSlug } from "@/data/games";

const ICONS: Record<GameSlug, LucideIcon> = {
  "night-run": CarFront,
  "2048": Grid2x2,
  "memory-match": SquareStack,
  "reaction-test": Zap,
  "tic-tac-toe": Hash,
};

export function GameIcon({ slug, className }: { slug: GameSlug; className?: string }) {
  const Icon = ICONS[slug];
  return <Icon aria-hidden className={className} />;
}
