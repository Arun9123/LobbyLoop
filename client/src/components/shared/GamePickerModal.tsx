import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';
import { GAME_MODULES } from '../../games/registry';

interface GamePickerModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  selectedGameId?: string;
  playerCount?: number;
  onSelect: (gameId: string) => void;
  onClose: () => void;
}

export function GamePickerModal({
  open,
  title,
  subtitle,
  selectedGameId,
  playerCount = 0,
  onSelect,
  onClose,
}: GamePickerModalProps) {
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) setSearch('');
  }, [open]);

  const roomGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GAME_MODULES.filter((g) => {
      if (!g.supportsRoom) return false;
      if (!q) return true;
      return g.name.toLowerCase().includes(q) || g.tagline.toLowerCase().includes(q);
    });
  }, [search]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in flex flex-col max-h-[82dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="text-[11px] text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pt-3 pb-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search games…"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-accent-500"
            />
          </div>
        </div>

        <div className="p-4 pt-2 grid grid-cols-2 gap-2 overflow-y-auto">
          {roomGames.map((g) => {
            const active = selectedGameId ? g.id === selectedGameId : false;
            const tooManyPlayers = playerCount > g.maxPlayers;
            return (
              <button
                key={g.id}
                type="button"
                disabled={tooManyPlayers}
                onClick={() => onSelect(g.id)}
                className={[
                  'px-3 py-2.5 rounded-2xl border text-left transition-all',
                  active
                    ? 'border-accent-500 bg-accent-50 text-accent-950'
                    : tooManyPlayers
                    ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-accent-50 hover:border-accent-200',
                ].join(' ')}
              >
                <div className="text-xs font-bold truncate">{g.name}</div>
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
          {roomGames.length === 0 && (
            <div className="col-span-2 py-6 text-center text-xs text-slate-500">
              No games match "{search.trim()}".
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
