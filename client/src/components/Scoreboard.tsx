import { useEffect, useState } from 'react';
import { ArrowLeft, Handshake, HelpCircle, RotateCcw, Trophy } from 'lucide-react';
import type { GameOutcome, PlayerCardDisplay } from '../types/game';
import type { Player } from '../types/player';

const PLAYER_DOT_PALETTE = [
  'bg-indigo-600',
  'bg-rose-500',
  'bg-emerald-500',
  'bg-amber-400',
];

interface ScoreboardProps {
  players: Array<Player & { score: number; connected?: boolean; disconnectDeadline?: number | null }>;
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
  technicalVictory?: boolean;
  opponentLeft?: boolean;
  opponentLeftName?: string;
  hostDisconnectDeadline?: number | null;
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
  technicalVictory = false,
  opponentLeft = false,
  opponentLeftName,
  hostDisconnectDeadline = null,
  onPlayAgain,
  onBackToLobby,
  onOpenTutorial,
}: ScoreboardProps) {
  const winner =
    outcome.status === 'won'
      ? players.find((p) => p.id === outcome.winnerId)
      : undefined;

  const hasAnyDeadline =
    Boolean(hostDisconnectDeadline) ||
    players.some((p) => p.connected === false && Boolean(p.disconnectDeadline));
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (!hasAnyDeadline) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasAnyDeadline]);

  const hostTransferSec = hostDisconnectDeadline
    ? Math.max(0, Math.ceil((hostDisconnectDeadline - nowMs) / 1000))
    : null;

  const isThree = players.length === 3;
  const isFourOrMore = players.length >= 4;
  const isCompactMode = isThree || isFourOrMore;

  const [peekPlayerId, setPeekPlayerId] = useState<string | null>(null);

  useEffect(() => {
    if (!peekPlayerId) return;
    const timer = window.setTimeout(() => setPeekPlayerId(null), 2500);
    return () => window.clearTimeout(timer);
  }, [peekPlayerId]);

  const peekPlayer = peekPlayerId
    ? players.find((p) => p.id === peekPlayerId)
    : undefined;
  const peekPlayerIdx = peekPlayer
    ? players.findIndex((p) => p.id === peekPlayer.id)
    : -1;
  const peekCard = peekPlayer ? playerCards?.[peekPlayer.id] : undefined;
  const peekDotClass = peekPlayer
    ? peekCard?.dotClass ??
      playerColors?.[peekPlayer.id] ??
      PLAYER_DOT_PALETTE[peekPlayerIdx % PLAYER_DOT_PALETTE.length]
    : 'bg-indigo-600';
  const peekStatus = peekPlayer
    ? peekPlayer.connected === false
      ? 'Disconnected'
      : outcome.status === 'won' && peekPlayer.id === outcome.winnerId
      ? 'Winner!'
      : peekCard?.subtitle ?? playerStatuses?.[peekPlayer.id]
    : undefined;

  const disconnectedPlayers = players.filter((p) => p.connected === false);
  const disconnectedNames = disconnectedPlayers.map((p) => p.name).join(', ');
  const rematchBlockedByDisconnect = disconnectedPlayers.length > 0;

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

      {/* Host disconnect transfer countdown during active gameplay */}
      {hostTransferSec !== null && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 px-3.5 py-2 text-xs font-semibold">
          Host disconnected — transferring host in {hostTransferSec}s…
        </div>
      )}

      {/* Player Score Cards (hidden in solo 1-player games or when hidePlayerCards is true) */}
      {!hidePlayerCards && players.length > 1 && (
      <div className="space-y-1.5">
        <div
          className={[
            'grid',
            isThree ? 'grid-cols-3 gap-1.5' : isFourOrMore ? 'grid-cols-2 gap-1.5' : 'grid-cols-2 gap-2.5',
          ].join(' ')}
        >
          {players.map((p, idx) => {
            const card = playerCards?.[p.id];
            const statusLine = card?.subtitle ?? playerStatuses?.[p.id];
            const isTurn = !playerStatuses?.[p.id] && outcome.status === 'ongoing' && p.id === currentPlayerId;
            const isWinner = outcome.status === 'won' && p.id === outcome.winnerId;
            const dotColorClass =
              card?.dotClass ??
              playerColors?.[p.id] ??
              PLAYER_DOT_PALETTE[idx % PLAYER_DOT_PALETTE.length];

            const disconnectSec =
              p.connected === false && p.disconnectDeadline
                ? Math.max(0, Math.ceil((p.disconnectDeadline - nowMs) / 1000))
                : null;
            const line2Text =
              p.connected === false
                ? disconnectSec !== null
                  ? `Disconnected (${disconnectSec}s)`
                  : 'Disconnected'
                : isWinner
                ? 'Winner!'
                : statusLine;
            const compactRightLabel =
              card?.metric ??
              (p.connected === false
                ? disconnectSec !== null
                  ? `Off · ${disconnectSec}s`
                  : 'Off'
                : isWinner
                ? 'Won'
                : statusLine);
            const showSecondRow =
              !isFourOrMore &&
              Boolean(card?.metric || line2Text || card?.progressPct !== undefined);

            return (
              <div
                key={p.id}
                title={p.name}
                role={isCompactMode ? 'button' : undefined}
                tabIndex={isCompactMode ? 0 : undefined}
                onClick={
                  isCompactMode
                    ? () => setPeekPlayerId((prev) => (prev === p.id ? null : p.id))
                    : undefined
                }
                onKeyDown={
                  isCompactMode
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setPeekPlayerId((prev) => (prev === p.id ? null : p.id));
                        }
                      }
                    : undefined
                }
                className={[
                  'border transition-all min-w-0',
                  isFourOrMore
                    ? 'rounded-xl px-2.5 py-1.5'
                    : isThree
                    ? 'rounded-xl px-2 py-1.5'
                    : 'rounded-2xl px-3 py-2',
                  isCompactMode ? 'cursor-pointer active:scale-[0.98]' : '',
                  isWinner
                    ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-400/30'
                    : isTurn
                    ? 'bg-white border-slate-900 ring-2 ring-slate-900/10 shadow-xs'
                    : 'bg-white/80 border-slate-200/80',
                ].join(' ')}
              >
                {/* Line 1: dot + truncated player name (+ pinned metric in 4+ player pill mode) */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={[
                      isCompactMode ? 'w-2 h-2' : 'w-2.5 h-2.5',
                      'rounded-full shrink-0',
                      dotColorClass,
                      isTurn ? 'animate-pulse' : '',
                    ].join(' ')}
                  />
                  <span
                    className={[
                      'font-bold text-slate-900 truncate min-w-0 flex-1',
                      isThree ? 'text-[11px]' : 'text-xs',
                    ].join(' ')}
                  >
                    {p.name}
                  </span>
                  {isFourOrMore && compactRightLabel && (
                    <span
                      className={[
                        'text-[11px] font-bold tabular-nums shrink-0 max-w-[4.5rem] truncate',
                        isWinner
                          ? 'text-emerald-700'
                          : p.connected === false
                          ? 'text-rose-600'
                          : 'text-slate-600',
                      ].join(' ')}
                    >
                      {compactRightLabel}
                    </span>
                  )}
                </div>

                {/* Line 2: clean metric / special status (shown for 2-player and 3-player cards) */}
                {showSecondRow && (
                  <div className={['flex items-center justify-between gap-1.5', isThree ? 'mt-0.5' : 'mt-1'].join(' ')}>
                    {line2Text ? (
                      <span
                        className={[
                          isThree ? 'text-[10px]' : 'text-[11px]',
                          'font-medium truncate min-w-0',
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
                      <span
                        className={[
                          isThree ? 'text-[11px]' : 'text-xs',
                          'font-extrabold text-slate-900 tabular-nums shrink-0',
                        ].join(' ')}
                      >
                        {card.metric}
                      </span>
                    )}
                  </div>
                )}

                {card?.progressPct !== undefined && (
                  <div
                    className={[
                      'w-full rounded-full bg-slate-200 overflow-hidden',
                      isCompactMode ? 'h-1 mt-1' : 'h-1.5 mt-1.5',
                    ].join(' ')}
                  >
                    <div
                      className={`h-full transition-all duration-300 ${card.progressBarClass ?? 'bg-indigo-600'}`}
                      style={{ width: `${Math.max(0, Math.min(100, card.progressPct))}%` }}
                    />
                  </div>
                )}
                {!isFourOrMore && card?.extraNode && <div className="mt-1">{card.extraNode}</div>}
              </div>
            );
          })}
        </div>

        {/* Mobile tap-to-peek full username banner for compact 3/4+ player cards */}
        {isCompactMode && peekPlayer && (
          <div
            role="status"
            onClick={() => setPeekPlayerId(null)}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 text-white px-3 py-1.5 text-xs shadow-sm cursor-pointer animate-pop-in"
          >
            <span className={`w-2 h-2 rounded-full shrink-0 ${peekDotClass}`} />
            <span className="font-bold truncate">{peekPlayer.name}</span>
            {(peekCard?.metric || peekStatus) && (
              <span className="text-slate-300 shrink-0 tabular-nums">
                · {peekCard?.metric ?? peekStatus}
              </span>
            )}
          </div>
        )}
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
                  {technicalVictory
                    ? 'You win! (Technical Victory)'
                    : outcome.status === 'won'
                    ? `${winner?.name ?? 'Player'} wins!`
                    : "It's a draw!"}
                </div>
                <div className="text-[11px] text-slate-300">
                  {technicalVictory
                    ? `${opponentLeftName ? `${opponentLeftName} left` : 'Everyone else left'} · No rewards awarded`
                    : opponentLeft
                    ? `${opponentLeftName ?? 'Opponent'} left the match.`
                    : rematchBlockedByDisconnect
                    ? `Waiting for ${disconnectedNames} to reconnect…`
                    : rematchVotes && rematchVotes.length > 0 && rematchNeeded
                    ? `Rematch votes: ${rematchVotes.length}/${rematchNeeded}`
                    : `Ready for round ${roundNumber + 1}?`}
                </div>
              </div>
            </div>

            {technicalVictory || opponentLeft ? (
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
                disabled={rematchBlockedByDisconnect}
                onClick={onPlayAgain}
                className={[
                  'px-3.5 py-2 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
                  hasVotedRematch
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-accent-600 hover:bg-accent-500',
                ].join(' ')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {rematchBlockedByDisconnect
                  ? 'Waiting…'
                  : hasVotedRematch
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
