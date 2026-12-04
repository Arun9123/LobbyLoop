import { useState } from 'react';
import { ArrowLeft, Check, Copy, Dices, Fingerprint, LogOut, ShieldCheck } from 'lucide-react';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import type { Player } from '../types/player';
import { AVATARS, getAvatar } from '../utils/avatars';
import { generateGuestName } from '../utils/identity';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

export interface AuthUserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarId?: string;
  referralCode: string;
  referralCount: number;
  stats: {
    totalTimeSeconds: number;
    gamesPlayed: number;
    gamesWon: number;
    currentStreak: number;
    bestStreak: number;
  };
  badges: Array<{
    id: string;
    category: 'wins' | 'streak' | 'time' | 'referral';
    level: 'bronze' | 'silver' | 'gold';
  }>;
}

interface ProfilePageProps {
  player: Player;
  authUser: AuthUserProfile | null;
  onUpdateName: (name: string) => void;
  onUpdateAvatar: (avatarId: string) => void;
  onAuthSuccess: (token: string, user: AuthUserProfile) => void;
  onLogout: () => void;
  onBack: () => void;
}

export function ProfilePage({
  player,
  authUser,
  onUpdateName,
  onUpdateAvatar,
  onAuthSuccess,
  onLogout,
  onBack,
}: ProfilePageProps) {
  const [draftName, setDraftName] = useState(player.name);
  const [savedNotice, setSavedNotice] = useState(false);

  // Passkey form state
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [username, setUsername] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [refCopied, setRefCopied] = useState(false);

  const activeAvatar = getAvatar(player.avatarId);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim().slice(0, 20);
    if (!trimmed) return;
    onUpdateName(trimmed);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleReroll = () => {
    const fresh = generateGuestName();
    setDraftName(fresh);
    onUpdateName(fresh);
  };

  const handlePasskeyRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const optRes = await fetch(`${SERVER_URL}/api/auth/passkey/register-options`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const optData = await optRes.json();
      if (!optData.ok) throw new Error(optData.error || 'Could not start passkey setup.');

      const credential = await startRegistration({ optionsJSON: optData.options });

      const verRes = await fetch(`${SERVER_URL}/api/auth/passkey/register-verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          displayName: draftName.trim() || username,
          avatarId: player.avatarId,
          referralCode: referralCode.trim() || undefined,
          credential,
        }),
      });
      const verData = await verRes.json();
      if (!verData.ok) throw new Error(verData.error || 'Passkey verification failed.');

      onAuthSuccess(verData.token, verData.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Passkey registration failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasskeyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const optRes = await fetch(`${SERVER_URL}/api/auth/passkey/login-options`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const optData = await optRes.json();
      if (!optData.ok) throw new Error(optData.error || 'Could not start passkey sign-in.');

      const credential = await startAuthentication({ optionsJSON: optData.options });

      const verRes = await fetch(`${SERVER_URL}/api/auth/passkey/login-verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, credential }),
      });
      const verData = await verRes.json();
      if (!verData.ok) throw new Error(verData.error || 'Passkey sign-in failed.');

      onAuthSuccess(verData.token, verData.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Passkey sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back
      </button>

      {/* Profile Identity Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-5">
        <div className="flex items-center gap-3.5">
          <div
            className={[
              'w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border border-slate-200',
              activeAvatar ? activeAvatar.bg : 'bg-slate-100 text-slate-500',
            ].join(' ')}
          >
            {activeAvatar ? activeAvatar.render('w-8 h-8') : <Dices className="w-6 h-6" />}
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">{player.name}</h1>
            <p className="text-xs text-slate-500">
              {authUser ? `@${authUser.username} · Saved with Passkey` : 'Guest Profile (Local)'}
            </p>
          </div>
        </div>

        {/* Display Name */}
        <form onSubmit={handleSaveName} className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-600">Display Name</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              maxLength={20}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={handleReroll}
              className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
              title="Randomize name"
              aria-label="Randomize name"
            >
              <Dices className="w-4 h-4" />
            </button>
            <button
              type="submit"
              className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
            >
              {savedNotice ? <Check className="w-4 h-4" /> : 'Save'}
            </button>
          </div>
        </form>

        {/* 12 SVG Avatars */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-2">
            Choose Avatar
          </label>
          <div className="grid grid-cols-6 gap-2">
            {AVATARS.map((av) => {
              const selected = player.avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => onUpdateAvatar(av.id)}
                  title={av.label}
                  aria-label={`Select ${av.label} avatar`}
                  className={[
                    'aspect-square rounded-2xl flex items-center justify-center transition-all',
                    av.bg,
                    selected
                      ? 'ring-2 ring-indigo-600 ring-offset-2 scale-105'
                      : 'opacity-80 hover:opacity-100',
                  ].join(' ')}
                >
                  {av.render('w-6 h-6')}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Passkey Account / Stats & Badges */}
      {authUser ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span className="text-sm font-bold text-slate-900">Account Stats & Badges</span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-slate-50 p-2.5 border border-slate-200/70">
              <div className="text-base font-black text-slate-900">{authUser.stats.gamesPlayed}</div>
              <div className="text-[11px] text-slate-500 font-medium">Played</div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-2.5 border border-slate-200/70">
              <div className="text-base font-black text-emerald-600">{authUser.stats.gamesWon}</div>
              <div className="text-[11px] text-slate-500 font-medium">Wins</div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-2.5 border border-slate-200/70">
              <div className="text-base font-black text-indigo-600">{authUser.stats.bestStreak}</div>
              <div className="text-[11px] text-slate-500 font-medium">Best Streak</div>
            </div>
          </div>

          {/* Referral Code */}
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-indigo-50/70 border border-indigo-100">
            <div>
              <div className="text-[11px] font-semibold text-indigo-700">Your Referral Code</div>
              <div className="text-sm font-black font-mono tracking-wider text-indigo-950">
                {authUser.referralCode}
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(authUser.referralCode);
                setRefCopied(true);
                window.setTimeout(() => setRefCopied(false), 1800);
              }}
              className="px-3 py-1.5 rounded-xl bg-white text-indigo-700 text-xs font-semibold inline-flex items-center gap-1 border border-indigo-200"
            >
              {refCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {refCopied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Fingerprint className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Save Profile with Passkey</h2>
              <p className="text-xs text-slate-500">
                Sync stats, badges &amp; referrals across devices—no password needed.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setAuthError(null);
              }}
              className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                authTab === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Create Passkey
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setAuthError(null);
              }}
              className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                authTab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
          </div>

          {authError && (
            <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {authError}
            </div>
          )}

          <form
            onSubmit={authTab === 'register' ? handlePasskeyRegister : handlePasskeyLogin}
            className="space-y-2.5"
          >
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              placeholder="Username (e.g. swift_fox)"
              maxLength={20}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {authTab === 'register' && (
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                placeholder="Referral code (optional)"
                maxLength={10}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            )}
            <button
              type="submit"
              disabled={authBusy || username.length < 3}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Fingerprint className="w-4 h-4" />
              {authBusy
                ? 'Waiting for device...'
                : authTab === 'register'
                ? 'Register with Passkey'
                : 'Sign In with Passkey'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
