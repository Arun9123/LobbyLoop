import { ArrowLeftRight } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import { HEX_SIZE, type HexDuelsMove, type HexDuelsState } from './rules';

const HEX_R = 17.5;
const SQRT3 = Math.sqrt(3);

function hexCenter(row: number, col: number): { x: number; y: number } {
  const dx = SQRT3 * HEX_R;
  const dy = 1.5 * HEX_R;
  const originX = 40;
  const originY = 38;
  return {
    x: originX + (col + row * 0.5) * dx,
    y: originY + row * dy,
  };
}

function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

export function HexDuelsBoard({
  state,
  currentPlayerId,
  players,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<HexDuelsState, HexDuelsMove>) {
  const size = state.size || HEX_SIZE;
  const activeColor = state.colors[state.currentPlayerId] ?? 'blue';
  const canSwap =
    !disabled &&
    outcome.status === 'ongoing' &&
    state.moveCount === 1 &&
    !state.swapped &&
    state.currentPlayerId === currentPlayerId;

  const winningSet = new Set(state.winningLine);

  const tl = hexCenter(0, 0);
  const tr = hexCenter(0, size - 1);
  const bl = hexCenter(size - 1, 0);
  const br = hexCenter(size - 1, size - 1);

  const viewWidth = Math.ceil(br.x + 42);
  const viewHeight = Math.ceil(br.y + 38);

  const p1 = players.find((p) => state.colors[p.id] === 'blue');
  const p2 = players.find((p) => state.colors[p.id] === 'red');

  return (
    <div className="w-full max-w-lg mx-auto space-y-3">
      {/* Side connection legend + Pie Swap action */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200/80">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
            {p1?.name ?? 'Blue'}: Top ↔ Bottom
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-50 text-rose-800 border border-rose-200/80">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            {p2?.name ?? 'Red'}: Left ↔ Right
          </span>
        </div>

        {canSwap && (
          <button
            type="button"
            onClick={() => onMove({ type: 'swap' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold border border-amber-300 transition-colors animate-pop-in"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Pie Swap
          </button>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-2.5 sm:p-4">
        <svg
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          className="w-full h-auto select-none touch-manipulation"
          role="img"
          aria-label="Hex Duels 9 by 9 board"
        >
          {/* Side connection border rails */}
          {/* Top (Blue) */}
          <line
            x1={tl.x - 18}
            y1={tl.y - 21}
            x2={tr.x + 14}
            y2={tr.y - 21}
            stroke="#4F46E5"
            strokeWidth={7}
            strokeLinecap="round"
          />
          {/* Bottom (Blue) */}
          <line
            x1={bl.x - 14}
            y1={bl.y + 21}
            x2={br.x + 18}
            y2={br.y + 21}
            stroke="#4F46E5"
            strokeWidth={7}
            strokeLinecap="round"
          />
          {/* Left (Red) */}
          <line
            x1={tl.x - 20}
            y1={tl.y - 16}
            x2={bl.x - 20}
            y2={bl.y + 16}
            stroke="#F43F5E"
            strokeWidth={7}
            strokeLinecap="round"
          />
          {/* Right (Red) */}
          <line
            x1={tr.x + 20}
            y1={tr.y - 16}
            x2={br.x + 20}
            y2={br.y + 16}
            stroke="#F43F5E"
            strokeWidth={7}
            strokeLinecap="round"
          />

          {/* Hex cells */}
          {state.board.map((cell, idx) => {
            const r = Math.floor(idx / size);
            const c = idx % size;
            const { x, y } = hexCenter(r, c);
            const isWin = winningSet.has(idx);
            const isLast = state.lastMoveIndex === idx;
            const clickable = !disabled && outcome.status === 'ongoing' && cell === null;

            const fill =
              cell === 'blue'
                ? '#4F46E5'
                : cell === 'red'
                ? '#F43F5E'
                : '#F1F5F9';

            const stroke = isWin
              ? '#FACC15'
              : cell === 'blue'
              ? '#3730A3'
              : cell === 'red'
              ? '#BE123C'
              : '#CBD5E1';

            return (
              <g
                key={idx}
                onClick={() => clickable && onMove({ type: 'place', index: idx })}
                className={clickable ? 'cursor-pointer group' : ''}
              >
                <polygon
                  points={hexPoints(x, y, HEX_R - 1.1)}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isWin ? 2.8 : 1.5}
                  className={
                    clickable
                      ? activeColor === 'blue'
                        ? 'transition-colors hover:fill-indigo-200'
                        : 'transition-colors hover:fill-rose-200'
                      : ''
                  }
                />
                {isLast && cell !== null && (
                  <circle cx={x} cy={y} r={4.2} fill="#FFFFFF" opacity={0.9} />
                )}
              </g>
            );
          })}
        </svg>

        <p className="text-[11px] text-center text-slate-500 mt-1.5">
          {canSwap
            ? 'Move 2: Place a stone anywhere or use Pie Swap to claim the opening move.'
            : state.swapped && state.moveCount === 2
            ? 'Pie Swap used! Red now places a stone.'
            : 'Build an unbroken hex chain connecting your two opposite colored edges.'}
        </p>
      </div>
    </div>
  );
}
