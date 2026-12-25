"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Choice, boardSize, primaryButton, quietButton } from "@/components/games/ui";
import { HOME, SEATS, TOKENS, YARD, chooseMove, homeCount, landing, legalMoves, move, newGame, pass, roll, spotOf, type Colour, type LudoGame } from "@/lib/games/ludo";
import { cn } from "@/utils/cn";
import { DieArt, LudoBoard, PAINT, TokenArt } from "./art";
import styles from "./ludo.module.css";

type Opponent = "computer" | "friends";
type Players = "2" | "3" | "4";

const OPPONENTS = [
  { id: "computer", label: "Computer" },
  { id: "friends", label: "Friends" },
] as const;
const PLAYERS = [
  { id: "2", label: "2 players" },
  { id: "3", label: "3" },
  { id: "4", label: "4" },
] as const;

/** Milliseconds each phase lasts. Every phase is one timer, so leaving the page simply holds the game. */
const PACE = { think: 600, roll: 540, stuck: 1300, choose: 500, step: 135 };

/** Against the computer the visitor plays red. */
const VISITOR: Colour = "red";

interface Table {
  game: LudoGame;
  /** `idle` waits for a roll, `walking` moves a token one cell at a time. */
  phase: "idle" | "rolling" | "stuck" | "choosing" | "walking" | "over";
  walk: { token: number; at: number; to: number } | null;
  /** Face shown on the die. */
  face: number;
  started: boolean;
  /** What just happened, for the status line. */
  note: string;
}

const setTable = (players: Players): Table => ({ game: newGame(SEATS[Number(players) as 2 | 3 | 4]), phase: "idle", walk: null, face: 6, started: false, note: "" });

const rollDie = () => 1 + Math.min(5, Math.floor(Math.random() * 6));

export function Ludo() {
  const [opponent, setOpponent] = useState<Opponent>("computer");
  const [players, setPlayers] = useState<Players>("2");
  const [table, setTableState] = useState<Table>(() => setTable("2"));
  const latest = useRef(table);
  const rootRef = useRef<HTMLDivElement>(null);
  const dieRef = useRef<HTMLButtonElement>(null);

  const { game, phase, walk, face, started, note } = table;
  const { turn } = game;
  const isComputer = useCallback((colour: Colour) => opponent === "computer" && colour !== VISITOR, [opponent]);
  const computerTurn = isComputer(turn);
  const nameOf = useCallback(
    (colour: Colour) => {
      if (opponent === "friends") return PAINT[colour].name;
      return colour === VISITOR ? "You" : players === "2" ? "Computer" : PAINT[colour].name;
    },
    [opponent, players],
  );

  const commit = useCallback((next: Table) => {
    latest.current = next;
    setTableState(next);
  }, []);

  const startRoll = useCallback(() => {
    const now = latest.current;
    if (now.phase === "idle") commit({ ...now, phase: "rolling", started: true, note: "" });
  }, [commit]);

  const startWalk = useCallback(
    (token: number) => {
      const now = latest.current;
      const to = now.phase === "choosing" && legalMoves(now.game).includes(token) ? landing(now.game, token) : null;
      if (to === null) return;
      const from = now.game.tokens[now.game.turn][token];
      const jump = from === YARD || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      commit({ ...now, phase: "walking", walk: { token, at: jump ? to : from + 1, to } });
    },
    [commit],
  );

  // One timer per phase. Hiding the page cancels it, and coming back starts that phase again.
  useEffect(() => {
    const later = (ms: number, act: () => void) => {
      const timer = window.setTimeout(act, ms);
      return () => window.clearTimeout(timer);
    };
    switch (phase) {
      case "idle":
        return computerTurn && started ? later(PACE.think, startRoll) : undefined;
      case "rolling":
        return later(PACE.roll, () => {
          const die = rollDie();
          const rolled = roll(game, die);
          const stuck = legalMoves(rolled).length === 0;
          commit({ ...latest.current, game: rolled, face: die, phase: stuck ? "stuck" : "choosing" });
        });
      case "stuck":
        return later(PACE.stuck, () => commit({ ...latest.current, game: pass(game), phase: "idle" }));
      case "choosing": {
        const moves = legalMoves(game);
        if (computerTurn) return later(PACE.choose, () => startWalk(chooseMove(game, Math.random)));
        return moves.length === 1 ? later(PACE.choose, () => startWalk(moves[0])) : undefined;
      }
      case "walking":
        return later(PACE.step, () => {
          if (!walk) return;
          if (walk.at < walk.to) {
            commit({ ...latest.current, walk: { ...walk, at: walk.at + 1 } });
            return;
          }
          const played = move(game, walk.token);
          if (!played) return;
          const hit = played.captured.map(({ colour }) => (nameOf(colour) === "You" ? "you" : nameOf(colour))).join(" and ");
          const event = hit ? `sent ${hit} back` : walk.to === HOME ? "brought a token home" : "";
          commit({
            ...latest.current,
            game: played.game,
            walk: null,
            phase: played.game.winner ? "over" : "idle",
            note: event ? `${nameOf(turn)} ${event}.` : "",
          });
        });
    }
  }, [phase, game, walk, computerTurn, started, nameOf, turn, commit, startRoll, startWalk]);

  const choosing = phase === "choosing" && !computerTurn;
  const movable = choosing ? legalMoves(game) : [];
  const mustPick = movable.length > 1;

  // The keyboard follows the game: from the die to the tokens to pick from, and back.
  useEffect(() => {
    const root = rootRef.current;
    if (!root?.contains(document.activeElement)) return;
    if (mustPick && document.activeElement === dieRef.current) root.querySelector<HTMLElement>("[data-movable]")?.focus({ preventScroll: true });
    else if (phase === "walking" && document.activeElement?.hasAttribute("data-token")) dieRef.current?.focus({ preventScroll: true });
  }, [mustPick, phase]);

  const restart = (nextPlayers: Players = players) => {
    commit(setTable(nextPlayers));
    dieRef.current?.focus({ preventScroll: true });
  };

  // Tokens on one cell stand in a ring.
  const pieces = game.seats.flatMap((colour) =>
    game.tokens[colour].map((step, token) => {
      const shown = walk && colour === turn && walk.token === token ? walk.at : step;
      return { colour, token, step: shown, spot: spotOf(colour, shown, token) };
    }),
  );
  const cellOf = (piece: (typeof pieces)[number]) => piece.spot.join();

  const canRoll = phase === "idle" && !computerTurn;
  let message: string;
  if (game.winner) message = nameOf(game.winner) === "You" ? "You win" : `${nameOf(game.winner)} wins`;
  else if (phase === "stuck") message = game.sixes === 3 ? "Three sixes, turn lost" : `Rolled ${game.die}, no move`;
  else if (choosing) message = mustPick ? `Rolled ${game.die}, pick a token` : `Rolled ${game.die}`;
  else if (canRoll) message = nameOf(turn) === "You" ? "Your turn, roll the die" : `${nameOf(turn)}, roll the die`;
  else message = nameOf(turn) === "You" ? "You are playing" : `${nameOf(turn)} is playing`;

  return (
    <div ref={rootRef} className="contents">
      <ul aria-label="Players" className="flex flex-wrap gap-2 [grid-area:score]">
        {game.seats.map((colour) => (
          <li
            key={colour}
            aria-current={colour === turn && !game.winner ? "true" : undefined}
            className="flex items-center gap-2 rounded-2xl border border-border bg-surface py-1.5 pr-3 pl-2 text-sm transition-colors duration-200 aria-[current=true]:border-foreground"
          >
            <TokenArt colour={colour} className="size-6" />
            <span className="font-medium text-foreground">{nameOf(colour)}</span>
            <span className="text-muted tabular-nums">
              {homeCount(game, colour)}/{TOKENS}
              <span className="sr-only"> home</span>
            </span>
          </li>
        ))}
      </ul>

      <div className={boardSize}>
        <div role="group" aria-label="Ludo board" className="relative aspect-square overflow-hidden rounded-3xl border border-border select-none">
          <LudoBoard seats={game.seats} />
          {pieces.map((piece) => {
            const { colour, token, step, spot } = piece;
            const group = pieces.filter((other) => cellOf(other) === cellOf(piece));
            const crowded = group.length > 1;
            const angle = (group.indexOf(piece) / group.length) * Math.PI * 2 + Math.PI / 4;
            const spread = crowded ? 0.2 : 0;
            const canMove = colour === turn && movable.includes(token);
            const walking = walk !== null && colour === turn && walk.token === token;
            const where = step === YARD ? "in the yard" : step === HOME ? "home" : `${step + 1} of ${HOME} steps`;
            return (
              <button
                key={`${colour}${token}`}
                type="button"
                data-token
                data-movable={canMove || undefined}
                data-walking={walking || undefined}
                data-crowded={(crowded && !walking) || undefined}
                data-home-bound={step === YARD || undefined}
                tabIndex={canMove ? 0 : -1}
                aria-disabled={!canMove || undefined}
                aria-label={`${PAINT[colour].name} token ${token + 1}, ${where}`}
                onClick={() => {
                  if (canMove) startWalk(token);
                }}
                className={cn(styles.token, "touch-manipulation")}
                style={{ left: `${((spot[1] + 0.5 + Math.cos(angle) * spread) / 15) * 100}%`, top: `${((spot[0] + 0.5 + Math.sin(angle) * spread) / 15) * 100}%` }}
              >
                <TokenArt colour={colour} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col items-start gap-4 [grid-area:actions]">
        <div className="flex min-h-16 items-center gap-4">
          <button
            ref={dieRef}
            type="button"
            onClick={() => {
              if (canRoll) startRoll();
            }}
            aria-disabled={!canRoll || undefined}
            aria-label={`Roll the die. It shows ${face}.`}
            className={cn("size-16 shrink-0 touch-manipulation rounded-2xl transition-[opacity,box-shadow] duration-200", canRoll ? "shadow-[0_0_0_4px_var(--accent)]" : "opacity-70")}
          >
            <span className={cn("block", phase === "rolling" && styles.rolling)}>
              <DieArt value={face} className="size-16" />
            </span>
          </button>
          <div>
            <p role="status" className="text-lg leading-snug font-semibold text-foreground">
              {message}
            </p>
            {/* Always there, so the page doesn't jump. */}
            <p aria-live="polite" className="min-h-5 text-sm text-muted">
              {note}
            </p>
          </div>
        </div>

        {started ? (
          <button type="button" onClick={() => restart()} className={game.winner ? primaryButton : quietButton}>
            <RotateCcw aria-hidden className="size-4" />
            {game.winner ? "Play again" : "New game"}
          </button>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            <Choice legend="Play against" name="ludo-opponent" options={OPPONENTS} value={opponent} onChange={setOpponent} />
            <Choice
              legend="Players"
              name="ludo-players"
              options={PLAYERS}
              value={players}
              onChange={(next) => {
                setPlayers(next);
                commit(setTable(next));
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
