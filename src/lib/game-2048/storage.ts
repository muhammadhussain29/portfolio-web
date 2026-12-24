import { useSyncExternalStore } from "react";

/** Best score and sound preference, kept in this browser only. */

const BEST_KEY = "2048:best";
const SOUND_KEY = "2048:sound";
const CHANGE_EVENT = "2048-storage";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage unavailable (private mode, blocked): the value just isn't kept.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

export function readBest(): number {
  const value = Number(read(BEST_KEY));
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

export function saveBest(score: number): void {
  if (score > readBest()) write(BEST_KEY, String(score));
}

export const useBestScore = () => useSyncExternalStore(subscribe, readBest, () => 0);

const readSound = () => read(SOUND_KEY) === "on";
export const saveSound = (on: boolean) => write(SOUND_KEY, on ? "on" : "off");
/** Sound is off until the visitor turns it on. */
export const useSound = () => useSyncExternalStore(subscribe, readSound, () => false);
