import { Bot, Smartphone, Users } from 'lucide-react';
import type { GameModule } from '../types/game';

interface GameCardProps {
  game: GameModule;
  selected?: boolean;
  onSelect: () => void;
}

export function GameCard({ game, selected = false, onSelect }: GameCardProps) {
  const CardArt = game.CardArt;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={[
        'group text-left w-full rounded-3xl p-3.5 bg-white border transition-all duration-150',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
        selected
          ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-md'
          : 'border-slate-200/90 hover:border-slate-300 hover:shadow-sm',
      ].join(' ')}
    >
      <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden mb-3 bg-slate-100">
        <CardArt className="w-full h-full transition-transform duration-200 group-hover:scale-[1.03]" />
      </div>

      <div className="flex items-start justify-between gap-2 mb-1">
        <h3 className="font-bold text-slate-900 text-base tracking-tight">{game.name}</h3>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
          {game.minPlayers === game.maxPlayers
            ? `${game.minPlayers}P`
            : `${game.minPlayers}–${game.maxPlayers}P`}
        </span>
      </div>

      <p className="text-xs text-slate-500 leading-relaxed mb-3">{game.tagline}</p>

      <div className="flex flex-wrap items-center gap-1.5">
        {game.supportsSinglePlayer && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
            <Bot className="w-3 h-3" />
            Solo
          </span>
        )}
        {game.supportsPassAndPlay && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
            <Smartphone className="w-3 h-3" />
            Pass & Play
          </span>
        )}
        {game.supportsRoom && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
            <Users className="w-3 h-3" />
            Room
          </span>
        )}
      </div>
    </button>
  );
}
