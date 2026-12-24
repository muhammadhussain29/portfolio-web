import { Bird, Coffee, Fish, Flower2, Fuel, Moon, Mountain, Music, Star, Sunrise, TreePalm, Truck, type LucideIcon } from "lucide-react";
import type { CardSymbol } from "@/lib/games/memory-match";
import { cn } from "@/utils/cn";
import styles from "./cards.module.css";

const ICONS: Record<CardSymbol, LucideIcon> = {
  Chai: Coffee,
  Truck,
  Moon,
  Sunrise,
  Bird,
  Flower: Flower2,
  Palm: TreePalm,
  Fuel,
  Mountain,
  Music,
  Star,
  Fish,
};

/** Both sides of a card. Decorative: the button around it carries the name. */
export function CardArt({ symbol, up, matched }: { symbol: CardSymbol; up: boolean; matched?: boolean }) {
  const Icon = ICONS[symbol];
  return (
    <span aria-hidden className={styles.card} data-up={up || undefined} data-matched={matched || undefined}>
      <span className={cn(styles.side, styles.back)} />
      <span className={cn(styles.side, styles.front)} data-symbol={symbol}>
        <Icon strokeWidth={1.75} className="size-[46%]" />
      </span>
    </span>
  );
}
