import { ArrowLeft, Clock, Flame, Gamepad2, Trophy } from 'lucide-react';
import { GAME_MODULES } from '../games/registry';
import type { AuthUserProfile } from './ProfilePage';

interface AnalyticsPageProps {
  authUser: AuthUserProfile;
  onBack: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h ${mins % 60}m`;
  return `${mins}m`;
}

export function AnalyticsPage({ authUser, onBack }: AnalyticsPageProps) {
  const { stats } = authUser;
  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;

  const perGameEntries = Object.entries(stats.perGame ?? {})
    .map(([gid, gStats]) => {
      const name = GAME_MODULES.find((g) => g.id === gid)?.name ?? gid;
      const rate = gStats.played > 0 ? Math.round((gStats.won / gStats.played) * 100) : 0;
      return { gid, name, played: gStats.played, won: gStats.won, rate };
    })
    .sort((a, b) => b.played - a.played);

  const mostPlayed = perGameEntries[0];
  const bestWinRate = [...perGameEntries]
    .filter((g) => g.played >= 3)
    .sort((a, b) => b.rate - a.rate)[0];

  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="p-2 -ml-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-lg font-bold text-slate-900">Analytics</h1>
      </div>

      {/* Overview Grid */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-4">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Matches Played</div>
            <div className="text-xl font-black text-slate-900 tabular-nums mt-0.5">
              {stats.gamesPlayed}
            </div>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-3">
            <div className="text-[11px] font-semibold text-emerald-700">Total Wins</div>
            <div className="text-xl font-black text-emerald-700 tabular-nums mt-0.5">
              {stats.gamesWon}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
            <div className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              Win Streak
            </div>
            <div className="text-base font-black text-slate-900 tabular-nums mt-0.5">
              {stats.currentStreak}{' '}
              <span className="text-xs font-semibold text-slate-400">
                · Best {stats.bestStreak}
              </span>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
            <div className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-indigo-500" />
              Time Played
            </div>
            <div className="text-base font-black text-slate-900 tabular-nums mt-0.5">
              {formatDuration(stats.totalTimeSeconds)}
            </div>
          </div>
        </div>

        {/* Overall Win Rate Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700">Overall Win Rate</span>
            <span className="font-black text-emerald-600 tabular-nums">{winRate}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${winRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* Highlights */}
      {(mostPlayed || bestWinRate) && (
        <div className="grid grid-cols-2 gap-2.5">
          {mostPlayed && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
                <Gamepad2 className="w-3.5 h-3.5 text-accent-600" />
                Most Played
              </div>
              <div className="text-xs font-bold text-slate-900 truncate">{mostPlayed.name}</div>
              <div className="text-[11px] text-slate-500">{mostPlayed.played} matches</div>
            </div>
          )}
          {bestWinRate && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                Best Game
              </div>
              <div className="text-xs font-bold text-slate-900 truncate">{bestWinRate.name}</div>
              <div className="text-[11px] text-emerald-600 font-semibold">
                {bestWinRate.rate}% win rate
              </div>
            </div>
          )}
        </div>
      )}

      {/* Per-Game Breakdown */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          By Game ({perGameEntries.length})
        </h2>
        {perGameEntries.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            Play some matches to see your per-game stats!
          </p>
        ) : (
          <div className="space-y-3">
            {perGameEntries.map((g) => (
              <div key={g.gid} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">{g.name}</span>
                  <span className="text-[11px] font-bold text-slate-600 tabular-nums">
                    {g.won}W / {g.played}P ({g.rate}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-accent-600 rounded-full transition-all"
                    style={{ width: `${g.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
