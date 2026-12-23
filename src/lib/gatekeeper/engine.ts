import { PERMISSIONS, ROLE_IDS, ROLES, can, type Permission, type RoleId } from "@/lib/rbac/policy";

/**
 * Gatekeeper: the player acts as API middleware and answers each incoming
 * request with 200 (allowed), 401 (not authenticated) or 403 (authenticated
 * but not permitted). Verdicts come from the RBAC playground's policy, never
 * from hand-written answers.
 *
 * Everything here is pure. Randomness is injected (`rand`) so the reducer
 * stays deterministic and the generator can be tested.
 */

export const ROUND_MS = 45_000;
/** Expired and missing tokens join the deck after this much play time. */
export const TOKEN_PHASE_MS = 15_000;
export const WRONG_PENALTY_MS = 3_000;
export const BASE_POINTS = 100;
/** Answers faster than this earn a speed bonus, scaled linearly. */
export const SPEED_WINDOW_MS = 2_000;
export const MAX_SPEED_BONUS = 50;

export type Verdict = 200 | 401 | 403;
export const VERDICTS: readonly Verdict[] = [200, 401, 403];
export type TokenState = "valid" | "expired" | "missing";

export const VERDICT_LABEL: Record<Verdict, string> = {
  200: "200 OK",
  401: "401 Unauthorized",
  403: "403 Forbidden",
};

export interface RequestCard {
  id: number;
  role: RoleId;
  permission: Permission;
  /** Concrete path, e.g. "DELETE /api/invoices/1042". */
  endpoint: string;
  token: TokenState;
  verdict: Verdict;
}

export type Rand = () => number;

const pick = <T>(items: readonly T[], rand: Rand): T => items[Math.floor(rand() * items.length) % items.length];

/** The correct response: authentication first, then authorization. */
export function verdictFor(role: RoleId, permission: Permission, token: TokenState): Verdict {
  if (token !== "valid") return 401;
  return can(role, permission) ? 200 : 403;
}

/** Why a verdict is right, in one sentence (shown in the round review). */
export function explain(card: Pick<RequestCard, "role" | "permission" | "token">): string {
  if (card.token === "expired") return "The token has expired, so the request is not authenticated: 401, before any permission check.";
  if (card.token === "missing") return "No token was sent, so the caller is anonymous: 401, before any permission check.";
  const label = ROLES[card.role].label;
  if (can(card.role, card.permission)) return `${label} has ${card.permission}, so the request goes through: 200.`;
  const owners = ROLE_IDS.filter((id) => can(id, card.permission)).map((id) => ROLES[id].label);
  return `${label} lacks ${card.permission} (${owners.join(" and ")} only), so the request is refused: 403.`;
}

const PAIRS: { role: RoleId; permission: Permission }[] = ROLE_IDS.flatMap((role) =>
  PERMISSIONS.map((permission) => ({ role, permission })),
);
const ALLOWED_PAIRS = PAIRS.filter((p) => can(p.role, p.permission));
const DENIED_PAIRS = PAIRS.filter((p) => !can(p.role, p.permission));

/** Turns "/api/invoices/:id" into a believable concrete path. */
function concretePath(template: string, rand: Rand): string {
  return template.replace(":id", String(1000 + Math.floor(rand() * 90)));
}

export interface CardOptions {
  id: number;
  /** Elapsed play time; unlocks token cards after TOKEN_PHASE_MS. */
  elapsedMs: number;
  previous?: RequestCard;
  endpoints: Record<Permission, string>;
  rand: Rand;
}

/**
 * Picks the verdict first so the deck stays balanced (mashing one answer
 * scores badly), then a request that produces it.
 */
export function nextCard({ id, elapsedMs, previous, endpoints, rand }: CardOptions): RequestCard {
  const tokensUnlocked = elapsedMs >= TOKEN_PHASE_MS;
  const roll = rand();
  const target: Verdict = tokensUnlocked
    ? roll < 0.4
      ? 200
      : roll < 0.75
        ? 403
        : 401
    : roll < 0.5
      ? 200
      : 403;

  let pool = target === 200 ? ALLOWED_PAIRS : target === 403 ? DENIED_PAIRS : PAIRS;
  if (previous) {
    const filtered = pool.filter((p) => p.role !== previous.role || p.permission !== previous.permission);
    if (filtered.length) pool = filtered;
  }
  const { role, permission } = pick(pool, rand);
  const token: TokenState = target === 401 ? (rand() < 0.6 ? "expired" : "missing") : "valid";

  return {
    id,
    role,
    permission,
    endpoint: concretePath(endpoints[permission], rand),
    token,
    verdict: verdictFor(role, permission, token),
  };
}

/** Streak multiplier: x1, then +1 every 5 correct answers in a row, up to x4. */
export function multiplierFor(streak: number): number {
  return Math.min(4, 1 + Math.floor(streak / 5));
}

export function pointsFor(streakBefore: number, responseMs: number): number {
  const speed = Math.max(0, SPEED_WINDOW_MS - responseMs) / SPEED_WINDOW_MS;
  return (BASE_POINTS + Math.round(MAX_SPEED_BONUS * speed)) * multiplierFor(streakBefore + 1);
}

/* ---------------------------------------------------------------- Reducer */

export type Status = "idle" | "playing" | "over";

export interface Mistake {
  card: RequestCard;
  answered: Verdict;
}

export interface Feedback {
  cardId: number;
  correct: boolean;
  answered: Verdict;
  expected: Verdict;
  points: number;
}

export interface GameState {
  status: Status;
  card: RequestCard | null;
  /** When the current card appeared (ms, monotonic clock). */
  shownAt: number;
  score: number;
  streak: number;
  bestStreak: number;
  answered: number;
  correct: number;
  /** Total time removed by wrong answers. */
  penaltyMs: number;
  mistakes: Mistake[];
  feedback: Feedback | null;
  tokensUnlocked: boolean;
}

export const INITIAL_STATE: GameState = {
  status: "idle",
  card: null,
  shownAt: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  answered: 0,
  correct: 0,
  penaltyMs: 0,
  mistakes: [],
  feedback: null,
  tokensUnlocked: false,
};

export type GameAction =
  | { type: "start"; card: RequestCard; now: number }
  | { type: "answer"; cardId: number; verdict: Verdict; now: number; next: RequestCard; tokensUnlocked: boolean }
  | { type: "end" }
  | { type: "reset" };

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "start":
      return { ...INITIAL_STATE, status: "playing", card: action.card, shownAt: action.now };
    case "answer": {
      // Ignore stale input: a second key press for a card already answered,
      // or anything after the round ended.
      if (state.status !== "playing" || !state.card || state.card.id !== action.cardId) return state;
      const card = state.card;
      const correct = action.verdict === card.verdict;
      const points = correct ? pointsFor(state.streak, action.now - state.shownAt) : 0;
      const streak = correct ? state.streak + 1 : 0;
      return {
        ...state,
        card: action.next,
        shownAt: action.now,
        score: state.score + points,
        streak,
        bestStreak: Math.max(state.bestStreak, streak),
        answered: state.answered + 1,
        correct: state.correct + (correct ? 1 : 0),
        penaltyMs: state.penaltyMs + (correct ? 0 : WRONG_PENALTY_MS),
        mistakes: correct ? state.mistakes : [...state.mistakes, { card, answered: action.verdict }],
        feedback: { cardId: card.id, correct, answered: action.verdict, expected: card.verdict, points },
        tokensUnlocked: state.tokensUnlocked || action.tokensUnlocked,
      };
    }
    case "end":
      return state.status === "playing" ? { ...state, status: "over" } : state;
    case "reset":
      return INITIAL_STATE;
  }
}

export function accuracy(state: Pick<GameState, "answered" | "correct">): number {
  return state.answered === 0 ? 0 : Math.round((state.correct / state.answered) * 100);
}
