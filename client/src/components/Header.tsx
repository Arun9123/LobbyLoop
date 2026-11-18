import { useState } from 'react';
import { Check, Dices, Loader2, Pencil, Volume2, VolumeX } from 'lucide-react';
import type { ConnectionStatus } from '../hooks/useSocketRoom';
import type { Player } from '../types/player';
import { generateGuestName } from '../utils/identity';

interface HeaderProps {
  player: Player;
  onUpdateName: (name: string) => void;
  connectionStatus: ConnectionStatus;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onLogoClick: () => void;
}

export function Header({
  player,
  onUpdateName,
  connectionStatus,
  soundEnabled,
  onToggleSound,
  onLogoClick,
}: HeaderProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(player.name);

  const commitName = () => {
    const trimmed = draft.trim().slice(0, 20);
    if (trimmed) {
      onUpdateName(trimmed);
    } else {
      setDraft(player.name);
    }
    setEditing(false);
  };

  const rerollName = () => {
    const fresh = generateGuestName();
    setDraft(fresh);
    onUpdateName(fresh);
  };

  const showWakeBanner =
    connectionStatus === 'waking' ||
    connectionStatus === 'connecting' ||
    connectionStatus === 'reconnecting';

  return (
    <header className="sticky top-0 z-30 bg-slate-50/90 backdrop-blur-md border-b border-slate-200/70">
      <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-2.5 text-left group focus:outline-none"
        >
          <svg
            viewBox="0 0 40 40"
            fill="none"
            className="w-8 h-8 shrink-0 transition-transform group-hover:scale-105"
            aria-hidden="true"
          >
            <rect width="40" height="40" rx="11" fill="#0F172A" />
            <circle cx="16" cy="20" r="7.5" stroke="#6366F1" strokeWidth="3.2" />
            <circle cx="24" cy="20" r="7.5" stroke="#FB7185" strokeWidth="3.2" />
          </svg>
          <div>
            <span className="font-bold tracking-tight text-slate-900 text-base leading-none block">
              LobbyLoop
            </span>
            <span className="text-[11px] text-slate-500 font-medium leading-none">
              Zero-signup mini-games
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2">
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitName();
              }}
              className="flex items-center gap-1 bg-white border border-indigo-300 rounded-full pl-3 pr-1 py-1 shadow-sm"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commitName}
                maxLength={20}
                autoFocus
                className="w-24 sm:w-28 text-xs font-medium text-slate-900 bg-transparent focus:outline-none"
                aria-label="Guest display name"
              />
              <button
                type="submit"
                className="p-1 rounded-full bg-indigo-600 text-white hover:bg-indigo-700"
                aria-label="Save display name"
              >
                <Check className="w-3 h-3" />
              </button>
            </form>
          ) : (
            <div className="flex items-center bg-white border border-slate-200 rounded-full pl-3 pr-1.5 py-1 shadow-xs gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <button
                type="button"
                onClick={() => {
                  setDraft(player.name);
                  setEditing(true);
                }}
                className="flex items-center gap-1 text-xs font-semibold text-slate-800 hover:text-indigo-600 transition-colors"
                title="Edit display name"
              >
                <span className="max-w-[96px] sm:max-w-[120px] truncate">{player.name}</span>
                <Pencil className="w-3 h-3 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={rerollName}
                className="p-1 rounded-full text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
                title="Randomize guest name"
                aria-label="Randomize guest name"
              >
                <Dices className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            className="p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {showWakeBanner && (
        <div className="bg-indigo-600 text-white text-xs font-medium py-1.5 px-4 flex items-center justify-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>
            {connectionStatus === 'waking'
              ? 'Waking up game server... (Render free tier cold start may take a few seconds)'
              : connectionStatus === 'reconnecting'
              ? 'Reconnecting to room...'
              : 'Connecting to game server...'}
          </span>
        </div>
      )}
    </header>
  );
}
