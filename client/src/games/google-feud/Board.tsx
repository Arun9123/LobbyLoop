import { useState } from 'react';
import { ArrowRight, Search, Sparkles, X } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import {
  MAX_STRIKES,
  TOTAL_ROUNDS,
  type GoogleFeudMove,
  type GoogleFeudState,
} from './rules';

export function GoogleFeudBoard({
  state,
  currentPlayerId,
  players,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<GoogleFeudState, GoogleFeudMove>) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || state.phase !== 'guessing' || outcome.status !== 'ongoing') return;
    const trimmed = input.trim();
    if (!trimmed) return;
    onMove({ type: 'guess', text: trimmed });
    setInput('');
  };

  const revealedMap = new Map(state.revealed.map((r) => [r.rank, r]));
  const showAll = state.phase === 'round_summary' || state.phase === 'finished';
  const activePlayer = players.find((p) => p.id === state.currentPlayerId);
  const lastGuesser = state.lastGuess
    ? players.find((p) => p.id === state.lastGuess!.playerId)
    : undefined;

  return (
    <div className="w-full max-w-md mx-auto space-y-3.5">
      {/* Round & Category pill */}
      <div className="flex items-center justify-between gap-2 px-1 text-xs font-semibold">
        <span className="px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-700">
          Feud Round {state.roundNumber}/{TOTAL_ROUNDS}
        </span>
        <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700">
          Category: {state.currentPrompt.category}
        </span>
      </div>

      {/* Search Bar Prompt Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 space-y-3">
        <div className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-slate-900">
          <Search className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>{state.currentPrompt.prefix}</span>
        </div>

        {state.phase === 'guessing' ? (
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={disabled || outcome.status !== 'ongoing'}
              placeholder={
                disabled
                  ? `Waiting for ${activePlayer?.name ?? 'opponent'}...`
                  : 'Type your autocomplete guess...'
              }
              maxLength={48}
              className="flex-1 px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={disabled || !input.trim() || outcome.status !== 'ongoing'}
              className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold transition-colors shrink-0"
            >
              Guess
            </button>
          </form>
        ) : state.phase === 'round_summary' ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-indigo-50 border border-indigo-200 px-3.5 py-2.5">
            <div className="text-xs font-semibold text-indigo-900">
              Round {state.roundNumber} complete! Missed answers revealed below.
            </div>
            {!disabled ? (
              <button
                type="button"
                onClick={() => onMove({ type: 'next_round' })}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 transition-colors"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-indigo-700 shrink-0">
                Advancing...
              </span>
            )}
          </div>
        ) : null}

        {/* Strikes & Last guess feedback */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1">
            {Array.from({ length: MAX_STRIKES }, (_, i) => {
              const myStrikes = state.strikes[currentPlayerId] ?? 0;
              const hit = i < myStrikes;
              return (
                <span
                  key={i}
                  className={[
                    'w-6 h-6 rounded-lg flex items-center justify-center font-black border',
                    hit
                      ? 'bg-rose-500 border-rose-600 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-300',
                  ].join(' ')}
                >
                  <X className="w-3.5 h-3.5" strokeWidth={3} />
                </span>
              );
            })}
            <span className="ml-1 text-[11px] text-slate-500 font-medium">
              Turn strikes
            </span>
          </div>

          {state.lastGuess && (
            <span
              className={[
                'inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-semibold truncate max-w-[200px]',
                state.lastGuess.correct
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700',
              ].join(' ')}
            >
              {state.lastGuess.correct ? (
                <>
                  <Sparkles className="w-3 h-3 shrink-0" />
                  {lastGuesser?.name}: +{state.lastGuess.points.toLocaleString()}
                </>
              ) : (
                `${lastGuesser?.name}: "${state.lastGuess.guess}" ✗`
              )}
            </span>
          )}
        </div>
      </div>

      {/* Top 10 Autocomplete Board */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {state.currentPrompt.answers.map((ans, idx) => {
            const rank = idx + 1;
            const points = (11 - rank) * 1000;
            const rev = revealedMap.get(rank);
            const isRevealed = Boolean(rev);
            const isMissedReveal = !isRevealed && showAll;

            return (
              <div
                key={rank}
                className={[
                  'flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border text-xs transition-all',
                  isRevealed
                    ? 'bg-indigo-600 border-indigo-700 text-white shadow-xs animate-pop-in'
                    : isMissedReveal
                    ? 'bg-slate-100 border-slate-200 text-slate-600'
                    : 'bg-slate-50 border-slate-200/80 text-slate-400',
                ].join(' ')}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={[
                      'w-5 h-5 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0',
                      isRevealed
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/70 text-slate-600',
                    ].join(' ')}
                  >
                    {rank}
                  </span>
                  <span className="font-bold truncate capitalize">
                    {isRevealed || isMissedReveal ? ans.text : '••••••••'}
                  </span>
                </div>
                <span
                  className={[
                    'font-black tabular-nums shrink-0',
                    isRevealed ? 'text-amber-200' : 'text-slate-400',
                  ].join(' ')}
                >
                  {points.toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
