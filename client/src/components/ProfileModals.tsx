import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Flag, Gamepad2, Trophy, Users, X } from 'lucide-react';
import { GAME_MODULES } from '../games/registry';
import { getAvatar } from '../utils/avatars';
import { getBadgeMeta } from '../utils/badgeMeta';
import { AnimatedFlame } from './shared/AnimatedFlame';
import { BadgeArt, type BadgeCategory, type BadgeLevel } from './shared/BadgeArt';
import { RubyIcon } from './shared/RubyIcon';

import { SERVER_URL } from '../utils/serverUrl';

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

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Badges ({earnedCount}/{badges.length})
          </h2>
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

        <div className="p-5 space-y-2.5 h-[420px] max-h-[65dvh] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
    </div>,
    document.body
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

  return createPortal(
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
    </div>,
    document.body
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

  return createPortal(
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
    </div>,
    document.body
  );
}

export function DailyStreakModal({
  open,
  current,
  best,
  onClose,
}: {
  open: boolean;
  current: number;
  best: number;
  onClose: () => void;
}) {
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AnimatedFlame active={current > 0} className="w-5 h-5" />
            <h2 className="text-sm font-bold text-slate-900">Daily Streak</h2>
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

        <div className="p-5 space-y-4 text-center">
          <div className="rounded-3xl bg-gradient-to-b from-amber-50 to-orange-50/50 border border-amber-200/80 py-5 px-4 flex flex-col items-center">
            <AnimatedFlame active={current > 0} className="w-20 h-20" />
            <div className="text-3xl font-black text-slate-900 mt-1 tabular-nums">
              {current} {current === 1 ? 'Day' : 'Days'}
            </div>
            <div className="text-xs font-semibold text-amber-700 mt-0.5">Current Streak</div>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 flex items-center justify-between">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Trophy className="w-4 h-4 text-amber-500" />
              Best Record
            </div>
            <div className="text-base font-black text-slate-900 tabular-nums">
              {best} {best === 1 ? 'Day' : 'Days'}
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Your streak resets at 12:00 AM local time and is claimed automatically when you open LobbyLoop.
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function BadgeDetailModal({
  badge,
  onClose,
}: {
  badge: {
    id: string;
    category: BadgeCategory;
    level: BadgeLevel;
    unlockedAt?: string;
  } | null;
  onClose: () => void;
}) {
  if (!badge) return null;

  const meta = getBadgeMeta(badge.id);
  const title = meta?.title ?? badge.id;
  const flavor = meta?.flavor ?? 'A special achievement unlocked on LobbyLoop!';
  const requirement = meta?.requirement;
  const rubyReward = meta?.rubyReward;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
            {badge.level} Badge
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 text-center space-y-3.5">
          <div className="flex justify-center">
            <BadgeArt
              category={badge.category}
              level={badge.level}
              className="w-20 h-20"
            />
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-black text-slate-900">{title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{flavor}</p>
          </div>

          {requirement && (
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-[11px] text-slate-600">
              <span className="font-bold text-slate-800">Requirement:</span> {requirement}
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] pt-1">
            {rubyReward ? (
              <span className="inline-flex items-center gap-1 font-bold text-rose-600">
                +{rubyReward}
                <RubyIcon className="w-3.5 h-3.5" />
                earned
              </span>
            ) : (
              <span />
            )}
            {badge.unlockedAt && (
              <span className="text-slate-400">
                Unlocked{' '}
                {new Date(badge.unlockedAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function LevelModal({
  open,
  xp,
  onClose,
}: {
  open: boolean;
  xp?: {
    total: number;
    level: number;
    progressXp: number;
    neededXp: number;
    levelUnlockedAt?: Record<string, string>;
  };
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'progress' | 'rules'>('progress');
  const mapScrollRef = useRef<HTMLDivElement>(null);
  if (!open) return null;

  const total = xp?.total ?? 0;
  const level = xp?.level ?? 1;
  const progressXp = xp?.progressXp ?? 0;
  const neededXp = xp?.neededXp ?? 250;
  const pct = Math.min(100, Math.round((progressXp / Math.max(1, neededXp)) * 100));

  const milestoneLevels = Array.from({ length: level + 3 }, (_, idx) => {
    const targetLevel = idx + 1;
    const requiredTotal = (targetLevel - 1) * (targetLevel - 1) * 250;
    return {
      level: targetLevel,
      requiredTotal,
      xpRemaining: Math.max(0, requiredTotal - total),
      isReached: targetLevel < level,
      isCurrent: targetLevel === level,
    };
  });

  const scrollMap = (dir: -1 | 1) => {
    mapScrollRef.current?.scrollBy({ left: dir * 180, behavior: 'smooth' });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Level &amp; XP</h2>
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
          {(['progress', 'rules'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                tab === t
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t === 'progress' ? 'Progress' : 'XP Rules'}
            </button>
          ))}
        </div>

        <div className="p-5 grid min-w-0">
          <div
            className={`col-start-1 row-start-1 min-w-0 space-y-4 ${
              tab === 'progress' ? '' : 'invisible pointer-events-none'
            }`}
          >
            <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200/80 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                    Current Level
                  </div>
                  <div className="text-2xl font-black text-slate-900">Level {level}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Total XP
                  </div>
                  <div className="text-sm font-black text-indigo-700 tabular-nums">{total}</div>
                </div>
              </div>
              <div className="h-2 w-full rounded-full bg-indigo-200/70 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="text-[11px] font-semibold text-indigo-700 tabular-nums">
                {progressXp} / {neededXp} XP to Level {level + 1}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-700">Milestone Map</div>
                <div className="hidden md:flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => scrollMap(-1)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    aria-label="Scroll milestones left"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollMap(1)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    aria-label="Scroll milestones right"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div
                ref={mapScrollRef}
                className="overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <div className="relative flex items-start min-w-max pt-1 px-1">
                  {milestoneLevels.map((m, idx) => (
                    <div key={m.level} className="flex items-start shrink-0">
                      {idx > 0 && (
                        <div className="w-8 border-t-2 border-dotted border-slate-300 mt-4 -mx-2" />
                      )}
                      <div className="flex flex-col items-center w-20 shrink-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center z-10 ${
                            m.isCurrent
                              ? 'bg-indigo-600 text-white shadow-sm ring-4 ring-indigo-100'
                              : m.isReached
                                ? 'bg-emerald-100 border border-emerald-300 text-emerald-700'
                                : 'bg-slate-100 border border-slate-300 text-slate-500'
                          }`}
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </div>
                        <div
                          className={`mt-1.5 text-[11px] font-bold ${
                            m.isCurrent
                              ? 'text-indigo-700'
                              : m.isReached
                                ? 'text-emerald-700'
                                : 'text-slate-800'
                          }`}
                        >
                          Lv {m.level}
                        </div>
                        {m.isCurrent ? (
                          <>
                            <div className="text-[10px] font-semibold text-emerald-600">Current</div>
                            {xp?.levelUnlockedAt?.[String(m.level)] && (
                              <div className="text-[9px] text-slate-400">
                                {new Date(xp.levelUnlockedAt[String(m.level)]).toLocaleDateString([], {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </div>
                            )}
                          </>
                        ) : m.isReached ? (
                          <>
                            <div className="text-[10px] font-medium text-emerald-600">Reached</div>
                            {xp?.levelUnlockedAt?.[String(m.level)] && (
                              <div className="text-[9px] text-slate-400">
                                {new Date(xp.levelUnlockedAt[String(m.level)]).toLocaleDateString([], {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <div className="text-[10px] font-medium text-slate-500 tabular-nums">
                              {m.requiredTotal.toLocaleString()} XP
                            </div>
                            <div className="text-[9px] text-slate-400 tabular-nums">
                              +{m.xpRemaining.toLocaleString()} to go
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* More to come */}
                  <div className="flex items-start shrink-0">
                    <div className="w-8 border-t-2 border-dotted border-slate-300 mt-4 -mx-2" />
                    <div className="flex flex-col items-center w-24 shrink-0">
                      <div className="w-8 h-8 rounded-full bg-slate-50 border border-dashed border-slate-300 text-slate-400 flex items-center justify-center text-xs font-bold z-10">
                        ∞
                      </div>
                      <div className="mt-1.5 text-[11px] font-semibold text-slate-500">Keep playing</div>
                      <div className="text-[9px] text-slate-400 text-center">More levels unlock as you go</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            className={`col-start-1 row-start-1 min-w-0 space-y-2.5 text-xs text-slate-600 ${
              tab === 'rules' ? '' : 'invisible pointer-events-none'
            }`}
          >
              <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3 space-y-1.5">
                <div className="font-bold text-slate-900">Multiplayer &amp; Friends</div>
                <div className="flex justify-between">
                  <span>Finish a match</span>
                  <span className="font-bold text-indigo-600">+15 XP</span>
                </div>
                <div className="flex justify-between">
                  <span>Win bonus</span>
                  <span className="font-bold text-emerald-600">+35 XP (50 total)</span>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3 space-y-1.5">
                <div className="font-bold text-slate-900">Solo &amp; Pass-and-Play</div>
                <div className="flex justify-between">
                  <span>Finish a match</span>
                  <span className="font-bold text-indigo-600">+5 XP</span>
                </div>
                <div className="flex justify-between">
                  <span>Win bonus</span>
                  <span className="font-bold text-emerald-600">+10 XP (15 total)</span>
                </div>
              </div>

              <ul className="text-[11px] text-slate-500 space-y-1 list-disc pl-4">
                <li>Daily XP cap: 300 XP per day (resets at 12:00 AM local time).</li>
                <li>Abandoned matches do not award XP.</li>
                <li>XP measures level progress only and is separate from Rubies.</li>
              </ul>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
