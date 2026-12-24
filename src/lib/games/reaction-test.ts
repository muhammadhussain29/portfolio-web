/** Rules for the Reaction Test. Pure functions; the component supplies the clock. */

export const ROUNDS = 5;
/** Nobody reacts faster than this, so an earlier press was a guess. */
export const FASTEST_HUMAN_MS = 100;

const SHORTEST_WAIT_MS = 1400;
const LONGEST_WAIT_MS = 4200;

export type Phase = "intro" | "waiting" | "go" | "early" | "result" | "summary";

export interface ReactionGame {
  phase: Phase;
  /** Completed rounds, in milliseconds. */
  times: readonly number[];
}

export const NEW_GAME: ReactionGame = { phase: "intro", times: [] };

export const randomWait = (random: () => number) => Math.round(SHORTEST_WAIT_MS + random() * (LONGEST_WAIT_MS - SHORTEST_WAIT_MS));

/** Moves on from a screen that is waiting for the player to continue. */
export const nextRound = (game: ReactionGame): ReactionGame => ({ phase: "waiting", times: game.phase === "summary" ? [] : game.times });

/** `elapsed` is the time since green appeared, or null when it hasn't. A false start doesn't use up the round. */
export function react(game: ReactionGame, elapsed: number | null): ReactionGame {
  if (game.phase !== "waiting" && game.phase !== "go") return game;
  if (elapsed === null || elapsed < FASTEST_HUMAN_MS) return { ...game, phase: "early" };
  const times = [...game.times, Math.round(elapsed)];
  return { phase: times.length === ROUNDS ? "summary" : "result", times };
}

export const average = (times: readonly number[]) => (times.length ? Math.round(times.reduce((sum, time) => sum + time, 0) / times.length) : 0);
