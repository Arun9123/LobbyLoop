import { ArrowLeftRight } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import { HEX_SIZE, type HexDuelsMove, type HexDuelsState } from './rules';

const HEX_R = 17.5;
const SQRT3 = Math.sqrt(3);

function hexCenter(row: number, col: number): { x: number; y: number } {
  const dx = SQRT3 * HEX_R;
  const dy = 1.5 * HEX_R;
  const originX = 36;
  const originY = 34;
  return {
    x: originX + (col + row * 0.5) * dx,
    y: originY + row * dy,
  };
}

function getHexVertices(cx: number, cy: number, r: number): Array<[number, number]> {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

function midPt(a: [number, number], b: [number, number]): [number, number] {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

function ptsToStr(pts: Array<[number, number]>): string {
  return pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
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
  const br = hexCenter(size - 1, size - 1);
  const viewWidth = Math.ceil(br.x + 36);
  const viewHeight = Math.ceil(br.y + 34);

  const p1 = players.find((p) => state.colors[p.id] === 'blue');
  const p2 = players.find((p) => state.colors[p.id] === 'red');

  const blueBorderPaths: string[] = [];
  const redBorderPaths: string[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const { x, y } = hexCenter(row, col);
      const v = getHexVertices(x, y, HEX_R);

      if (row === 0) {
        const start = col === 0 ? midPt(v[4], v[5]) : v[4];
        blueBorderPaths.push(ptsToStr([start, v[5], v[0]]));
      }
      if (row === size - 1) {
        const end = col === size - 1 ? midPt(v[2], v[1]) : v[1];
        blueBorderPaths.push(ptsToStr([v[3], v[2], end]));
      }
      if (col === 0) {
        const pts: Array<[number, number]> = [];
        if (row === 0) pts.push(midPt(v[4], v[5]));
        pts.push(v[4], v[3]);
        if (row < size - 1) pts.push(v[2]);
        redBorderPaths.push(ptsToStr(pts));
      }
      if (col === size - 1) {
        const pts: Array<[number, number]> = [];
        if (row > 0) pts.push(v[5]);
        pts.push(v[0], v[1]);
        if (row === size - 1) pts.push(midPt(v[1], v[2]));
        redBorderPaths.push(ptsToStr(pts));
      }
    }
  }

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
                  points={ptsToStr(getHexVertices(x, y, HEX_R - 0.9))}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isWin ? 2.6 : 1.4}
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

          {/* Zig-zag outer hex edge borders */}
          {blueBorderPaths.map((pts, i) => (
            <polyline
              key={`blue-edge-${i}`}
              points={pts}
              fill="none"
              stroke="#4F46E5"
              strokeWidth={4.5}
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
              strokeWidth={4.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          ))}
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
