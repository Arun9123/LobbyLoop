import { useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import {
  getCoveredHolesSet,
  GRID_SIZE,
  HOLE_COUNT,
  type NutsAndBoltsMove,
  type NutsAndBoltsState,
  type PlateColor,
} from './rules';

const PADDING = 54;
const STEP = 84;

function holeCoords(index: number): { x: number; y: number } {
  const row = Math.floor(index / GRID_SIZE);
  const col = index % GRID_SIZE;
  return {
    x: PADDING + col * STEP,
    y: PADDING + row * STEP,
  };
}

const PLATE_COLORS: Record<PlateColor, { fill: string; stroke: string; holeRing: string }> = {
  amber: { fill: '#f59e0b', stroke: '#b45309', holeRing: '#fde68a' },
  rose: { fill: '#f43f5e', stroke: '#be123c', holeRing: '#fecdd3' },
  sky: { fill: '#0ea5e9', stroke: '#0369a1', holeRing: '#bae6fd' },
  emerald: { fill: '#10b981', stroke: '#047857', holeRing: '#a7f3d0' },
  violet: { fill: '#8b5cf6', stroke: '#5b21b6', holeRing: '#ddd6fe' },
  orange: { fill: '#f97316', stroke: '#c2410c', holeRing: '#fed7aa' },
  teal: { fill: '#14b8a6', stroke: '#0f766e', holeRing: '#99f6e4' },
  indigo: { fill: '#6366f1', stroke: '#4338ca', holeRing: '#c7d2fe' },
};

export function NutsAndBoltsBoard({
  state,
  currentPlayerId,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<NutsAndBoltsState, NutsAndBoltsMove>) {
  const [selectedHole, setSelectedHole] = useState<number | null>(null);
  const board = state.boards[currentPlayerId] ?? state.boards[state.playerIds[0]];
  if (!board) return null;

  const covered = getCoveredHolesSet(board.plates);
  const remainingPlates = board.plates.filter((p) => !p.dropped).length;
  const totalPlates = board.plates.length;
  const sortedPlates = [...board.plates].sort((a, b) => a.layer - b.layer);

  const handleHoleClick = (holeIndex: number) => {
    if (disabled || outcome.status !== 'ongoing') return;

    const hasBolt = board.bolts[holeIndex] === 1;
    const isCovered = covered.has(holeIndex);

    if (selectedHole === null) {
      if (hasBolt && !isCovered) {
        setSelectedHole(holeIndex);
      }
      return;
    }

    if (selectedHole === holeIndex) {
      setSelectedHole(null);
      return;
    }

    if (hasBolt && !isCovered) {
      setSelectedHole(holeIndex);
      return;
    }

    if (!hasBolt && !isCovered) {
      onMove({ type: 'move_bolt', fromHole: selectedHole, toHole: holeIndex });
      setSelectedHole(null);
    }
  };

  const renderBolt = (holeIndex: number, trapped: boolean) => {
    const { x, y } = holeCoords(holeIndex);
    const isSelected = selectedHole === holeIndex;
    return (
      <g
        key={`bolt-${holeIndex}`}
        onClick={() => handleHoleClick(holeIndex)}
        className={trapped ? 'pointer-events-none opacity-65' : 'cursor-pointer'}
      >
        {isSelected && (
          <circle
            cx={x}
            cy={y}
            r={21}
            fill="none"
            stroke="#4f46e5"
            strokeWidth={3}
            strokeDasharray="5 3"
          />
        )}
        <circle
          cx={x}
          cy={y + 2}
          r={14.5}
          fill="#0f172a"
          opacity={0.22}
        />
        <circle
          cx={x}
          cy={y}
          r={14}
          fill={isSelected ? '#e0e7ff' : '#cbd5e1'}
          stroke={isSelected ? '#4f46e5' : '#475569'}
          strokeWidth={2.5}
        />
        <polygon
          points={`${x},${y - 7} ${x + 6},${y - 3.5} ${x + 6},${y + 3.5} ${x},${y + 7} ${x - 6},${y + 3.5} ${x - 6},${y - 3.5}`}
          fill="#64748b"
          stroke="#334155"
          strokeWidth={1.2}
        />
        <line
          x1={x - 3.5}
          y1={y}
          x2={x + 3.5}
          y2={y}
          stroke="#1e293b"
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      </g>
    );
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900">
            Plates left: {remainingPlates}/{totalPlates}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700">
            Moves: {board.moves}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || board.history.length === 0 || outcome.status !== 'ongoing'}
            onClick={() => {
              setSelectedHole(null);
              onMove({ type: 'undo' });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            type="button"
            disabled={disabled || board.moves === 0 || outcome.status !== 'ongoing'}
            onClick={() => {
              setSelectedHole(null);
              onMove({ type: 'restart' });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-3 sm:p-4">
        <svg
          viewBox="0 0 360 360"
          className="w-full h-auto select-none touch-manipulation"
          role="img"
          aria-label="Nuts and Bolts pegboard"
        >
          {/* Wooden Pegboard */}
          <rect
            x="8"
            y="8"
            width="344"
            height="344"
            rx="28"
            fill="#fef3c7"
            stroke="#d97706"
            strokeWidth="4"
          />
          <rect
            x="18"
            y="18"
            width="324"
            height="324"
            rx="22"
            fill="#fde68a"
            opacity="0.45"
          />

          {/* Recessed peg holes */}
          {Array.from({ length: HOLE_COUNT }, (_, h) => {
            const { x, y } = holeCoords(h);
            const canDropHere =
              selectedHole !== null && board.bolts[h] === 0 && !covered.has(h);
            return (
              <g
                key={`hole-${h}`}
                onClick={() => handleHoleClick(h)}
                className={canDropHere ? 'cursor-pointer' : ''}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={12}
                  fill="#92400e"
                  opacity={0.45}
                  stroke="#78350f"
                  strokeWidth={1.5}
                />
                <circle cx={x} cy={y + 1.5} r={8.5} fill="#451a03" opacity={0.35} />
                {canDropHere && (
                  <circle
                    cx={x}
                    cy={y}
                    r={16}
                    fill="rgba(79, 70, 229, 0.14)"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                )}
              </g>
            );
          })}

          {/* Trapped bolts underneath covering planks */}
          {Array.from({ length: HOLE_COUNT }, (_, h) =>
            board.bolts[h] === 1 && covered.has(h) ? renderBolt(h, true) : null
          )}

          {/* Plates ordered bottom-to-top by layer */}
          {sortedPlates.map((plate) => {
            const palette = PLATE_COLORS[plate.color];
            const pointsStr = plate.shapePath
              .map((h) => {
                const { x, y } = holeCoords(h);
                return `${x},${y}`;
              })
              .join(' ');

            return (
              <g
                key={plate.id}
                style={{
                  transition: 'transform 320ms ease, opacity 320ms ease',
                  transform: plate.dropped ? 'translateY(42px)' : 'translateY(0px)',
                  opacity: plate.dropped ? 0 : 0.93,
                  pointerEvents: plate.dropped ? 'none' : 'auto',
                }}
              >
                {/* Drop shadow */}
                <polyline
                  points={pointsStr}
                  fill="none"
                  stroke="#0f172a"
                  strokeOpacity={0.18}
                  strokeWidth={36}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  transform="translate(0, 4)"
                />
                {/* Outer border */}
                <polyline
                  points={pointsStr}
                  fill="none"
                  stroke={palette.stroke}
                  strokeWidth={36}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Plate body */}
                <polyline
                  points={pointsStr}
                  fill="none"
                  stroke={palette.fill}
                  strokeWidth={30}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Bolt holes drilled through this plate */}
                {plate.boltHoles.map((h) => {
                  const { x, y } = holeCoords(h);
                  const canDropHere =
                    selectedHole !== null && board.bolts[h] === 0 && !covered.has(h);
                  return (
                    <g
                      key={`${plate.id}-h-${h}`}
                      onClick={() => handleHoleClick(h)}
                      className={canDropHere ? 'cursor-pointer' : ''}
                    >
                      <circle
                        cx={x}
                        cy={y}
                        r={11.5}
                        fill="#78350f"
                        opacity={0.75}
                        stroke={palette.holeRing}
                        strokeWidth={2}
                      />
                      {canDropHere && (
                        <circle
                          cx={x}
                          cy={y}
                          r={16}
                          fill="rgba(79, 70, 229, 0.16)"
                          stroke="#4f46e5"
                          strokeWidth={2}
                          strokeDasharray="4 3"
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Accessible bolts on top */}
          {Array.from({ length: HOLE_COUNT }, (_, h) =>
            board.bolts[h] === 1 && !covered.has(h) ? renderBolt(h, false) : null
          )}
        </svg>

        <p className="text-[11px] text-center text-slate-500 mt-2">
          {selectedHole !== null
            ? 'Tap a highlighted empty hole to move this bolt.'
            : 'Tap any accessible bolt to unscrew it and move it to an open hole.'}
        </p>
      </div>
    </div>
  );
}
