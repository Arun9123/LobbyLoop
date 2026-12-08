import { Loader2, User } from 'lucide-react';
import type { ConnectionStatus } from '../hooks/useSocketRoom';
import type { Player } from '../types/player';
import { getAvatar } from '../utils/avatars';

interface HeaderProps {
  player: Player;
  connectionStatus: ConnectionStatus;
  onLogoClick: () => void;
  onOpenProfile: () => void;
}

export function Header({
  player,
  connectionStatus,
  onLogoClick,
  onOpenProfile,
}: HeaderProps) {
  const activeAvatar = getAvatar(player.avatarId);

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
          <img
            src="/icon.svg"
            alt="LobbyLoop"
            className="w-8 h-8 shrink-0 rounded-xl transition-transform group-hover:scale-105"
          />
          <div>
            <span className="font-bold tracking-tight text-slate-900 text-base leading-none block">
              LobbyLoop
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenProfile}
            className={[
              'w-9 h-9 rounded-full border flex items-center justify-center transition-colors',
              activeAvatar
                ? `${activeAvatar.bg} border-slate-200`
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100',
            ].join(' ')}
            title={`Profile (${player.name})`}
            aria-label="Open profile"
          >
            {activeAvatar ? activeAvatar.render('w-5 h-5') : <User className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {showWakeBanner && (
        <div className="bg-indigo-600 text-white text-xs font-medium py-1.5 px-4 flex items-center justify-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>
            {connectionStatus === 'reconnecting'
              ? 'Reconnecting to the game...'
              : 'Connecting to the game...'}
          </span>
        </div>
      )}
    </header>
  );
}
