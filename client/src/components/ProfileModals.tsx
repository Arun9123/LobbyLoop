import { useEffect, useState } from 'react';
import { Award, Gamepad2, Users, X } from 'lucide-react';
import { GAME_MODULES } from '../games/registry';
import { getAvatar } from '../utils/avatars';
import { BadgeArt, type BadgeCategory, type BadgeLevel } from './shared/BadgeArt';
import { RubyIcon } from './shared/RubyIcon';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

export interface BadgeCatalogItem {
  id: string;
  category: BadgeCategory;
  level: BadgeLevel;
  title: string;
  description: string;
  target: number;
  progress: number;
  rubyReward: number;
  unlocked: boolean;
  unlockedAt: string | null;
}

interface ReferralItem {
  id: string;
  username: string;
  displayName: string;
  avatarId?: string;
  joinedAt: string;
}

export function BadgesGalleryModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [badges, setBadges] = useState<BadgeCatalogItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'earned' | 'locked'>('all');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    setLoading(true);
    fetch(`${SERVER_URL}/api/auth/badges`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setBadges(d.badges ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  const earnedCount = badges.filter((b) => b.unlocked).length;
  const filtered = badges.filter((b) =>
    filter === 'all' ? true : filter === 'earned' ? b.unlocked : !b.unlocked
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">
              Badges ({earnedCount}/{badges.length})
            </h2>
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

        <div className="px-5 pt-3 flex items-center gap-1.5">
          {(['all', 'earned', 'locked'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors ${
                filter === tab
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-2.5 max-h-[65dvh] overflow-y-auto">
          {loading ? (
            <div className="text-xs text-slate-400 py-8 text-center">Loading badges...</div>
          ) : filtered.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center">No badges in this view yet.</div>
          ) : (
            filtered.map((b) => {
              const pct = Math.min(100, Math.round((b.progress / Math.max(1, b.target)) * 100));
              return (
                <div
                  key={b.id}
                  className={`flex items-center gap-3 p-3 rounded-2xl border ${
                    b.unlocked
                      ? 'bg-amber-50/40 border-amber-200/80'
                      : 'bg-slate-50 border-slate-200/70'
                  }`}
                >
                  <BadgeArt
                    category={b.category}
                    level={b.level}
                    locked={!b.unlocked}
                    className="w-11 h-11 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">{b.title}</span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 shrink-0">
                        +{b.rubyReward}
                        <RubyIcon className="w-3 h-3" />
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">{b.description}</p>
                    {!b.unlocked && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full bg-accent-600 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 tabular-nums">
                          {b.progress}/{b.target}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function AllGamesStatsModal({
  open,
  perGame,
  onClose,
}: {
  open: boolean;
  perGame?: Record<string, { played: number; won: number }>;
  onClose: () => void;
}) {
  if (!open) return null;

  const entries = Object.entries(perGame ?? {}).sort((a, b) => b[1].played - a[1].played);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-4 h-4 text-accent-600" />
            <h2 className="text-sm font-bold text-slate-900">Game Breakdown</h2>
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

        <div className="p-5 space-y-2 max-h-[70dvh] overflow-y-auto">
          {entries.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 text-center">No games played yet.</div>
          ) : (
            entries.map(([gid, gStats]) => {
              const gName = GAME_MODULES.find((g) => g.id === gid)?.name ?? gid;
              const winRate = gStats.played > 0 ? Math.round((gStats.won / gStats.played) * 100) : 0;
              return (
                <div
                  key={gid}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">{gName}</div>
                    <div className="text-[11px] text-slate-500">{winRate}% win rate</div>
                  </div>
                  <div className="text-right font-black text-slate-700 tabular-nums">
                    {gStats.won}W / {gStats.played}P
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function ReferralsModal({
  open,
  referralCode,
  onClose,
}: {
  open: boolean;
  referralCode: string;
  onClose: () => void;
}) {
  const [referrals, setReferrals] = useState<ReferralItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    setLoading(true);
    fetch(`${SERVER_URL}/api/auth/referrals`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setReferrals(d.referrals ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-accent-600" />
            <h2 className="text-sm font-bold text-slate-900">Your Referrals</h2>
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

        <div className="p-5 space-y-4 max-h-[70dvh] overflow-y-auto">
          <div className="rounded-2xl bg-accent-50 border border-accent-100 p-3.5 text-xs text-accent-900 space-y-1">
            <div className="font-bold inline-flex items-center gap-1.5">
              Share code <span className="font-mono">{referralCode}</span> · +150
              <RubyIcon className="w-3.5 h-3.5" />
              each!
            </div>
            <p className="text-[11px] text-accent-700">
              When a friend signs up with your code, you both earn 150 Rubies and automatically become friends.
            </p>
          </div>

          {loading ? (
            <div className="text-xs text-slate-400 py-6 text-center">Loading referrals...</div>
          ) : referrals.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 text-center">
              No referrals yet. Share your code to invite friends!
            </div>
          ) : (
            <div className="space-y-2">
              {referrals.map((r) => {
                const av = getAvatar(r.avatarId);
                return (
                  <div
                    key={r.id}
                    className="flex items-center justify-between px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200/70"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                          av ? av.bg : 'bg-slate-200'
                        }`}
                      >
                        {av?.render('w-5 h-5')}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{r.displayName}</div>
                        <div className="text-[11px] text-slate-500">@{r.username}</div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                      +150
                      <RubyIcon className="w-3 h-3" />
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
