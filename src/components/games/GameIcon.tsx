import { Bomb, BrickWall, CarFront, Dices, Grid2x2, Hash, Lightbulb, SquareStack, Worm, Zap, type LucideIcon } from "lucide-react";
import type { GameSlug } from "@/data/games";

const ICONS: Record<GameSlug, LucideIcon> = {
  "night-run": CarFront,
  ludo: Dices,
  "2048": Grid2x2,
  snake: Worm,
  minesweeper: Bomb,
  "memory-match": SquareStack,
  "reaction-test": Zap,
  "tic-tac-toe": Hash,
  "brick-breaker": BrickWall,
  "lights-out": Lightbulb,
};

export function GameIcon({ slug, className }: { slug: GameSlug; className?: string }) {
  const Icon = ICONS[slug];
  return <Icon aria-hidden className={className} />;
}
