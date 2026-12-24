"use client";

import { useCallback, useState, type KeyboardEvent } from "react";

/**
 * Arrow-key navigation for a grid of buttons with a single tab stop. Cells
 * carry data-row / data-col; gaps are allowed, so a move lands on the nearest
 * cell in that direction. Pass every cell key in reading order.
 */
export function useGridNavigation(keys: readonly string[]) {
  const [active, setActive] = useState<string | null>(null);
  const current = active !== null && keys.includes(active) ? active : keys[0];

  const onKeyDown = useCallback((event: KeyboardEvent<HTMLElement>) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-cell]");
    if (!cell || event.ctrlKey || event.metaKey || event.altKey) return;
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const cells = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-cell]")].map((element) => ({
      element,
      row: Number(element.dataset.row),
      col: Number(element.dataset.col),
    }));

    const sameRow = cells.filter((item) => item.row === row).sort((a, b) => a.col - b.col);
    const nearestIn = (candidates: typeof cells, direction: 1 | -1) => {
      const rows = candidates.filter((item) => (item.row - row) * direction > 0);
      if (!rows.length) return undefined;
      const targetRow = rows.reduce((best, item) => (Math.abs(item.row - row) < Math.abs(best - row) ? item.row : best), rows[0].row);
      return rows
        .filter((item) => item.row === targetRow)
        .sort((a, b) => Math.abs(a.col - col) - Math.abs(b.col - col))[0];
    };

    let target: { element: HTMLElement } | undefined;
    if (event.key === "ArrowRight") target = sameRow.find((item) => item.col > col);
    else if (event.key === "ArrowLeft") target = sameRow.filter((item) => item.col < col).at(-1);
    else if (event.key === "ArrowDown") target = nearestIn(cells, 1);
    else if (event.key === "ArrowUp") target = nearestIn(cells, -1);
    else if (event.key === "Home") target = sameRow[0];
    else if (event.key === "End") target = sameRow.at(-1);
    else return;

    event.preventDefault();
    target?.element.focus();
  }, []);

  /** Props for one cell button. */
  const cellProps = (key: string, row: number, col: number) => ({
    "data-cell": key,
    "data-row": row,
    "data-col": col,
    tabIndex: key === current ? 0 : -1,
    onFocus: () => setActive(key),
  });

  return { current, onKeyDown, cellProps };
}
