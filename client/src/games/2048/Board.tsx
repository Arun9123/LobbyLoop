import { useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import type { Game2048Move, Game2048State, SlideDir } from './rules';

function getTileClasses(val: number): string {
  switch (val) {
    case 0:
      return 'bg-slate-200/70 text-transparent';
    case 2:
      return 'bg-white text-slate-800 shadow-xs';
    case 4:
      return 'bg-amber-50 text-slate-800 shadow-xs';
    case 8:
      return 'bg-orange-300 text-white shadow-xs';
    case 16:
      return 'bg-orange-400 text-white shadow-xs';
    case 32:
      return 'bg-rose-400 text-white shadow-xs';
    case 64:
      return 'bg-rose-500 text-white shadow-sm';
    case 128:
      return 'bg-amber-300 text-slate-900 shadow-sm';
    case 256:
      return 'bg-amber-400 text-slate-900 shadow-sm';
    case 512:
      return 'bg-yellow-400 text-slate-900 shadow-md';
    case 1024:
      return 'bg-yellow-500 text-white shadow-md';
    case 2048:
      return 'bg-emerald-500 text-white shadow-md ring-2 ring-emerald-300';
    default:
      return 'bg-indigo-600 text-white shadow-md ring-2 ring-indigo-300';
  }
}

export function Game2048Board({
  state,
  currentPlayerId,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<Game2048State, Game2048Move>) {
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const board = state.boards[currentPlayerId] ?? state.boards[state.playerIds[0]];
  const isSolo = state.playerIds.length === 1;

  useEffect(() => {
    if (disabled || outcome.status !== 'ongoing') return;
    if (!board || board.gameOver) return;
    if (isSolo && board.reached2048 && !board.endlessMode) return;

    const onKeyDown = (e: KeyboardEvent) => {
      let dir: SlideDir | null = null;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dir = 'U';
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dir = 'R';
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dir = 'D';
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dir = 'L';
      if (dir) {
        e.preventDefault();
        onMove({ type: 'slide', dir });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, outcome.status, board, isSolo, onMove]);

  if (!board) return null;

  const show2048Choice = isSolo && board.reached2048 && !board.endlessMode && outcome.status === 'ongoing';
  const showSoloGameOver = isSolo && board.gameOver && !board.reached2048 && outcome.status === 'ongoing';
  const maxTile = Math.max(...board.grid);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (t) touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current || disabled || outcome.status !== 'ongoing') return;
    if (show2048Choice || board.gameOver) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      onMove({ type: 'slide', dir: dx > 0 ? 'R' : 'L' });
    } else {
      onMove({ type: 'slide', dir: dy > 0 ? 'D' : 'U' });
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="px-3 py-1 rounded-xl bg-amber-100 text-amber-900">
            Score: {board.score}
          </span>
          <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700">
            Best Tile: {maxTile}
          </span>
        </div>

        {isSolo && (
          <button
            type="button"
            disabled={disabled || outcome.status !== 'ongoing'}
            onClick={() => onMove({ type: 'restart' })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Board
          </button>
        )}
      </div>

      <div
        className="relative bg-slate-300/80 rounded-3xl p-3 sm:p-3.5 shadow-inner touch-none select-none"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {board.grid.map((val, idx) => (
            <div
              key={idx}
              className={[
                'aspect-square rounded-2xl flex items-center justify-center font-black tabular-nums transition-all duration-100',
                val >= 1024 ? 'text-xl sm:text-2xl' : val >= 128 ? 'text-2xl sm:text-3xl' : 'text-3xl',
                getTileClasses(val),
              ].join(' ')}
            >
              {val > 0 ? val : ''}
            </div>
          ))}
        </div>

        {show2048Choice && (
          <div className="absolute inset-0 rounded-3xl bg-slate-900/75 backdrop-blur-xs flex flex-col items-center justify-center p-5 text-center text-white space-y-3 animate-pop-in">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500 flex items-center justify-center">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold">You reached 2048!</h3>
              <p className="text-xs text-slate-200 mt-0.5">
                Claim victory now or keep merging in Endless mode.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onMove({ type: 'continue_endless' })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Keep Playing
              </button>
              <button
                type="button"
                onClick={() => onMove({ type: 'finish' })}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-xs font-semibold transition-colors"
              >
                Claim Victory
              </button>
            </div>
          </div>
        )}

        {showSoloGameOver && (
          <div className="absolute inset-0 rounded-3xl bg-slate-900/75 backdrop-blur-xs flex flex-col items-center justify-center p-5 text-center text-white space-y-3 animate-pop-in">
            <div>
              <h3 className="text-lg font-extrabold">No Moves Left!</h3>
              <p className="text-xs text-slate-200 mt-0.5">
                Final Score: {board.score} · Best Tile: {maxTile}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onMove({ type: 'restart' })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Try Again
            </button>
          </div>
        )}
      </div>

      {/* Tap slide controls + hint */}
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="text-[11px] text-slate-500">
          Swipe or press Arrow keys / WASD to slide and merge matching tiles.
        </p>
        <div className="grid grid-cols-3 gap-1 shrink-0">
          <div />
          <button
            type="button"
            disabled={disabled || outcome.status !== 'ongoing'}
            onClick={() => onMove({ type: 'slide', dir: 'U' })}
            aria-label="Slide Up"
            className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-indigo-50 text-slate-700 flex items-center justify-center disabled:opacity-40"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <div />
          <button
            type="button"
            disabled={disabled || outcome.status !== 'ongoing'}
            onClick={() => onMove({ type: 'slide', dir: 'L' })}
            aria-label="Slide Left"
            className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-indigo-50 text-slate-700 flex items-center justify-center disabled:opacity-40"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || outcome.status !== 'ongoing'}
            onClick={() => onMove({ type: 'slide', dir: 'D' })}
            aria-label="Slide Down"
            className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-indigo-50 text-slate-700 flex items-center justify-center disabled:opacity-40"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || outcome.status !== 'ongoing'}
            onClick={() => onMove({ type: 'slide', dir: 'R' })}
            aria-label="Slide Right"
            className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-indigo-50 text-slate-700 flex items-center justify-center disabled:opacity-40"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
