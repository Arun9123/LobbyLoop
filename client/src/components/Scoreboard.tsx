import { ArrowLeft, Handshake, HelpCircle, RotateCcw, Trophy } from 'lucide-react';
import type { GameOutcome, PlayerCardDisplay } from '../types/game';
import type { Player } from '../types/player';

interface ScoreboardProps {
  players: Array<Player & { score: number; connected?: boolean }>;
  currentPlayerId: string;
  viewerPlayerId?: string;
  playerColors?: Record<string, string>;
  playerStatuses?: Record<string, string>;
  playerCards?: Record<string, PlayerCardDisplay | undefined>;
  outcome: GameOutcome;
  roundNumber: number;
  subtitle?: string;
  backLabel?: string;
  hidePlayerCards?: boolean;
  rematchVotes?: string[];
  rematchNeeded?: number;
  hasVotedRematch?: boolean;
  opponentLeft?: boolean;
  opponentLeftName?: string;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onOpenTutorial?: () => void;
}

export function Scoreboard({
  players,
  currentPlayerId,
  viewerPlayerId: _viewerPlayerId,
  playerColors,
  playerStatuses,
  playerCards,
  outcome,
  roundNumber,
  subtitle,
  backLabel = 'Back to Lobby',
  hidePlayerCards = false,
  rematchVotes,
  rematchNeeded,
  hasVotedRematch = false,
  opponentLeft = false,
  opponentLeftName,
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
          {backLabel}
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
              className="p-1 rounded-lg text-slate-500 hover:text-accent-600 hover:bg-accent-50 transition-colors"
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
          const card = playerCards?.[p.id];
          const statusLine = card?.subtitle ?? playerStatuses?.[p.id];
          const isTurn = !playerStatuses?.[p.id] && outcome.status === 'ongoing' && p.id === currentPlayerId;
          const isWinner = outcome.status === 'won' && p.id === outcome.winnerId;
          const dotColorClass =
            card?.dotClass ?? playerColors?.[p.id] ?? (idx === 0 ? 'bg-indigo-600' : 'bg-rose-500');

          const line2Text =
            p.connected === false
              ? 'Disconnected'
              : isWinner
              ? 'Winner!'
              : statusLine;
          const showSecondRow = Boolean(card?.metric || line2Text || card?.progressPct !== undefined);

          return (
            <div
              key={p.id}
              className={[
                'rounded-2xl px-3 py-2 border transition-all',
                isWinner
                  ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-400/30'
                  : isTurn
                  ? 'bg-white border-slate-900 ring-2 ring-slate-900/10 shadow-xs'
                  : 'bg-white/80 border-slate-200/80',
              ].join(' ')}
            >
              {/* Line 1: full width for dot + player name */}
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={[
                    'w-2.5 h-2.5 rounded-full shrink-0',
                    dotColorClass,
                    isTurn ? 'animate-pulse' : '',
                  ].join(' ')}
                />
                <span className="text-xs font-bold text-slate-900 truncate">
                  {p.name}
                </span>
              </div>

              {/* Line 2: clean metric / special status (no "Your turn / Waiting" clutter) */}
              {showSecondRow && (
                <div className="flex items-center justify-between gap-2 mt-1">
                  {line2Text ? (
                    <span
                      className={[
                        'text-[11px] font-medium truncate',
                        isWinner
                          ? 'text-emerald-700 font-bold'
                          : p.connected === false
                          ? 'text-rose-600 font-semibold'
                          : 'text-slate-500',
                      ].join(' ')}
                    >
                      {line2Text}
                    </span>
                  ) : (
                    <span />
                  )}
                  {card?.metric && (
                    <span className="text-xs font-extrabold text-slate-900 tabular-nums shrink-0">
                      {card.metric}
                    </span>
                  )}
                </div>
              )}

              {card?.progressPct !== undefined && (
                <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden mt-1.5">
                  <div
                    className={`h-full transition-all duration-300 ${card.progressBarClass ?? 'bg-indigo-600'}`}
                    style={{ width: `${Math.max(0, Math.min(100, card.progressPct))}%` }}
                  />
                </div>
              )}
              {card?.extraNode && <div className="mt-1">{card.extraNode}</div>}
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
                  {opponentLeft
                    ? `${opponentLeftName ?? 'Opponent'} left the match.`
                    : rematchVotes && rematchVotes.length > 0 && rematchNeeded
                    ? `Rematch votes: ${rematchVotes.length}/${rematchNeeded}`
                    : `Ready for round ${roundNumber + 1}?`}
                </div>
              </div>
            </div>

            {opponentLeft ? (
              <button
                type="button"
                onClick={onBackToLobby}
                className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                Leave
              </button>
            ) : (
              <button
                type="button"
                onClick={onPlayAgain}
                className={[
                  'px-3.5 py-2 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors',
                  hasVotedRematch
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-accent-600 hover:bg-accent-500',
                ].join(' ')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {hasVotedRematch
                  ? `Waiting (${rematchVotes?.length ?? 1}/${rematchNeeded ?? 2})`
                  : rematchVotes && rematchVotes.length > 0 && rematchNeeded
                  ? `Accept Rematch (${rematchVotes.length}/${rematchNeeded})`
                  : 'Play Again'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
