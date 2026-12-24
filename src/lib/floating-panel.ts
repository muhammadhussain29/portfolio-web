import { useSyncExternalStore } from "react";

/** The two floating panels share a corner, so only one is open at a time. */
export type FloatingPanel = "chat" | "games";

let active: FloatingPanel | null = null;
const listeners = new Set<() => void>();

function set(next: FloatingPanel | null) {
  if (next === active) return;
  active = next;
  for (const listener of listeners) listener();
}

export const openPanel = (panel: FloatingPanel) => set(panel);
/** Closes the panel only if it is the open one. */
export const closePanel = (panel: FloatingPanel) => {
  if (active === panel) set(null);
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useActivePanel = () => useSyncExternalStore(subscribe, () => active, () => null);
