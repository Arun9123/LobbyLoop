import { useEffect, useRef, useState } from 'react';
import { Dices, Star } from 'lucide-react';
import { RollingDie, useRollAnimation } from '../../components/shared/RollingDie';
import type { GameBoardProps } from '../../types/game';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import { getSnakeCurve, sampleCubicBezier, SnlOverlaySvg, squareCenter360 } from './Art';
import {
  LADDERS,
  SNAKES,
  squareToGridCoord,
  type SnakesAndLaddersMove,
  type SnakesAndLaddersState,
  type SnlColor,
} from './rules';

const TOKEN_HEX: Record<SnlColor, string> = {
  blue: '#4F46E5',
  red: '#F43F5E',
  emerald: '#10B981',
  amber: '#F59E0B',
};

const CELL_TINTS = ['#FEF9C3', '#DCFCE7', '#E0F2FE', '#FFE4E6', '#F3E8FF'];

interface AnimOverride {
  playerId: string;
  /** Center position in percentage (0..100) of the board */
  xPct: number;
  yPct: number;
  kind: 'walk' | 'pause' | 'ladder' | 'snake';
  hopPulse?: boolean;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function SnakesAndLaddersBoard({
  state,
  players,
  outcome,
  onMove,
  disabled = false,
  onVisualBusyChange,
  onVisualSettled,
}: GameBoardProps<SnakesAndLaddersState, SnakesAndLaddersMove>) {
  const onVisualSettledRef = useRef(onVisualSettled);
  onVisualSettledRef.current = onVisualSettled;
  const canRoll = !disabled && outcome.status === 'ongoing' && !state.winnerId;
  const lastMoveKey = state.lastMove
    ? `${state.lastMove.playerId}:${state.lastMove.from}:${state.lastMove.roll}:${state.lastMove.landed}:${state.lastMove.final}`
    : null;
  const rolling = useRollAnimation(lastMoveKey, 600);
  const rollSeedRef = useRef(0);
  const lastMoveSeenRef = useRef<string | null>(lastMoveKey);
  if (lastMoveKey !== lastMoveSeenRef.current) {
    lastMoveSeenRef.current = lastMoveKey;
    if (lastMoveKey !== null) {
      rollSeedRef.current += 1;
    }
  }

  // Visual resting positions (delayed for the moving player until animation reaches destination)
  const [visualPositions, setVisualPositions] = useState<Record<string, number>>(
    () => ({ ...state.positions })
  );
  const [animOverride, setAnimOverride] = useState<AnimOverride | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  const prevLastMoveRef = useRef(state.lastMove);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);

  const clearScheduled = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => {
    onVisualBusyChange?.(isAnimating || rolling);
  }, [isAnimating, rolling, onVisualBusyChange]);

  useEffect(() => {
    return () => {
      onVisualBusyChange?.(false);
    };
  }, [onVisualBusyChange]);

  useEffect(() => {
    return () => clearScheduled();
  }, []);

  useEffect(() => {
    const move = state.lastMove;
    if (!move || move === prevLastMoveRef.current) {
      setVisualPositions({ ...state.positions });
      return;
    }
    prevLastMoveRef.current = move;
    clearScheduled();

    // Overshoot or zero movement: let the die spin settle, then release turn
    if (move.event === 'overshoot' || move.landed === move.from) {
      setAnimOverride(null);
      setIsAnimating(true);
      const id = window.setTimeout(() => {
        setVisualPositions({ ...state.positions });
        setIsAnimating(false);
        onVisualSettledRef.current?.();
      }, 620);
      timersRef.current.push(id);
      return;
    }

    // Keep other players synced to latest state; hold the moving player at `from` while animating
    setVisualPositions({ ...state.positions, [move.playerId]: move.from });
    setIsAnimating(true);

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    const startSlide = () => {
      const isLadder = move.event === 'ladder';
      const isSnake = move.event === 'snake';
      if (!isLadder && !isSnake) {
        setAnimOverride(null);
        setVisualPositions({ ...state.positions });
        setIsAnimating(false);
        return;
      }

      const startPt = squareCenter360(move.landed);
      const endPt = squareCenter360(move.final);
      const dist = Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y);

      const snakeKeys = Object.keys(SNAKES);
      const snakeIdx = snakeKeys.indexOf(String(move.landed));
      const snakeCurve = isSnake
        ? getSnakeCurve(move.landed, move.final, Math.max(0, snakeIdx))
        : null;

      const duration = isLadder
        ? Math.min(900, Math.max(580, dist * 3.4))
        : Math.min(1150, Math.max(700, dist * 4.2));
      const startedAt = performance.now();

      const stepFrame = (now: number) => {
        const rawT = Math.min(1, (now - startedAt) / duration);
        const eased = easeInOutCubic(rawT);

        const pt = snakeCurve
          ? sampleCubicBezier(snakeCurve, eased)
          : {
              x: startPt.x + (endPt.x - startPt.x) * eased,
              y: startPt.y + (endPt.y - startPt.y) * eased,
            };

        setAnimOverride({
          playerId: move.playerId,
          xPct: (pt.x / 360) * 100,
          yPct: (pt.y / 360) * 100,
          kind: isLadder ? 'ladder' : 'snake',
        });

        if (rawT < 1) {
          rafRef.current = window.requestAnimationFrame(stepFrame);
        } else {
          rafRef.current = null;
          setAnimOverride(null);
          setVisualPositions({ ...state.positions });
          setIsAnimating(false);
          onVisualSettledRef.current?.();
        }
      };

      rafRef.current = window.requestAnimationFrame(stepFrame);
    };

    const startWalk = () => {
      const startSq = Math.max(1, move.from + 1);
      const endSq = move.landed;
      const steps: number[] = [];
      for (let sq = startSq; sq <= endSq; sq++) steps.push(sq);

      const stepMs = 210;

      const runStep = (i: number) => {
        if (i >= steps.length) {
          if (move.event === 'ladder' || move.event === 'snake') {
            const pt = squareCenter360(move.landed);
            setVisualPositions((prev) => ({ ...prev, [move.playerId]: move.landed }));
            setAnimOverride({
              playerId: move.playerId,
              xPct: (pt.x / 360) * 100,
              yPct: (pt.y / 360) * 100,
              kind: 'pause',
            });
            schedule(startSlide, 300);
          } else {
            setAnimOverride(null);
            setVisualPositions({ ...state.positions });
            setIsAnimating(false);
            onVisualSettledRef.current?.();
          }
          return;
        }

        const sq = steps[i];
        const pt = squareCenter360(sq);
        setVisualPositions((prev) => ({ ...prev, [move.playerId]: sq }));
        setAnimOverride({
          playerId: move.playerId,
          xPct: (pt.x / 360) * 100,
          yPct: (pt.y / 360) * 100,
          kind: 'walk',
          hopPulse: i % 2 === 0,
        });
        schedule(() => runStep(i + 1), stepMs);
      };

      runStep(0);
    };

    // Wait briefly so the player sees the rolled die face before moving
    schedule(startWalk, 480);
  }, [state.lastMove, state.positions]);

  const handleRoll = () => {
    if (!canRoll || rolling || isAnimating) return;
    playTapSound(520);
    triggerHaptic(24);
    onMove({ type: 'roll' });
  };

  // Precompute 100 cells ordered top-to-bottom (row 0 = top, row 9 = bottom)
  const cells: number[] = [];
  for (let row = 0; row < 10; row++) {
    const fromBottom = 9 - row;
    for (let col = 0; col < 10; col++) {
      const idxInRow = fromBottom % 2 === 0 ? col : 9 - col;
      cells.push(fromBottom * 10 + idxInRow + 1);
    }
  }

  return (
    <div className="space-y-3">
      {/* Status */}
      <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-700 text-center max-w-[360px] mx-auto truncate">
        {state.statusNote}
      </div>

      {/* 10x10 Board */}
      <div className="w-full max-w-[360px] mx-auto p-1.5 rounded-2xl bg-emerald-800 shadow-md">
        <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-white">
          <div className="grid grid-cols-10 grid-rows-10 w-full h-full">
            {cells.map((sq) => {
              const isLadderBase = LADDERS[sq] !== undefined;
              const isSnakeHead = SNAKES[sq] !== undefined;
              const isGoal = sq === 100;
              const bg = isGoal
                ? '#FDE047'
                : CELL_TINTS[(sq * 3 + Math.floor((sq - 1) / 10)) % CELL_TINTS.length];

              return (
                <div
                  key={sq}
                  className="relative flex items-start justify-start p-0.5 border border-white/70"
                  style={{ backgroundColor: bg }}
                >
                  <span
                    className={[
                      'text-[8px] sm:text-[9px] font-extrabold leading-none select-none',
                      isGoal
                        ? 'text-amber-900'
                        : isSnakeHead
                        ? 'text-rose-700'
                        : isLadderBase
                        ? 'text-emerald-800'
                        : 'text-slate-600/80',
                    ].join(' ')}
                  >
                    {sq}
                  </span>
                  {isGoal && (
                    <Star
                      className="w-3.5 h-3.5 text-amber-600 fill-amber-500 absolute bottom-0.5 right-0.5 pointer-events-none"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Snakes & Ladders SVG overlay */}
          <SnlOverlaySvg />

          {/* Player Tokens (color-coded glossy pawns, no redundant numbers) */}
          {state.playerIds.map((pid, idx) => {
            const isBeingAnimated = animOverride?.playerId === pid;
            const pos = visualPositions[pid] ?? 0;
            if (!isBeingAnimated && pos <= 0) return null;

            const color = state.colors[pid] ?? 'blue';
            const isCurrent = state.currentPlayerId === pid && !state.winnerId;

            if (isBeingAnimated && animOverride) {
              const scaleClass =
                animOverride.kind === 'walk'
                  ? 'scale-125 -translate-y-1'
                  : animOverride.kind === 'pause'
                  ? 'scale-125 ring-2 ring-amber-400'
                  : animOverride.kind === 'ladder'
                  ? 'scale-120 ring-2 ring-emerald-400'
                  : 'scale-115 ring-2 ring-rose-400';

              return (
                <div
                  key={pid}
                  className="absolute w-[10%] h-[10%] flex items-center justify-center pointer-events-none z-30"
                  style={{
                    left: `${animOverride.xPct - 5}%`,
                    top: `${animOverride.yPct - 5}%`,
                  }}
                >
                  <div
                    className={[
                      'w-[56%] h-[56%] rounded-full border-[1.5px] border-white shadow-md relative transition-transform duration-150',
                      scaleClass,
                    ].join(' ')}
                    style={{ backgroundColor: TOKEN_HEX[color] }}
                    title={players.find((p) => p.id === pid)?.name ?? `Player ${idx + 1}`}
                  >
                    <span className="absolute top-[16%] left-[20%] w-[28%] h-[28%] rounded-full bg-white/50" />
                  </div>
                </div>
              );
            }

            const { row, col } = squareToGridCoord(pos);
            const sharing = state.playerIds.filter(
              (other) => animOverride?.playerId !== other && (visualPositions[other] ?? 0) === pos
            );
            const shareIdx = sharing.indexOf(pid);
            const offsets = [
              { dx: -24, dy: -22 },
              { dx: 24, dy: -22 },
              { dx: -24, dy: 22 },
              { dx: 24, dy: 22 },
            ];
            const off = sharing.length > 1 ? offsets[shareIdx % 4] : { dx: 0, dy: 0 };

            return (
              <div
                key={pid}
                className="absolute w-[10%] h-[10%] flex items-center justify-center pointer-events-none z-20 transition-all duration-300 ease-out"
                style={{
                  left: `${col * 10}%`,
                  top: `${row * 10}%`,
                  transform: `translate(${off.dx}%, ${off.dy}%)`,
                }}
              >
                <div
                  className={[
                    'rounded-full border-[1.5px] border-white shadow-sm relative',
                    sharing.length > 1 ? 'w-[42%] h-[42%]' : 'w-[52%] h-[52%]',
                    isCurrent ? 'ring-[1.5px] ring-slate-900 scale-110' : '',
                  ].join(' ')}
                  style={{ backgroundColor: TOKEN_HEX[color] }}
                  title={players.find((p) => p.id === pid)?.name ?? `Player ${idx + 1}`}
                >
                  <span className="absolute top-[16%] left-[20%] w-[28%] h-[28%] rounded-full bg-white/45" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Roll Controls */}
      <div className="max-w-[360px] mx-auto flex items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-3.5 py-2.5 shadow-xs">
        <div className="flex items-center gap-2.5">
          {state.lastDice ? (
            <RollingDie
              value={state.lastDice}
              rolling={rolling}
              size={42}
              rollSeed={rollSeedRef.current}
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
              <Dices className="w-5 h-5" />
            </div>
          )}
          <div className="text-xs">
            <div className="font-bold text-slate-900">
              {rolling
                ? 'Rolling...'
                : isAnimating
                ? 'Moving...'
                : state.lastDice
                ? `Rolled ${state.lastDice}`
                : 'Ready'}
            </div>
            <div className="text-[11px] text-slate-500">
              {state.playerIds.some((pid) => (state.positions[pid] ?? 0) === 0)
                ? 'Start at square 0 → 100'
                : 'Exact 100 to win'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRoll}
          disabled={!canRoll || rolling || isAnimating}
          className="px-4 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
        >
          <Dices className="w-4 h-4" />
          Roll Dice
        </button>
      </div>
    </div>
  );
}
