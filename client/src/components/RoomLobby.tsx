import { useState } from 'react';
import { Check, Copy, HelpCircle, LogOut, Play, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { GAME_MODULES, getGameModule } from '../games/registry';
import type { RoomState } from '../types/room';
import { HowToPlayModal } from './shared/HowToPlayModal';

interface RoomLobbyProps {
  room: RoomState;
  currentPlayerId: string;
  onStartGame: () => Promise<void>;
  onSwitchGame: (gameId: string) => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

export function RoomLobby({
  room,
  currentPlayerId,
  onStartGame,
  onSwitchGame,
  onLeaveRoom,
}: RoomLobbyProps) {
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const game = getGameModule(room.gameId);
  const hasTutorial = Boolean(game?.tutorial && game.tutorial.length > 0);
  const isHost = room.hostId === currentPlayerId;
  const canStart = game ? room.players.length >= game.minPlayers : false;

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 1000);
    } catch {
      window.prompt('Copy room code:', room.code);
    }
  };

  const copyInviteLink = async () => {
    const url = `${window.location.origin}/room/${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1000);
    } catch {
      // Fallback
      window.prompt('Copy invite link:', url);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-5">
      <div className="flex items-center justify-between">
        {room.isDirect ? (
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
              Direct Match
            </span>
            <div className="text-lg font-black text-slate-900 mt-0.5">
              Playing with Friend
            </div>
          </div>
        ) : (
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
              Room Ready
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-2xl font-black font-mono tracking-[0.2em] text-slate-900">
                {room.code}
              </span>
              <button
                type="button"
                onClick={() => void copyRoomCode()}
                aria-label="Copy room code"
                title="Copy room code"
                className="p-1.5 rounded-lg text-slate-500 hover:text-accent-600 hover:bg-accent-50 transition-colors"
              >
                {codeCopied ? (
                  <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  </span>
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        )}

        {!room.isDirect && (
          <button
            type="button"
            onClick={() => void copyInviteLink()}
            className="min-w-[112px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent-50 hover:bg-accent-100 text-accent-700 text-xs font-semibold transition-colors"
          >
            {copied ? (
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Check className="w-2.5 h-2.5" strokeWidth={3} />
              </span>
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
        )}
      </div>

      {/* Game selector (host can switch in lobby) */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <label className="block text-xs font-semibold text-slate-500">
            Game {isHost ? '(Host can switch)' : ''}
          </label>
          {hasTutorial && game && (
            <button
              type="button"
              onClick={() => setTutorialOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-600 hover:text-accent-700 transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              How to Play {game.name}
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {GAME_MODULES.filter((g) => g.supportsRoom).map((g) => {
            const active = g.id === room.gameId;
            const tooManyPlayers = room.players.length > g.maxPlayers;
            return (
              <button
                key={g.id}
                type="button"
                disabled={!isHost || tooManyPlayers}
                onClick={() => void onSwitchGame(g.id)}
                className={[
                  'px-3 py-2.5 rounded-2xl border text-left transition-all',
                  active
                    ? 'border-accent-500 bg-accent-50/70 text-accent-950'
                    : tooManyPlayers
                    ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100',
                  !isHost ? 'cursor-default opacity-85' : '',
                ].join(' ')}
              >
                <div className="text-xs font-bold">{g.name}</div>
                <div className="text-[11px] text-slate-500">
                  {tooManyPlayers
                    ? `Max ${g.maxPlayers}P`
                    : g.minPlayers === g.maxPlayers
                    ? `${g.minPlayers} Players`
                    : `${g.minPlayers}–${g.maxPlayers} Players`}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Players */}
      <div>
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
          <span>
            Players ({room.players.length}/{game?.maxPlayers ?? 2})
          </span>
          {!canStart && <span>Waiting for opponent...</span>}
        </div>

        <div className="space-y-2">
          {room.players.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/80"
            >
              <div className="flex items-center gap-2 min-w-0">
                {p.connected ? (
                  <Wifi className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                )}
                <span className="text-sm font-semibold text-slate-900 truncate">
                  {p.name}
                  {p.id === currentPlayerId ? ' (You)' : ''}
                </span>
                {p.id === room.hostId && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent-50 text-accent-700 shrink-0">
                    <ShieldCheck className="w-3 h-3" />
                    Host
                  </span>
                )}
              </div>
              {p.score > 0 && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 shrink-0">
                  {p.score} pts
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => void onLeaveRoom()}
          className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Leave
        </button>

        {isHost ? (
          <button
            type="button"
            disabled={!canStart}
            onClick={() => void onStartGame()}
            className="flex-1 py-2.5 px-4 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4" />
            {canStart ? 'Start Match' : 'Waiting for Player 2...'}
          </button>
        ) : (
          <div className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold text-center">
            Waiting for host to start...
          </div>
        )}
      </div>

      {hasTutorial && game && (
        <HowToPlayModal
          open={tutorialOpen}
          gameName={game.name}
          slides={game.tutorial!}
          onClose={() => setTutorialOpen(false)}
        />
      )}
    </div>
  );
}
