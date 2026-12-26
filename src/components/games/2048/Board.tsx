import type { CSSProperties, ReactNode } from "react";
import { SIZE, TARGET, type Tile } from "@/lib/games/2048/engine";
import { cn } from "@/utils/cn";
import styles from "./board.module.css";

const CELLS = Array.from({ length: SIZE * SIZE }, (_, i) => ({ row: Math.floor(i / SIZE), col: i % SIZE }));

const at = (row: number, col: number) => ({ "--row": row, "--col": col }) as CSSProperties;

export function TileFace({ value, origin }: Pick<Tile, "value" | "origin">) {
  return (
    <span className={styles.face} data-value={value > TARGET ? "beyond" : value} data-digits={String(value).length} data-origin={origin}>
      {value}
    </span>
  );
}

/** The 4×4 grid. Decorative for assistive tech; callers supply a text version. */
export function Board({ tiles = [], absorbed = [], children }: { tiles?: Tile[]; absorbed?: Tile[]; children?: ReactNode }) {
  // Absorbed tiles sit under the merged one. Keeping DOM order by id lets a
  // tile keep its element, so its slide isn't restarted.
  const all = [...absorbed.map((tile) => ({ ...tile, layer: 0 })), ...tiles.map((tile) => ({ ...tile, layer: 1 }))].sort((a, b) => a.id - b.id);

  return (
    <div className={cn(styles.frame, "overflow-hidden rounded-3xl border border-border bg-surface-muted")}>
      <div aria-hidden>
        {CELLS.map(({ row, col }) => (
          <span key={`${row}-${col}`} className={styles.cell} style={at(row, col)} />
        ))}
        {all.map((tile) => (
          <span key={tile.id} data-tile={tile.layer ? `${tile.row}-${tile.col}` : undefined} className={styles.tile} style={{ ...at(tile.row, tile.col), zIndex: tile.layer }}>
            <TileFace value={tile.value} origin={tile.origin} />
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}
