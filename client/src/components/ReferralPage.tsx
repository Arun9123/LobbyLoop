import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, Share2 } from 'lucide-react';
import type { AuthUserProfile } from './ProfilePage';
import { CodeInput } from './shared/CodeInput';
import { Spinner } from './shared/Dialog';
import { RubyIcon } from './shared/RubyIcon';
import { getAvatar } from '../utils/avatars';

import { SERVER_URL } from '../utils/serverUrl';
import { formatCompactNumber } from '../utils/format';

interface ReferralItem {
  id: string;
  username: string;
  displayName: string;
  avatarId?: string;
  joinedAt: string;
}

interface ReferralPageProps {
  authUser: AuthUserProfile;
  onUserUpdated: (user: AuthUserProfile) => void;
  onBack: () => void;
}

const INITIAL_VISIBLE_REFERRALS = 3;

export function ReferralPage({ authUser, onUserUpdated, onBack }: ReferralPageProps) {
  const [codeCopied, setCodeCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [claimInput, setClaimInput] = useState('');
  const [claimMsg, setClaimMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [referrals, setReferrals] = useState<ReferralItem[]>([]);
  const [loadingReferrals, setLoadingReferrals] = useState(true);
  const [showAllReferrals, setShowAllReferrals] = useState(false);

  const rubiesEarned = authUser.referralCount * 150;

  useEffect(() => {
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) {
      setLoadingReferrals(false);
      return;
    }
    setLoadingReferrals(true);
    fetch(`${SERVER_URL}/api/auth/referrals`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setReferrals(d.referrals ?? []);
      })
      .catch(() => {})
      .finally(() => setLoadingReferrals(false));
  }, [authUser.referralCount]);

  const handleShareLink = async () => {
    const url = `${window.location.origin}/profile?ref=${authUser.referralCode}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join me on LobbyLoop!',
          text: `Use my referral code ${authUser.referralCode} to get +150 Rubies on LobbyLoop!`,
          url,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }
    await navigator.clipboard.writeText(url);
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 1800);
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimInput.trim() || authUser.referredBy) return;
    const token = localStorage.getItem('lobbyloop_auth_token');
    if (!token) return;
    setClaiming(true);
    setClaimMsg(null);
    try {
      const res = await fetch(`${SERVER_URL}/api/auth/referral/claim`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ referralCode: claimInput.trim() }),
      });
      const d = await res.json();
      if (!d.ok) {
        setClaimMsg({ ok: false, text: d.error || 'Could not claim code.' });
      } else if (d.user) {
        onUserUpdated(d.user);
        setClaimInput('');
        setClaimMsg({
          ok: true,
          text: `Claimed! +150 Rubies & friends with @${d.referrerUsername}`,
        });
      }
    } catch {
      setClaimMsg({ ok: false, text: 'Network error.' });
    } finally {
      setClaiming(false);
    }
  };

  const visibleReferrals = showAllReferrals
    ? referrals
    : referrals.slice(0, INITIAL_VISIBLE_REFERRALS);
  const hiddenCount = Math.max(0, referrals.length - INITIAL_VISIBLE_REFERRALS);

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
        <h1 className="text-lg font-bold text-slate-900">Invite friends</h1>
      </div>

      {/* Primary Action Card: Your Referral Code */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5">
        <div className="rounded-2xl bg-accent-50/70 border border-accent-100 p-4 space-y-3 text-center">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-accent-700">
            Your referral code
          </div>
          <div className="text-2xl font-black font-mono tracking-[0.2em] text-accent-950">
            {authUser.referralCode}
          </div>
          <p className="text-[11px] text-accent-700">
            You and your friend both get 150 Rubies when they sign up with your code.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(authUser.referralCode);
                setCodeCopied(true);
                window.setTimeout(() => setCodeCopied(false), 1800);
              }}
              className="flex-1 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-accent-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 border border-accent-200 transition-colors"
            >
              {codeCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {codeCopied ? 'Copied!' : 'Copy code'}
            </button>
            <button
              type="button"
              onClick={() => void handleShareLink()}
              className="flex-1 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              {linkCopied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              {linkCopied ? 'Link copied!' : 'Share link'}
            </button>
          </div>
        </div>
      </div>

      {/* Claim Section (above the dynamic list so it never shifts off-screen) */}
      {(!authUser.referredBy || claimMsg?.ok) && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">Have a referral code?</span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600">
              +150 rubies
              <RubyIcon className="w-3.5 h-3.5" />
            </span>
          </div>

          {authUser.referredBy && claimMsg?.ok ? (
            <div className="text-xs font-semibold text-emerald-600">{claimMsg.text}</div>
          ) : (
            <form onSubmit={handleClaim} className="space-y-2.5">
              <div className="flex flex-col min-[360px]:flex-row items-stretch min-[360px]:items-center gap-2">
                <div className="flex-1 min-w-0">
                  <CodeInput
                    value={claimInput}
                    onChange={setClaimInput}
                    accent="blue"
                    ariaLabel="Enter 6-character referral code"
                  />
                </div>
                <button
                  type="submit"
                  disabled={claiming || claimInput.trim().length < 6}
                  className="px-4 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold shrink-0 transition-colors"
                >
                  {claiming ? '...' : 'Claim'}
                </button>
              </div>
              {claimMsg && (
                <div
                  className={`text-xs font-semibold ${
                    claimMsg.ok ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {claimMsg.text}
                </div>
              )}
            </form>
          )}
        </div>
      )}

      {/* Inline Referred Friends List */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold text-slate-900">
            Your referrals ({authUser.referralCount})
          </h2>
          <span
            className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 tabular-nums shrink-0"
            title={`${rubiesEarned.toLocaleString()} Rubies earned from referrals`}
          >
            {formatCompactNumber(rubiesEarned)}
            <RubyIcon className="w-3.5 h-3.5" />
          </span>
        </div>

        {loadingReferrals ? (
          <div className="py-6 flex justify-center">
            <Spinner />
          </div>
        ) : referrals.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            No referrals yet. Share your code to invite friends!
          </p>
        ) : (
          <div className="space-y-2">
            {visibleReferrals.map((r) => {
              const av = getAvatar(r.avatarId);
              return (
                <div
                  key={r.id}
                  className="flex items-center justify-between px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200/70"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        av ? av.bg : 'bg-slate-200'
                      }`}
                    >
                      {av?.render('w-5 h-5')}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {r.displayName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">@{r.username}</div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 shrink-0">
                    +150
                    <RubyIcon className="w-3 h-3" />
                  </span>
                </div>
              );
            })}

            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllReferrals((prev) => !prev)}
                className="w-full py-2 text-xs font-semibold text-accent-600 hover:text-accent-700 transition-colors"
              >
                {showAllReferrals ? 'Show less' : `Show more (${hiddenCount} more)`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
