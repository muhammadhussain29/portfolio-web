import { storedRecord, storedSound } from "@/lib/games/stored-value";

/** Best score and sound preference, kept in this browser only. */
const best = storedRecord("night-run:best");
const sound = storedSound("night-run:sound");

export const saveBest = best.save;
export const useBestScore = best.useValue;
export const saveSound = sound.save;
export const useSound = sound.useValue;
