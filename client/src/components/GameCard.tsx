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
        'group text-left w-full rounded-2xl p-2 bg-white border transition-all duration-150',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500',
        selected
          ? 'border-accent-500 ring-2 ring-accent-500/20 shadow-md'
          : 'border-slate-200/90 hover:border-slate-300 hover:shadow-sm',
      ].join(' ')}
    >
      <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-slate-100">
        <CardArt className="w-full h-full transition-transform duration-200 group-hover:scale-[1.03]" />
      </div>

      <div className="pt-2 px-0.5">
        <h3 className="font-bold text-slate-900 text-sm tracking-tight truncate">
          {game.name}
        </h3>
      </div>
    </button>
  );
}
