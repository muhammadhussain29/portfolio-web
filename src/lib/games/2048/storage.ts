import { storedRecord, storedSound } from "@/lib/games/stored-value";

/** Best score and sound preference, kept in this browser only. */
const best = storedRecord("2048:best");
const sound = storedSound("2048:sound");

export const readBest = best.read;
export const saveBest = best.save;
export const useBestScore = best.useValue;
export const saveSound = sound.save;
export const useSound = sound.useValue;
