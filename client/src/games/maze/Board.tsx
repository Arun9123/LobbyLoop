import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Flag } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import {
  WALL_BOTTOM,
  WALL_LEFT,
  WALL_RIGHT,
  WALL_TOP,
  type MazeDir,
  type MazeMove,
  type MazeState,
} from './rules';

const OPPONENT_COLORS = ['#f43f5e', '#10b981', '#f59e0b'];

export function MazeBoard({
  state,
  currentPlayerId,
  players,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<MazeState, MazeMove>) {
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const myProgress = state.progress[currentPlayerId] ?? state.progress[state.playerIds[0]];

  useEffect(() => {
    if (disabled || outcome.status !== 'ongoing') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      let dir: MazeDir | null = null;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dir = 'U';
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dir = 'R';
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dir = 'D';
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dir = 'L';
      if (dir) {
        e.preventDefault();
        onMove({ type: 'step', dir });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, outcome.status, onMove]);

  if (!myProgress) return null;

  const size = state.size;
  const viewSize = 360;
  const pad = 12;
  const cell = (viewSize - pad * 2) / size;
  const myR = Math.floor(myProgress.pos / size);
  const myC = myProgress.pos % size;

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (t) touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current || disabled || outcome.status !== 'ongoing') return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      onMove({ type: 'step', dir: dx > 0 ? 'R' : 'L' });
    } else {
      onMove({ type: 'step', dir: dy > 0 ? 'D' : 'U' });
    }
  };

  const handleCellClick = (index: number) => {
    if (disabled || outcome.status !== 'ongoing') return;
    if (index === myProgress.pos) return;
    const r = Math.floor(index / size);
    const c = index % size;
    if (r === myR || c === myC) {
      onMove({ type: 'move_to', target: index });
    }
  };

  const opponents = players.filter((p) => p.id !== currentPlayerId);

  return (
    <div className="w-full max-w-md mx-auto space-y-3">
      <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-700">
        <span className="px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-700">
          Grid: {size}×{size}
        </span>
        <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700">
          Steps: {myProgress.steps}
        </span>
      </div>

      <div
        className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-3 sm:p-4"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <svg
          viewBox={`0 0 ${viewSize} ${viewSize}`}
          className="w-full h-auto select-none touch-none rounded-2xl bg-slate-50"
          role="img"
          aria-label="Maze board"
        >
          {/* Clickable cell targets */}
          {Array.from({ length: size * size }, (_, idx) => {
            const r = Math.floor(idx / size);
            const c = idx % size;
            const x = pad + c * cell;
            const y = pad + r * cell;
            const inTrail = myProgress.trail.includes(idx);
            const isGoal = idx === state.goal;
            const isStart = idx === state.start;
            return (
              <rect
                key={`bg-${idx}`}
                x={x}
                y={y}
                width={cell}
                height={cell}
                fill={
                  isGoal
                    ? '#d1fae5'
                    : isStart
                    ? '#e0e7ff'
                    : inTrail
                    ? '#eef2ff'
                    : 'transparent'
                }
                onClick={() => handleCellClick(idx)}
                className={r === myR || c === myC ? 'cursor-pointer' : ''}
              />
            );
          })}

          {/* Maze walls */}
          {state.walls.map((w, idx) => {
            const r = Math.floor(idx / size);
            const c = idx % size;
            const x1 = pad + c * cell;
            const y1 = pad + r * cell;
            const x2 = x1 + cell;
            const y2 = y1 + cell;
            const strokeW = size > 18 ? 2 : 2.6;
            return (
              <g key={`w-${idx}`} stroke="#1e293b" strokeWidth={strokeW} strokeLinecap="round">
                {(w & WALL_TOP) !== 0 && <line x1={x1} y1={y1} x2={x2} y2={y1} />}
                {(w & WALL_RIGHT) !== 0 && <line x1={x2} y1={y1} x2={x2} y2={y2} />}
                {(w & WALL_BOTTOM) !== 0 && <line x1={x1} y1={y2} x2={x2} y2={y2} />}
                {(w & WALL_LEFT) !== 0 && <line x1={x1} y1={y1} x2={x1} y2={y2} />}
              </g>
            );
          })}

          {/* Goal marker */}
          {(() => {
            const gr = Math.floor(state.goal / size);
            const gc = state.goal % size;
            const gx = pad + gc * cell + cell / 2;
            const gy = pad + gr * cell + cell / 2;
            return (
              <g>
                <circle cx={gx} cy={gy} r={cell * 0.34} fill="#10b981" />
                <circle
                  cx={gx}
                  cy={gy}
                  r={cell * 0.44}
                  fill="none"
                  stroke="#059669"
                  strokeWidth={1.5}
                  strokeDasharray="3 2"
                />
              </g>
            );
          })()}

          {/* Opponent markers in room races */}
          {opponents.map((opp, idx) => {
            const prog = state.progress[opp.id];
            if (!prog) return null;
            const r = Math.floor(prog.pos / size);
            const c = prog.pos % size;
            const ox = pad + c * cell + cell / 2;
            const oy = pad + r * cell + cell / 2;
            return (
              <circle
                key={`opp-${opp.id}`}
                cx={ox}
                cy={oy}
                r={cell * 0.28}
                fill={OPPONENT_COLORS[idx % OPPONENT_COLORS.length]}
                opacity={0.75}
                stroke="#ffffff"
                strokeWidth={1.5}
              />
            );
          })}

          {/* Current player marker */}
          <circle
            cx={pad + myC * cell + cell / 2}
            cy={pad + myR * cell + cell / 2}
            r={cell * 0.34}
            fill="#4f46e5"
            stroke="#ffffff"
            strokeWidth={2}
          />
        </svg>

        {/* Compact D-pad + legend */}
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="text-[11px] text-slate-500 space-y-1">
            <div className="flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5 text-emerald-600" />
              <span>Reach the green exit!</span>
            </div>
            <div>Arrow keys, WASD, swipe, or tap straight corridors.</div>
          </div>

          <div className="grid grid-cols-3 gap-1 shrink-0">
            <div />
            <button
              type="button"
              disabled={disabled || outcome.status !== 'ongoing'}
              onClick={() => onMove({ type: 'step', dir: 'U' })}
              aria-label="Move Up"
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 flex items-center justify-center transition-colors disabled:opacity-40"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              disabled={disabled || outcome.status !== 'ongoing'}
              onClick={() => onMove({ type: 'step', dir: 'L' })}
              aria-label="Move Left"
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 flex items-center justify-center transition-colors disabled:opacity-40"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={disabled || outcome.status !== 'ongoing'}
              onClick={() => onMove({ type: 'step', dir: 'D' })}
              aria-label="Move Down"
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 flex items-center justify-center transition-colors disabled:opacity-40"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={disabled || outcome.status !== 'ongoing'}
              onClick={() => onMove({ type: 'step', dir: 'R' })}
              aria-label="Move Right"
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 flex items-center justify-center transition-colors disabled:opacity-40"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
