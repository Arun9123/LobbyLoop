import { useState } from 'react';
import { ArrowLeft, Check, Copy, Share2, Users } from 'lucide-react';
import { ReferralsModal } from './ProfileModals';
import type { AuthUserProfile } from './ProfilePage';
import { CodeInput } from './shared/CodeInput';
import { RubyIcon } from './shared/RubyIcon';

import { SERVER_URL } from '../utils/serverUrl';

interface ReferralPageProps {
  authUser: AuthUserProfile;
  onUserUpdated: (user: AuthUserProfile) => void;
  onBack: () => void;
}

export function ReferralPage({ authUser, onUserUpdated, onBack }: ReferralPageProps) {
  const [codeCopied, setCodeCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [showReferralsModal, setShowReferralsModal] = useState(false);
  const [claimInput, setClaimInput] = useState('');
  const [claimMsg, setClaimMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [claiming, setClaiming] = useState(false);

  const rubiesEarned = authUser.referralCount * 150;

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

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Invite friends, earn rubies.</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            You and your friend both get +150 Rubies when they sign up with your code.
          </p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Friends Referred</div>
            <div className="text-xl font-black text-slate-900 tabular-nums mt-0.5">
              {authUser.referralCount}
            </div>
          </div>
          <div className="rounded-2xl bg-rose-50/70 border border-rose-200/80 p-3">
            <div className="text-[11px] font-semibold text-rose-700">Rubies Earned</div>
            <div className="text-xl font-black text-slate-900 tabular-nums mt-0.5 inline-flex items-center gap-1.5">
              {rubiesEarned}
              <RubyIcon className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Your Code Section */}
        <div className="rounded-2xl bg-accent-50/70 border border-accent-100 p-4 space-y-3 text-center">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-accent-700">
            Your referral code
          </div>
          <div className="text-2xl font-black font-mono tracking-[0.2em] text-accent-950">
            {authUser.referralCode}
          </div>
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

        <button
          type="button"
          onClick={() => setShowReferralsModal(true)}
          className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Users className="w-4 h-4 text-slate-600" />
          View referrals ({authUser.referralCount})
        </button>
      </div>

      {/* Claim Section (always visible; disabled forever once claimed) */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-900">Have a referral code?</span>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600">
            +150 rubies
            <RubyIcon className="w-3.5 h-3.5" />
          </span>
        </div>

        {authUser.referredBy ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                disabled
                value="Referral code claimed"
                className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-500 cursor-not-allowed"
              />
              <button
                type="button"
                disabled
                className="px-4 py-2.5 rounded-xl bg-slate-200 text-slate-400 text-xs font-semibold cursor-not-allowed shrink-0"
              >
                Claimed
              </button>
            </div>
            {claimMsg && (
              <div className="text-xs font-semibold text-emerald-600">{claimMsg.text}</div>
            )}
          </div>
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

      <ReferralsModal
        open={showReferralsModal}
        referralCode={authUser.referralCode}
        onClose={() => setShowReferralsModal(false)}
      />
    </div>
  );
}
