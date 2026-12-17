import { ESCAPE_ROOMS } from '../rooms';
import type { RoomId } from '../types';

interface RoomSelectorProps {
  onSelectRoom: (roomId: RoomId) => void;
  disabled?: boolean;
}

export function RoomSelector({ onSelectRoom, disabled }: RoomSelectorProps) {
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
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {ESCAPE_ROOMS.map((room) => (
          <button
            key={room.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelectRoom(room.id)}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-indigo-400 hover:shadow-md disabled:opacity-50"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  style={{
                    backgroundColor: `${room.themeColor}18`,
                    color: room.themeColor,
                  }}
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

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-indigo-600">
              <span>{room.hotspots.length} Hotspots • 4 Walls</span>
              <span className="transition-transform group-hover:translate-x-1">Start →</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
