import { ArrowLeftRight } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import { HEX_SIZE, type HexDuelsMove, type HexDuelsState } from './rules';

const HEX_R = 17;
const SQRT3 = Math.sqrt(3);

function hexCenter(row: number, col: number): { x: number; y: number } {
  const dx = 1.5 * HEX_R;
  const dy = SQRT3 * HEX_R;
  const originX = 28;
  const originY = 26;
  return {
    x: originX + col * dx,
    y: originY + (row + col * 0.5) * dy,
  };
}

function getFlatHexVertices(cx: number, cy: number, r: number): Array<[number, number]> {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

function ptsToStr(pts: Array<[number, number]>): string {
  return pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}

export function HexDuelsBoard({
  state,
  currentPlayerId,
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
  const br = hexCenter(size - 1, size - 1);
  const viewWidth = Math.ceil(br.x + 28);
  const viewHeight = Math.ceil(br.y + 26);

  const blueBorderPaths: string[] = [];
  const redBorderPaths: string[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const { x, y } = hexCenter(row, col);
      const v = getFlatHexVertices(x, y, HEX_R);

      if (row === 0) {
        const pts = col < size - 1 ? [v[4], v[5], v[0]] : [v[4], v[5]];
        blueBorderPaths.push(ptsToStr(pts));
      }
      if (row === size - 1) {
        const pts = col === 0 ? [v[2], v[1]] : [v[3], v[2], v[1]];
        blueBorderPaths.push(ptsToStr(pts));
      }
      if (col === 0) {
        redBorderPaths.push(ptsToStr([v[4], v[3], v[2]]));
      }
      if (col === size - 1) {
        redBorderPaths.push(ptsToStr([v[5], v[0], v[1]]));
      }
    }
  }

  return (
    <div className="w-full max-w-sm mx-auto space-y-2">
      {canSwap && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onMove({ type: 'swap' })}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-bold border border-amber-300 transition-colors animate-pop-in"
          >
            <ArrowLeftRight className="w-3 h-3" />
            Pie Swap
          </button>
        </div>
      )}

      <div className="p-1">
        <svg
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          className="w-full max-h-[54dvh] sm:max-h-[410px] h-auto mx-auto select-none touch-manipulation"
          role="img"
          aria-label="Hex Duels 9 by 9 board"
        >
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

            const stroke =
              cell === 'blue'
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
                  points={ptsToStr(getFlatHexVertices(x, y, HEX_R - 0.8))}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isWin ? 2.4 : 1.2}
                  className={
                    clickable
                      ? activeColor === 'blue'
                        ? 'transition-colors hover:fill-indigo-200'
                        : 'transition-colors hover:fill-rose-200'
                      : ''
                  }
                />
                {isLast && cell !== null && (
                  <circle cx={x} cy={y} r={4} fill="#FFFFFF" opacity={0.9} />
                )}
              </g>
            );
          })}

          {/* Matiks-style outer hex edge borders */}
          {blueBorderPaths.map((pts, i) => (
            <polyline
              key={`blue-edge-${i}`}
              points={pts}
              fill="none"
              stroke="#4F46E5"
              strokeWidth={3.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          ))}
          {redBorderPaths.map((pts, i) => (
            <polyline
              key={`red-edge-${i}`}
              points={pts}
              fill="none"
              stroke="#F43F5E"
              strokeWidth={3.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          ))}
        </svg>

        {(canSwap || (state.swapped && state.moveCount === 2)) && (
          <p className="text-[11px] text-center text-slate-500 mt-1">
            {canSwap
              ? 'Move 2: Place a stone anywhere or use Pie Swap to claim the opening move.'
              : 'Pie Swap used! Red now places a stone.'}
          </p>
        )}
      </div>
    </div>
  );
}
