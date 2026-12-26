"use client";

import { ArrowRight, Plus, RotateCcw, Undo2, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Overlay, Stat, boardSize, primaryButton, quietButton } from "@/components/games/ui";
import { useMounted } from "@/hooks/useMounted";
import { Game2048Audio } from "@/lib/games/2048/audio";
import { createGame, keepGoing, move, readValues, settle, type Direction, type Game } from "@/lib/games/2048/engine";
import { readBest, saveBest, saveSound, useBestScore, useSound } from "@/lib/games/2048/storage";
import { cn } from "@/utils/cn";
import { Board } from "./Board";
import styles from "./board.module.css";

interface Session {
  game: Game;
  /** The board as dealt, for Restart. */
  opening: Game;
  /** Earlier positions, newest last. */
  history: Game[];
  moves: number;
  /** The record to beat, as it stood when this game began. */
  recordBefore: number;
}

const MAX_UNDO = 20;
const SWIPE_DISTANCE = 24;

const KEYS: Record<string, Direction> = {
  arrowup: "up",
  arrowdown: "down",
  arrowleft: "left",
  arrowright: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

const format = new Intl.NumberFormat("en-US");

const deal = (game: Game): Session => ({ game, opening: settle(game), history: [], moves: 0, recordBefore: readBest() });

const iconButton =
  "ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground transition-colors duration-200 hover:border-border-strong hover:text-foreground lg:ml-0";

function describe({ game, moves }: Session): string {
  if (game.status === "won") return `You made 2048. Score ${game.score}.`;
  if (game.status === "over") return `Game over. Score ${game.score}.`;
  if (!moves) return "New board. Use the arrow keys.";
  const added = game.tiles.find((tile) => tile.origin === "spawned");
  const news = added ? ` New ${added.value} in row ${added.row + 1}, column ${added.col + 1}.` : "";
  return `Score ${game.score}.${news}`;
}

/** Mounted only in the browser, because the opening board is random. */
function Play() {
  const [session, setSession] = useState<Session>(() => deal(createGame(Math.random)));
  const best = useBestScore();
  const sound = useSound();
  // Input handlers read the ref, so several quick moves in one frame all count.
  const latest = useRef(session);
  const rootRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const audio = useRef<Game2048Audio | null>(null);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);

  const { game, history, moves, recordBefore } = session;

  const commit = useCallback((next: Session) => {
    latest.current = next;
    setSession(next);
  }, []);

  const play = useCallback(
    (direction: Direction) => {
      const current = latest.current;
      const next = move(current.game, direction, Math.random);
      if (!next) return;
      saveBest(next.score);
      commit({ ...current, game: next, moves: current.moves + 1, history: [...current.history, settle(current.game)].slice(-MAX_UNDO) });

      if (!sound) return;
      const player = (audio.current ??= new Game2048Audio());
      if (next.gained) player.merge(Math.max(...next.tiles.filter((tile) => tile.origin === "merged").map((tile) => tile.value)));
      else player.slide();
      if (next.status === "won") player.win();
      if (next.status === "over") player.over();
    },
    [commit, sound],
  );

  const focusBoard = () => boardRef.current?.focus({ preventScroll: true });

  const undo = useCallback(() => {
    const current = latest.current;
    const previous = current.history.at(-1);
    if (!previous) return;
    commit({ ...current, game: previous, moves: current.moves - 1, history: current.history.slice(0, -1) });
    boardRef.current?.focus({ preventScroll: true });
  }, [commit]);

  const restart = () => {
    commit(deal(latest.current.opening));
    focusBoard();
  };
  const startNew = () => {
    commit(deal(createGame(Math.random)));
    focusBoard();
  };
  const goOn = () => {
    commit({ ...latest.current, game: keepGoing(latest.current.game) });
    focusBoard();
  };

  const toggleSound = () => {
    if (!sound) (audio.current ??= new Game2048Audio()).merge(32);
    saveSound(!sound);
  };

  // Cleared as well as closed: Next.js keeps visited pages alive, so this
  // component can come back and needs a fresh audio context then.
  useEffect(
    () => () => {
      audio.current?.dispose();
      audio.current = null;
    },
    [],
  );

  useEffect(() => {
    if (game.status !== "playing") primaryRef.current?.focus({ preventScroll: true });
  }, [game.status]);

  // Keys work without focusing the board first, but only while it is on screen
  // and focus isn't somewhere else on the page, so arrows still scroll elsewhere.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const root = rootRef.current;
      const board = boardRef.current;
      const target = event.target;
      if (!root || !board || !(target instanceof Node) || !(target === document.body || root.contains(target))) return;

      const key = event.key.toLowerCase();
      if (key === "u") {
        undo();
        return;
      }
      const direction = KEYS[key];
      if (!direction || latest.current.game.status !== "playing") return;
      const { top, bottom, height } = board.getBoundingClientRect();
      const visible = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
      if (visible < height * 0.5) return;
      event.preventDefault();
      play(direction);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [play, undo]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_DISTANCE) return;
    swipe.current = null; // One move per gesture.
    if (Math.abs(dx) > Math.abs(dy)) play(dx > 0 ? "right" : "left");
    else play(dy > 0 ? "down" : "up");
  };

  const endSwipe = () => {
    swipe.current = null;
  };

  const onPointerUp = () => {
    endSwipe();
    // Some mobile browsers only unlock audio on release, not during the swipe.
    if (sound) (audio.current ??= new Game2048Audio()).wake();
  };

  const playing = game.status === "playing";
  const scoreLine = `${format.format(game.score)} points in ${format.format(moves)} ${moves === 1 ? "move" : "moves"}`;
  const soundLabel = sound ? "Turn sound off" : "Turn sound on";

  return (
    <div ref={rootRef} className="contents">
      <div className="flex items-center gap-2.5 [grid-area:score]">
        <dl className="flex gap-2.5">
          <Stat label="Score" value={format.format(game.score)}>
            {game.gained ? (
              <span key={moves} aria-hidden className={cn(styles.gain, "absolute top-2 right-3 text-sm font-semibold text-accent-2 tabular-nums")}>
                +{format.format(game.gained)}
              </span>
            ) : null}
          </Stat>
          <Stat label="Best" value={format.format(best)} />
        </dl>
        <button type="button" onClick={toggleSound} aria-label={soundLabel} title={soundLabel} className={iconButton}>
          {sound ? <Volume2 aria-hidden className="size-5" /> : <VolumeX aria-hidden className="size-5" />}
        </button>
      </div>

      <div className={cn(boardSize, "relative")}>
        <div
          ref={boardRef}
          tabIndex={0}
          role="application"
          aria-label="2048 board. Arrow keys move the tiles."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={endSwipe}
          className={cn("rounded-3xl select-none", playing && "touch-none")}
        >
          <Board tiles={game.tiles} absorbed={game.absorbed} />
        </div>
        {game.status === "won" ? (
          <Overlay title="You made 2048" detail={scoreLine}>
            <button ref={primaryRef} type="button" onClick={goOn} className={primaryButton}>
              Keep going
              <ArrowRight aria-hidden className="size-4" />
            </button>
            <button type="button" onClick={startNew} className={quietButton}>
              New game
            </button>
          </Overlay>
        ) : null}
        {game.status === "over" ? (
          <Overlay title="No moves left" detail={game.score > recordBefore ? `New best: ${scoreLine}` : scoreLine}>
            <button ref={primaryRef} type="button" onClick={startNew} className={primaryButton}>
              New game
            </button>
            <button type="button" onClick={undo} className={quietButton}>
              <Undo2 aria-hidden className="size-4" />
              Undo last move
            </button>
          </Overlay>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-2 [grid-area:actions] sm:flex">
        <button type="button" onClick={undo} disabled={!history.length} className={quietButton}>
          <Undo2 aria-hidden className="size-4" />
          Undo
        </button>
        <button type="button" onClick={restart} disabled={!moves} title="Replay this game from its opening tiles" className={quietButton}>
          <RotateCcw aria-hidden className="size-4" />
          Restart
        </button>
        <button type="button" onClick={startNew} title="Deal new opening tiles" className={quietButton}>
          <Plus aria-hidden className="hidden size-4 sm:block" />
          New game
        </button>
      </div>

      <div className="sr-only">
        <p role="status">{describe(session)}</p>
        <table>
          <caption>Current 2048 board</caption>
          <tbody>
            {readValues(game).map((row, r) => (
              <tr key={r}>
                {row.map((value, c) => (
                  <td key={c}>{value || "empty"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Same shape as the game, so nothing jumps when it mounts. */
function Placeholder() {
  return (
    <>
      <dl className="flex gap-2.5 [grid-area:score]">
        <Stat label="Score" value={0} />
        <Stat label="Best" value={0} />
      </dl>
      <div className={boardSize}>
        <Board />
      </div>
      <div className="h-11 [grid-area:actions]" />
    </>
  );
}

export function Game2048() {
  return useMounted() ? <Play /> : <Placeholder />;
}
