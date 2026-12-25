/** Ludo rules, without any drawing or timing. Randomness is passed in. */

export const COLOURS = ["red", "green", "yellow", "blue"] as const;
export type Colour = (typeof COLOURS)[number];
export type Random = () => number;

/** Steps: -1 is the yard, 0-50 the shared track, 51-55 the home column, 56 home. */
export const YARD = -1;
export const LAST_ON_TRACK = 50;
export const HOME = 56;
export const TOKENS = 4;
const TRACK = 52;

const START: Record<Colour, number> = { red: 0, green: 13, yellow: 26, blue: 39 };
/** The four starts and four stars. Nothing is captured here. */
export const SAFE_CELLS: readonly number[] = [0, 8, 13, 21, 26, 34, 39, 47];

export interface LudoGame {
  /** Colours in play, in turn order. */
  seats: Colour[];
  tokens: Record<Colour, number[]>;
  turn: Colour;
  die: number | null;
  /** Sixes rolled in a row this turn. The third ends it. */
  sixes: number;
  winner: Colour | null;
}

export interface Capture {
  colour: Colour;
  token: number;
}

/** Two players sit opposite each other. */
export const SEATS: Record<2 | 3 | 4, Colour[]> = {
  2: ["red", "yellow"],
  3: ["red", "green", "yellow"],
  4: ["red", "green", "yellow", "blue"],
};

export function newGame(seats: Colour[]): LudoGame {
  const yard = () => Array.from({ length: TOKENS }, () => YARD);
  return { seats, tokens: { red: yard(), green: yard(), yellow: yard(), blue: yard() }, turn: seats[0], die: null, sixes: 0, winner: null };
}

/** The shared track cell a token stands on, or null in the yard, home column and home. */
export function trackCell(colour: Colour, step: number): number | null {
  return step < 0 || step > LAST_ON_TRACK ? null : (START[colour] + step) % TRACK;
}

export const homeCount = (game: LudoGame, colour: Colour) => game.tokens[colour].filter((step) => step === HOME).length;

const destination = (step: number, die: number) => (step === YARD ? (die === 6 ? 0 : null) : step + die <= HOME ? step + die : null);

/** Token indexes that can move, one per position: tokens sharing a cell have the same move. */
export function legalMoves(game: LudoGame): number[] {
  const { die, sixes, winner } = game;
  if (die === null || winner || sixes >= 3) return [];
  const steps = game.tokens[game.turn];
  return steps.flatMap((step, token) => (destination(step, die) !== null && steps.indexOf(step) === token ? [token] : []));
}

export function roll(game: LudoGame, die: number): LudoGame {
  if (game.die !== null || game.winner) return game;
  return { ...game, die, sixes: die === 6 ? game.sixes + 1 : 0 };
}

const nextTurn = (game: LudoGame): LudoGame => ({
  ...game,
  die: null,
  sixes: 0,
  turn: game.seats[(game.seats.indexOf(game.turn) + 1) % game.seats.length],
});

/** Ends a roll that has no legal move. A first or second six still earns another roll. */
export function pass(game: LudoGame): LudoGame {
  return game.die === 6 && game.sixes < 3 ? { ...game, die: null } : nextTurn(game);
}

/** Opponents a token would send back by landing on `step`. Pairs hold their cell together. */
function capturesAt(game: LudoGame, step: number): Capture[] {
  const cell = trackCell(game.turn, step);
  if (cell === null || SAFE_CELLS.includes(cell)) return [];
  return game.seats.flatMap((colour) => {
    if (colour === game.turn) return [];
    const here = game.tokens[colour].flatMap((other, token) => (trackCell(colour, other) === cell ? [token] : []));
    return here.length === 1 ? [{ colour, token: here[0] }] : [];
  });
}

export const landing = (game: LudoGame, token: number) => (game.die === null ? null : destination(game.tokens[game.turn][token], game.die));

/** Plays a token. Returns null when the move isn't legal. */
export function move(game: LudoGame, token: number): { game: LudoGame; captured: Capture[] } | null {
  const to = landing(game, token);
  if (to === null || game.winner || game.sixes >= 3) return null;
  const captured = capturesAt(game, to);
  const tokens = { ...game.tokens, [game.turn]: game.tokens[game.turn].map((step, index) => (index === token ? to : step)) };
  for (const hit of captured) tokens[hit.colour] = tokens[hit.colour].map((step, index) => (index === hit.token ? YARD : step));

  const moved: LudoGame = { ...game, tokens };
  if (tokens[game.turn].every((step) => step === HOME)) return { game: { ...moved, winner: game.turn }, captured };
  const again = game.die === 6 || captured.length > 0 || to === HOME;
  return { game: again ? { ...moved, die: null } : nextTurn(moved), captured };
}

/** How many opposing tokens could hit this position with one roll. */
function threats(game: LudoGame, colour: Colour, step: number, mates: number): number {
  const cell = trackCell(colour, step);
  if (cell === null || SAFE_CELLS.includes(cell) || mates > 0) return 0;
  let count = 0;
  for (const other of game.seats) {
    if (other === colour) continue;
    for (const from of game.tokens[other]) {
      for (let die = 1; die <= 6; die++) {
        if (from >= 0 && trackCell(other, from + die) === cell) count++;
      }
    }
  }
  return count;
}

/** The computer's choice, judged from the board and its own roll only. */
export function chooseMove(game: LudoGame, random: Random): number {
  const steps = game.tokens[game.turn];
  const matesAt = (step: number, self: number) => steps.filter((other, index) => index !== self && other === step).length;
  let best = -1;
  let bestScore = -Infinity;
  for (const token of legalMoves(game)) {
    const from = steps[token];
    const to = landing(game, token) ?? from;
    let score = random() * 2;
    for (const hit of capturesAt(game, to)) score += 45 + game.tokens[hit.colour][hit.token];
    if (to === HOME) score += 40;
    else if (to > LAST_ON_TRACK && from <= LAST_ON_TRACK) score += 26;
    if (from === YARD) score += 34;
    // What each cell puts at stake grows with how far the token has come.
    score += threats(game, game.turn, from, matesAt(from, token)) * (4 + from * 0.45);
    score -= threats(game, game.turn, to, matesAt(to, token)) * (4 + to * 0.45);
    const cell = trackCell(game.turn, to);
    if (cell !== null && (SAFE_CELLS.includes(cell) || matesAt(to, token) > 0)) score += 7;
    if (from !== YARD && from <= LAST_ON_TRACK) score += from * 0.12;
    if (score > bestScore) {
      bestScore = score;
      best = token;
    }
  }
  return best;
}

/* ---------------------------------------------------------------- The board */

/** Row and column of a cell on the 15 by 15 board. */
export type Spot = readonly [row: number, col: number];

/** The shared track, clockwise from red's start. */
export const TRACK_SPOTS: readonly Spot[] = (() => {
  // One arm for red; the other three are the same shape turned a quarter each time.
  const arm: Spot[] = [[6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8]];
  const turn = ([row, col]: Spot): Spot => [col, 14 - row];
  const spots: Spot[] = [];
  let current = arm;
  for (let i = 0; i < 4; i++) {
    spots.push(...current);
    current = current.map(turn);
  }
  return spots;
})();

const YARD_CORNER: Record<Colour, Spot> = { red: [0, 0], green: [0, 9], yellow: [9, 9], blue: [9, 0] };

/** Where a token is drawn. Yard and home places depend on which of the four it is. */
export function spotOf(colour: Colour, step: number, token: number): Spot {
  if (step === YARD) {
    const [row, col] = YARD_CORNER[colour];
    return [row + 1.6 + Math.floor(token / 2) * 1.8, col + 1.6 + (token % 2) * 1.8];
  }
  if (step <= LAST_ON_TRACK) return TRACK_SPOTS[(START[colour] + step) % TRACK];
  const along = step - LAST_ON_TRACK;
  // Home tokens spread out along their own side of the centre.
  const depth = step === HOME ? 6.15 : along;
  const across = step === HOME ? 7 + (token - 1.5) * 0.42 : 7;
  switch (colour) {
    case "red":
      return [across, depth];
    case "green":
      return [depth, across];
    case "yellow":
      return [across, 14 - depth];
    case "blue":
      return [14 - depth, across];
  }
}
