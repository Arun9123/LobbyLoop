import { useRef, useState } from 'react';
import { ArrowRight, Bot, Loader2, Pencil, Plus, Smartphone, Users } from 'lucide-react';
import type { GameModule } from '../types/game';
import type { Difficulty } from '../types/room';

interface ModeSelectorProps {
  game: GameModule;
  onStartSingle: (difficulty: Difficulty) => void;
  onStartPassAndPlay: (playerTwoName: string) => void;
  onCreateRoom: () => Promise<void>;
  onJoinRoom: (code: string) => Promise<void>;
  isConnecting: boolean;
}

const DIFFICULTIES: Array<{ id: Difficulty; label: string }> = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];

export function ModeSelector({
  game,
  onStartSingle,
  onStartPassAndPlay,
  onCreateRoom,
  onJoinRoom,
  isConnecting,
}: ModeSelectorProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [p2Name, setP2Name] = useState('Player 2');
  const [roomCode, setRoomCode] = useState('');
  const p2InputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            Selected Game
          </span>
          <h2 className="text-lg font-bold text-slate-900">{game.name}</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {game.supportsSinglePlayer && (
          <div className="rounded-2xl border border-slate-200 p-3.5 bg-slate-50/60">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Single Player</div>
                  <div className="text-xs text-slate-500">Play locally vs. computer bot</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onStartSingle(difficulty)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                Play
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id)}
                  className={[
                    'flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                    difficulty === d.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100',
                  ].join(' ')}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {game.supportsPassAndPlay && (
          <div className="rounded-2xl border border-slate-200 p-3.5 bg-slate-50/60">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Pass & Play</div>
                  <div className="text-xs text-slate-500">Share this screen with a friend</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onStartPassAndPlay(p2Name.trim() || 'Player 2')}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                Play
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="relative">
              <input
                ref={p2InputRef}
                type="text"
                value={p2Name}
                onChange={(e) => setP2Name(e.target.value)}
                maxLength={20}
                placeholder="Player 2 name"
                className="w-full pl-3 pr-9 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => {
                  p2InputRef.current?.focus();
                  p2InputRef.current?.select();
                }}
                aria-label="Edit Player 2 name"
                className="p-1 rounded-lg text-slate-600 hover:text-indigo-600 hover:bg-slate-100 absolute right-1.5 top-1/2 -translate-y-1/2 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {game.supportsRoom && (
          <div className="rounded-2xl border border-slate-200 p-3.5 bg-slate-50/60 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Room Multiplayer</div>
                  <div className="text-xs text-slate-500">Live 6-letter room across devices</div>
                </div>
              </div>
              <button
                type="button"
                disabled={isConnecting}
                onClick={() => void onCreateRoom()}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                {isConnecting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                Create Room
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (roomCode.trim().length === 6) {
                  void onJoinRoom(roomCode.trim().toUpperCase());
                }
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                placeholder="Enter 6-char room code"
                maxLength={6}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono uppercase placeholder:normal-case placeholder:font-sans placeholder:tracking-normal tracking-widest text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={isConnecting || roomCode.trim().length < 6}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 text-xs font-semibold text-slate-800 transition-colors"
              >
                Join
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
