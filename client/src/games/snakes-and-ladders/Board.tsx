import { useRef } from 'react';
import { Dices } from 'lucide-react';
import { RollingDie, useRollAnimation } from '../../components/shared/RollingDie';
import type { GameBoardProps } from '../../types/game';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import { SnlOverlaySvg } from './Art';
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

export function SnakesAndLaddersBoard({
  state,
  players,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<SnakesAndLaddersState, SnakesAndLaddersMove>) {
  const canRoll = !disabled && outcome.status === 'ongoing' && !state.winnerId;
  const rolling = useRollAnimation(state.lastMove, 600);
  const rollSeedRef = useRef(0);
  const lastMoveSeenRef = useRef(state.lastMove);
  if (state.lastMove !== lastMoveSeenRef.current) {
    lastMoveSeenRef.current = state.lastMove;
    rollSeedRef.current += 1;
  }

  const handleRoll = () => {
    if (!canRoll || rolling) return;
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
                </div>
              );
            })}
          </div>

          {/* Snakes & Ladders SVG overlay */}
          <SnlOverlaySvg />

          {/* Player Tokens */}
          {state.playerIds.map((pid, idx) => {
            const pos = state.positions[pid] ?? 0;
            if (pos <= 0) return null;
            const { row, col } = squareToGridCoord(pos);
            const sharing = state.playerIds.filter((other) => (state.positions[other] ?? 0) === pos);
            const shareIdx = sharing.indexOf(pid);
            const offsets = [
              { dx: -22, dy: -16 },
              { dx: 22, dy: -16 },
              { dx: -22, dy: 20 },
              { dx: 22, dy: 20 },
            ];
            const off = sharing.length > 1 ? offsets[shareIdx % 4] : { dx: 0, dy: 0 };
            const color = state.colors[pid] ?? 'blue';

            return (
              <div
                key={pid}
                className="absolute w-[10%] h-[10%] flex items-center justify-center transition-all duration-500 ease-out pointer-events-none z-20"
                style={{
                  left: `${col * 10}%`,
                  top: `${row * 10}%`,
                  transform: `translate(${off.dx}%, ${off.dy}%)`,
                }}
              >
                <div
                  className={[
                    'rounded-full border-2 border-white shadow-md flex items-center justify-center text-[8px] font-black text-white',
                    sharing.length > 1 ? 'w-[58%] h-[58%]' : 'w-[72%] h-[72%]',
                    state.currentPlayerId === pid && !state.winnerId ? 'ring-2 ring-slate-900 scale-110' : '',
                  ].join(' ')}
                  style={{ backgroundColor: TOKEN_HEX[color] }}
                  title={players.find((p) => p.id === pid)?.name ?? `P${idx + 1}`}
                >
                  {idx + 1}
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
              {rolling ? 'Rolling...' : state.lastDice ? `Rolled ${state.lastDice}` : 'Ready'}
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
          disabled={!canRoll || rolling}
          className="px-4 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
        >
          <Dices className="w-4 h-4" />
          Roll Dice
        </button>
      </div>
    </div>
  );
}
