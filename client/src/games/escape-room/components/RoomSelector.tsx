import { useState } from 'react';
import { ESCAPE_ROOMS } from '../rooms';
import type { RoomId } from '../types';

const DIFFICULTY_STYLES: Record<'Easy' | 'Medium' | 'Hard', string> = {
  Easy: 'bg-emerald-100 text-emerald-700',
  Medium: 'bg-amber-100 text-amber-700',
  Hard: 'bg-rose-100 text-rose-700',
};

interface RoomSelectorProps {
  playerCount?: number;
  isHost?: boolean;
  onSelectRoom: (roomId: RoomId, mode: 'coop' | 'race') => void;
  disabled?: boolean;
}

export function RoomSelector({
  playerCount = 1,
  isHost = true,
  onSelectRoom,
  disabled,
}: RoomSelectorProps) {
  const [mode, setMode] = useState<'coop' | 'race'>('coop');
  const effectiveMode: 'coop' | 'race' = playerCount <= 1 ? 'coop' : mode;
  const controlsDisabled = Boolean(disabled || !isHost);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 p-4">
      <div className="text-center">
        <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-700">
          Choose Your Episode
        </span>
        <h2 className="mt-2 text-2xl font-bold text-slate-900">Select an Escape Room</h2>
        <p className="mt-1 text-sm text-slate-600">
          Every match generates a fresh randomized seed — rotate through all 4 walls to uncover clues.
        </p>
        {!isHost && (
          <p className="mt-2 inline-block rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 border border-amber-200">
            Waiting for the host to choose the mode & episode...
          </p>
        )}
      </div>

      {playerCount > 1 && (
        <div className="mx-auto flex max-w-md rounded-2xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            disabled={controlsDisabled}
            onClick={() => setMode('coop')}
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
              effectiveMode === 'coop'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Squad Escape (Co-op)
          </button>
          <button
            type="button"
            disabled={controlsDisabled}
            onClick={() => setMode('race')}
            title={
              !isHost
                ? 'Only the host can choose the mode'
                : 'Race to escape first'
            }
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              effectiveMode === 'race'
                ? 'bg-white text-rose-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Breakout Race (Versus)
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {ESCAPE_ROOMS.map((room) => (
          <div
            key={room.id}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-indigo-400 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${DIFFICULTY_STYLES[room.difficulty]}`}
                >
                  {room.difficulty}
                </span>
                <span className="text-xs font-medium text-slate-500">~{room.estimatedTime}</span>
              </div>
              <h3 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-indigo-600">
                {room.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{room.subtitle}</p>
            </div>

            <div className="mt-5 flex items-center justify-end border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={controlsDisabled}
                onClick={() => onSelectRoom(room.id, effectiveMode)}
                className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Start
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
