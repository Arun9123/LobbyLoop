import { useEffect, useState } from 'react';
import { BarChart3, ChevronRight, CloudUpload, Eye, EyeOff, Fingerprint, Pencil, Settings, User } from 'lucide-react';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { BadgeDetailModal, BadgesGalleryModal, DailyStreakModal, LevelModal } from './ProfileModals';
import { AnimatedFlame } from './shared/AnimatedFlame';
import { BadgeArt, type BadgeCategory, type BadgeLevel } from './shared/BadgeArt';
import { CodeInput } from './shared/CodeInput';
import { CustomSelect } from './shared/CustomSelect';
import { RubyIcon } from './shared/RubyIcon';
import type { Player } from '../types/player';
import { getAvatar } from '../utils/avatars';
import { getBadgeMeta } from '../utils/badgeMeta';

import { SERVER_URL } from '../utils/serverUrl';

export interface AuthUserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarId?: string;
  timezone?: string;
  authProvider?: 'google' | 'passkey' | 'password';
  referralCode: string;
  referredBy?: string;
  referralCount: number;
  wallet?: {
    balance: number;
    lifetimeEarned: number;
  };
  xp?: {
    total: number;
    level: number;
    progressXp: number;
    neededXp: number;
  };
  createdAt?: string;
  dailyStreak?: {
    current: number;
    best: number;
    lastClaimedDate?: string;
    totalDaysActive: number;
    claimedToday: boolean;
  };
  stats: {
    totalTimeSeconds: number;
    gamesPlayed: number;
    gamesWon: number;
    currentStreak: number;
    bestStreak: number;
    perGame?: Record<string, { played: number; won: number }>;
  };
  badges: Array<{
    id: string;
    category: BadgeCategory;
    level: BadgeLevel;
    unlockedAt?: string;
  }>;
  preferences?: {
    soundEnabled: boolean;
    darkMode: boolean;
    accentColor: string;
  };
}

interface ProfilePageProps {
  player: Player;
  authUser: AuthUserProfile | null;
  isRestoringAuth?: boolean;
  isSyncingAuth?: boolean;
  onRetryAuth?: () => void;
  onAuthSuccess: (token: string, user: AuthUserProfile) => void;
  onOpenEditProfile: () => void;
  onOpenSettings: () => void;
  onOpenReferral: () => void;
  onOpenAnalytics: () => void;
}

const SECURITY_QUESTIONS = [
  'What is your favourite season?',
  'What is your favourite colour?',
  'What is your favourite snack?',
  'What is your favourite animal?',
  'What is your favourite sport?'
];

function FloatingInput({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
  minLength,
  maxLength,
  className = '',
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  className?: string;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="relative">
      <input
        type={inputType}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder=" "
        className={`peer w-full px-3 py-2.5 ${
          isPassword ? 'pr-9' : ''
        } rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-accent-500 ${className}`}
      />
      <label className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 bg-white px-1 text-xs text-slate-400 transition-all duration-150 peer-focus:-top-2 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-semibold peer-focus:text-accent-600 peer-[:not(:placeholder-shown)]:-top-2 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:font-semibold">
        {label}
      </label>
      {isPassword && (
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
        >
          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      )}
    </div>
  );
}

export function ProfilePage({
  player,
  authUser,
  isRestoringAuth = false,
  isSyncingAuth = false,
  onRetryAuth,
  onAuthSuccess,
  onOpenEditProfile,
  onOpenSettings,
  onOpenReferral,
  onOpenAnalytics,
}: ProfilePageProps) {
  const [showBadgesModal, setShowBadgesModal] = useState(false);
  const [showStreakModal, setShowStreakModal] = useState(false);
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<AuthUserProfile['badges'][number] | null>(null);

  // Auth form state
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [usePassword, setUsePassword] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [securityQuestion, setSecurityQuestion] = useState(SECURITY_QUESTIONS[0]);
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [resetQuestion, setResetQuestion] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      setAuthTab('register');
      setReferralCode(ref.trim().toUpperCase().slice(0, 10));
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const activeAvatar = getAvatar(player.avatarId);

  const clearAuthForm = () => {
    setUsername('');
    setPassword('');
    setSecurityAnswer('');
    setReferralCode('');
    setForgotMode(false);
    setResetQuestion(null);
    setAuthError(null);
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
          displayName: player.name.trim() || username,
          avatarId: player.avatarId,
          referralCode: referralCode.trim() || undefined,
          credential,
        }),
      });
      const verData = await verRes.json();
      if (!verData.ok) throw new Error(verData.error || 'Passkey verification failed.');

      clearAuthForm();
      onAuthSuccess(verData.token, verData.user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('w3.org') || msg.toLowerCase().includes('not allowed') || msg.toLowerCase().includes('timed out')) {
        setAuthError('Passkey prompt was cancelled or timed out.');
      } else {
        setAuthError(msg || 'Passkey registration failed.');
      }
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

      clearAuthForm();
      onAuthSuccess(verData.token, verData.user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('w3.org') || msg.toLowerCase().includes('not allowed') || msg.toLowerCase().includes('timed out')) {
        setAuthError('Passkey prompt was cancelled or timed out.');
      } else {
        setAuthError(msg || 'Passkey sign-in failed.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint =
        authTab === 'register'
          ? `${SERVER_URL}/api/auth/password/register`
          : `${SERVER_URL}/api/auth/password/login`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          password,
          displayName: player.name.trim() || username,
          avatarId: player.avatarId,
          referralCode: referralCode.trim() || undefined,
          securityQuestion: authTab === 'register' ? securityQuestion : undefined,
          securityAnswer: authTab === 'register' ? securityAnswer : undefined,
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Authentication failed.');
      clearAuthForm();
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-1.5">
      {/* Profile Identity Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={[
                'w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border border-slate-200',
                activeAvatar ? activeAvatar.bg : 'bg-slate-100 text-slate-500',
              ].join(' ')}
            >
              {activeAvatar ? activeAvatar.render('w-8 h-8') : <User className="w-6 h-6" />}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-slate-900 leading-tight truncate">
                {player.name}
              </h1>
              <p className="text-xs text-slate-500 truncate">
                {authUser ? `@${authUser.username}` : 'Guest Profile'}
              </p>
              {authUser?.createdAt && (
                <p className="text-[11px] text-slate-400">
                  Member since{' '}
                  {new Date(authUser.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
            aria-label="Settings"
            title="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenEditProfile}
          className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Pencil className="w-3.5 h-3.5" />
          Edit profile
        </button>
      </div>

      {/* Passkey Account / Stats & Badges */}
      {authUser ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-900">Account Stats &amp; Badges</span>
            {isSyncingAuth && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                Syncing…
              </span>
            )}
          </div>

          {/* Level (left) & Daily Streak (right) */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShowLevelModal(true)}
              className="rounded-2xl bg-indigo-50/70 hover:bg-indigo-50 border border-indigo-200/80 p-3 text-left transition-colors flex flex-col justify-between gap-1.5"
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                  Level
                </span>
                <span className="text-base font-black text-slate-900 tabular-nums">
                  {authUser.xp?.level ?? 1}
                </span>
              </div>
              <div className="space-y-1 w-full">
                <div className="h-1.5 w-full rounded-full bg-indigo-200/70 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          ((authUser.xp?.progressXp ?? 0) /
                            Math.max(1, authUser.xp?.neededXp ?? 250)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
                <div className="text-[10px] font-semibold text-indigo-700 tabular-nums">
                  {authUser.xp?.progressXp ?? 0} / {authUser.xp?.neededXp ?? 250} XP
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setShowStreakModal(true)}
              className="rounded-2xl bg-amber-50/70 hover:bg-amber-50 border border-amber-200/80 p-3 text-left transition-colors flex items-center justify-between gap-2"
            >
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                  Daily Streak
                </div>
                <div className="text-lg font-black text-slate-900 tabular-nums">
                  {authUser.dailyStreak?.current ?? 0}d
                </div>
              </div>
              <AnimatedFlame
                active={(authUser.dailyStreak?.current ?? 0) > 0}
                className="w-8 h-8 shrink-0"
              />
            </button>
          </div>

          {/* Badges Showcase */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Badges ({authUser.badges.length})
              </span>
              <button
                type="button"
                onClick={() => setShowBadgesModal(true)}
                className="text-[11px] font-semibold text-accent-600 hover:text-accent-700"
              >
                View All
              </button>
            </div>
            {authUser.badges.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                Play games, keep daily streaks, or refer friends to unlock badges &amp; Rubies!
              </p>
            ) : (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5">
                {authUser.badges.slice(-4).reverse().map((b) => {
                  const meta = getBadgeMeta(b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBadge(b)}
                      className="p-2.5 rounded-2xl bg-white border border-slate-200/80 hover:border-amber-300 transition-colors shrink-0"
                      title={meta?.title ?? b.id}
                    >
                      <BadgeArt category={b.category} level={b.level} className="w-11 h-11" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Analytics Row */}
          <button
            type="button"
            onClick={onOpenAnalytics}
            className="w-full rounded-2xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/80 px-3.5 py-3 flex items-center justify-between gap-2 text-left transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <BarChart3 className="w-5 h-5 text-accent-600 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900">Analytics</div>
                <div className="text-[11px] text-slate-500">
                  Match stats, win rates &amp; streaks
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          {/* Invite Friends & Earn Rubies */}
          <button
            type="button"
            onClick={onOpenReferral}
            className="w-full rounded-2xl bg-accent-50/70 hover:bg-accent-50 border border-accent-100 px-3.5 py-3 flex items-center justify-between gap-2 text-left transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <RubyIcon className="w-5 h-5 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900">
                  Invite friends and earn rubies
                </div>
                <div className="text-[11px] text-accent-700">
                  +150 Rubies for both of you
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-accent-600 shrink-0" />
          </button>
        </div>
      ) : isRestoringAuth ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 text-center space-y-2.5">
          {isSyncingAuth ? (
            <>
              <div className="w-6 h-6 mx-auto rounded-full border-2 border-slate-200 border-t-accent-600 animate-spin" />
              <div className="text-sm font-bold text-slate-900">Restoring your profile…</div>
              <p className="text-xs text-slate-500">
                Waking up the server to sync your account.
              </p>
            </>
          ) : (
            <>
              <div className="text-sm font-bold text-slate-900">Couldn&apos;t reach the server</div>
              <p className="text-xs text-slate-500">
                You&apos;re still signed in on this device. Try syncing again when online.
              </p>
              {onRetryAuth && (
                <button
                  type="button"
                  onClick={onRetryAuth}
                  className="px-4 py-2 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold transition-colors"
                >
                  Retry
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center shrink-0">
              <CloudUpload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Save Your Profile</h2>
              <p className="text-xs text-slate-500">
                Sync stats, friends &amp; badges across devices.
              </p>
            </div>
          </div>

          <a
            href={`${SERVER_URL}/api/auth/google`}
            className="w-full py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
            </svg>
            Continue with Google
          </a>

          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>or</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setForgotMode(false);
                setResetQuestion(null);
                setAuthError(null);
              }}
              className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                authTab === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setForgotMode(false);
                setResetQuestion(null);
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

          {forgotMode ? (
            <div className="space-y-2.5">
              <FloatingInput
                label="Username (e.g. swift_fox)"
                required
                maxLength={20}
                value={username}
                onChange={(val) => setUsername(val.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              />
              {!resetQuestion ? (
                <button
                  type="button"
                  disabled={username.length < 3}
                  onClick={async () => {
                    setAuthError(null);
                    const r = await fetch(`${SERVER_URL}/api/auth/password/reset-question`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ username }),
                    });
                    const d = await r.json();
                    if (!d.ok) setAuthError(d.error || 'Not found.');
                    else setResetQuestion(d.securityQuestion);
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold"
                >
                  Load Security Question
                </button>
              ) : (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-slate-700 px-1">{resetQuestion}</div>
                  <FloatingInput
                    label="Your answer"
                    required
                    minLength={2}
                    value={securityAnswer}
                    onChange={setSecurityAnswer}
                  />
                  <FloatingInput
                    label="New password (min 6 chars)"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={setPassword}
                  />
                  <button
                    type="button"
                    disabled={password.length < 6 || securityAnswer.length < 2}
                    onClick={async () => {
                      setAuthError(null);
                      const r = await fetch(`${SERVER_URL}/api/auth/password/reset`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          username,
                          securityAnswer,
                          newPassword: password,
                        }),
                      });
                      const d = await r.json();
                      if (!d.ok) setAuthError(d.error || 'Reset failed.');
                      else {
                        clearAuthForm();
                        onAuthSuccess(d.token, d.user);
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-50 text-white text-xs font-semibold"
                  >
                    Reset Password &amp; Sign In
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setResetQuestion(null);
                  setAuthError(null);
                }}
                className="w-full text-center text-[11px] font-semibold text-slate-500 hover:text-slate-800"
              >
                Back to Sign In
              </button>
            </div>
          ) : (
            <>
              <form
                onSubmit={
                  usePassword
                    ? handlePasswordSubmit
                    : authTab === 'register'
                    ? handlePasskeyRegister
                    : handlePasskeyLogin
                }
                className="space-y-2.5"
              >
                <FloatingInput
                  label="Username (e.g. swift_fox)"
                  required
                  maxLength={20}
                  value={username}
                  onChange={(val) => setUsername(val.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                />
                {usePassword && (
                  <FloatingInput
                    label="Password (min 6 chars)"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={setPassword}
                  />
                )}
                {usePassword && authTab === 'register' && (
                  <div className="space-y-2 pt-1">
                    <div>
                      <div className="text-xs font-semibold text-slate-700">
                        Add a security question
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Required to reset your password if you ever forget it.
                      </p>
                    </div>
                    <CustomSelect
                      options={SECURITY_QUESTIONS}
                      value={securityQuestion}
                      onChange={setSecurityQuestion}
                    />
                    <FloatingInput
                      label="Security answer"
                      required
                      minLength={2}
                      value={securityAnswer}
                      onChange={setSecurityAnswer}
                    />
                  </div>
                )}
                {authTab === 'register' && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Referral code (optional)
                    </div>
                    <CodeInput
                      value={referralCode}
                      onChange={setReferralCode}
                      accent="blue"
                      ariaLabel="Referral code (optional)"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={authBusy || username.length < 3 || (usePassword && password.length < 6)}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {!usePassword && <Fingerprint className="w-4 h-4" />}
                  {authBusy
                    ? 'Please wait...'
                    : usePassword
                    ? authTab === 'register'
                      ? 'Register with Password'
                      : 'Sign In with Password'
                    : authTab === 'register'
                    ? 'Register with Passkey'
                    : 'Sign In with Passkey'}
                </button>
              </form>

              <div className="flex items-center justify-between text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setUsePassword((v) => !v);
                    setForgotMode(false);
                    setResetQuestion(null);
                    setAuthError(null);
                  }}
                  className="text-accent-600 hover:text-accent-700"
                >
                  {usePassword ? 'Use Passkey instead' : 'Use password instead'}
                </button>
                {usePassword && authTab === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setResetQuestion(null);
                      setAuthError(null);
                    }}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
      {authUser && (
        <>
          <BadgesGalleryModal
            open={showBadgesModal}
            onClose={() => setShowBadgesModal(false)}
          />
          <LevelModal
            open={showLevelModal}
            xp={authUser.xp}
            onClose={() => setShowLevelModal(false)}
          />
          <DailyStreakModal
            open={showStreakModal}
            current={authUser.dailyStreak?.current ?? 0}
            best={authUser.dailyStreak?.best ?? 0}
            onClose={() => setShowStreakModal(false)}
          />
          <BadgeDetailModal
            badge={selectedBadge}
            onClose={() => setSelectedBadge(null)}
          />
        </>
      )}
    </div>
  );
}
