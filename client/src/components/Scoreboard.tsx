import { ArrowLeft, Handshake, HelpCircle, RotateCcw, Trophy } from 'lucide-react';
import type { GameOutcome } from '../types/game';
import type { Player } from '../types/player';

interface ScoreboardProps {
  players: Array<Player & { score: number; connected?: boolean }>;
  currentPlayerId: string;
  viewerPlayerId?: string;
  playerColors?: Record<string, string>;
  playerStatuses?: Record<string, string>;
  outcome: GameOutcome;
  roundNumber: number;
  subtitle?: string;
  hidePlayerCards?: boolean;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onOpenTutorial?: () => void;
}

export function Scoreboard({
  players,
  currentPlayerId,
  viewerPlayerId,
  playerColors,
  playerStatuses,
  outcome,
  roundNumber,
  subtitle,
  hidePlayerCards = false,
  onPlayAgain,
  onBackToLobby,
  onOpenTutorial,
}: ScoreboardProps) {
  const winner =
    outcome.status === 'won'
      ? players.find((p) => p.id === outcome.winnerId)
      : undefined;

  return (
    <div className="w-full max-w-md mx-auto space-y-3">
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={onBackToLobby}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Lobby
        </button>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">
            Round {roundNumber}
            {subtitle ? ` · ${subtitle}` : ''}
          </span>
          {onOpenTutorial && (
            <button
              type="button"
              onClick={onOpenTutorial}
              aria-label="How to Play"
              title="How to Play"
              className="p-1 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Player Score Cards (hidden in solo 1-player games or when hidePlayerCards is true) */}
      {!hidePlayerCards && players.length > 1 && (
      <div className="grid grid-cols-2 gap-2.5">
        {players.map((p, idx) => {
          const customStatus = playerStatuses?.[p.id];
          const isTurn = !customStatus && outcome.status === 'ongoing' && p.id === currentPlayerId;
          const isWinner = outcome.status === 'won' && p.id === outcome.winnerId;

          return (
            <div
              key={p.id}
              className={[
                'rounded-2xl px-3.5 py-2.5 border transition-all',
                isWinner
                  ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-400/30'
                  : isTurn
                  ? 'bg-white border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                  : 'bg-white/80 border-slate-200/80',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={[
                      'w-2.5 h-2.5 rounded-full shrink-0',
                      playerColors?.[p.id] ?? (idx === 0 ? 'bg-indigo-600' : 'bg-rose-500'),
                      isTurn ? 'animate-pulse' : '',
                    ].join(' ')}
                  />
                  <span className="text-xs font-bold text-slate-900 truncate">
                    {p.name}
                  </span>
                </div>
                <span className="text-sm font-black text-slate-900 tabular-nums">
                  {p.score}
                </span>
              </div>
              <div className="text-[11px] font-medium mt-0.5 text-slate-500">
                {p.connected === false
                  ? 'Disconnected'
                  : isWinner
                  ? 'Winner!'
                  : customStatus
                  ? customStatus
                  : isTurn
                  ? !viewerPlayerId || viewerPlayerId === p.id
                    ? 'Your turn'
                    : 'Their turn'
                  : 'Waiting'}
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* Post-game floating bottom banner (zero layout shift) */}
      {outcome.status !== 'ongoing' && (
        <div className="fixed bottom-4 inset-x-4 z-40 flex justify-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-md rounded-2xl bg-slate-900 text-white px-4 py-3 shadow-xl border border-slate-800 flex items-center justify-between gap-3 animate-pop-in">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                {outcome.status === 'won' ? (
                  <Trophy className="w-4 h-4 text-amber-300" />
                ) : (
                  <Handshake className="w-4 h-4 text-sky-300" />
                )}
              </div>
              <div>
                <div className="text-sm font-bold leading-tight">
                  {outcome.status === 'won'
                    ? `${winner?.name ?? 'Player'} wins!`
                    : "It's a draw!"}
                </div>
                <div className="text-[11px] text-slate-300">
                  Ready for round {roundNumber + 1}?
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onPlayAgain}
              className="px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
