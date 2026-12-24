import { useSyncExternalStore } from "react";

const CHANGE_EVENT = "game-storage";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

/**
 * One value in localStorage that components can subscribe to. `parse` gets the
 * raw string (null when unset).
 */
export function storedValue<T extends string | number | boolean>(key: string, parse: (raw: string | null) => T) {
  const read = (): T => {
    try {
      return parse(window.localStorage.getItem(key));
    } catch {
      return parse(null);
    }
  };
  const write = (value: string): void => {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Storage unavailable (private mode, blocked): the value just isn't kept.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };
  const useValue = () => useSyncExternalStore(subscribe, read, () => parse(null));
  return { read, write, useValue };
}

/** A record such as a best score. 0 means none yet. */
export function storedRecord(key: string, better: "higher" | "lower" = "higher") {
  const { read, write, useValue } = storedValue(key, (raw) => {
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  });
  /** Saves the value if it beats the record; returns whether it did. */
  const save = (value: number): boolean => {
    const record = read();
    if (value <= 0 || (record > 0 && (better === "higher" ? value <= record : value >= record))) return false;
    write(String(value));
    return true;
  };
  return { read, save, useValue };
}

/** Sound is off until the visitor turns it on. */
export function storedSound(key: string) {
  const { write, useValue } = storedValue(key, (raw) => raw === "on");
  return { save: (on: boolean) => write(on ? "on" : "off"), useValue };
}
