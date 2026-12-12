import { useEffect, useState } from 'react';
import { ArrowLeft, Check, CloudUpload, Copy, Dices, Eye, EyeOff, Fingerprint, Link2, LogOut, ShieldCheck, User, Users } from 'lucide-react';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { ConfirmDialog } from './shared/ConfirmDialog';
import { CustomSelect } from './shared/CustomSelect';
import { GAME_MODULES } from '../games/registry';
import type { Player } from '../types/player';
import { AVATARS, getAvatar } from '../utils/avatars';
import { generateGuestName } from '../utils/identity';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

export interface AuthUserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarId?: string;
  authProvider?: 'google' | 'passkey' | 'password';
  referralCode: string;
  referralCount: number;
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
    category: 'wins' | 'streak' | 'time' | 'referral';
    level: 'bronze' | 'silver' | 'gold';
  }>;
  preferences?: {
    soundEnabled: boolean;
    hapticsEnabled: boolean;
  };
}

interface ProfilePageProps {
  player: Player;
  authUser: AuthUserProfile | null;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
  onUpdateName: (name: string) => void;
  onUpdateAvatar: (avatarId: string) => void;
  onAuthSuccess: (token: string, user: AuthUserProfile) => void;
  onLogout: () => void;
  onOpenFriends: () => void;
  onBack: () => void;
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
        } rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${className}`}
      />
      <label className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 bg-white px-1 text-xs text-slate-400 transition-all duration-150 peer-focus:-top-2 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-semibold peer-focus:text-indigo-600 peer-[:not(:placeholder-shown)]:-top-2 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:font-semibold">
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
  soundEnabled,
  hapticsEnabled,
  onToggleSound,
  onToggleHaptics,
  onUpdateName,
  onUpdateAvatar,
  onAuthSuccess,
  onLogout,
  onOpenFriends,
  onBack,
}: ProfilePageProps) {
  const [draftName, setDraftName] = useState(player.name);
  const [savedNotice, setSavedNotice] = useState(false);
  const [showAllAvatars, setShowAllAvatars] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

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
  const [refCopied, setRefCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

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
          displayName: draftName.trim() || username,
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
          displayName: draftName.trim() || username,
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
            {activeAvatar ? activeAvatar.render('w-8 h-8') : <User className="w-6 h-6" />}
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">{player.name}</h1>
            <p className="text-xs text-slate-500">
              {authUser
                ? `@${authUser.username} · ${
                    authUser.authProvider === 'google'
                      ? 'Signed in with Google'
                      : authUser.authProvider === 'password'
                      ? 'Account'
                      : 'Signed in with Passkey'
                  }`
                : 'Guest Profile'}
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

        {/* SVG Avatars */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-semibold text-slate-600">
              Choose Avatar
            </label>
            <button
              type="button"
              onClick={() => setShowAllAvatars((v) => !v)}
              className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
            >
              {showAllAvatars ? 'Show less' : `Show all (${AVATARS.length})`}
            </button>
          </div>
          <div className="grid grid-cols-6 gap-2.5">
            {(showAllAvatars ? AVATARS : AVATARS.slice(0, 12)).map((av) => {
              const selected = player.avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => onUpdateAvatar(av.id)}
                  title={av.label}
                  aria-label={`Select ${av.label} avatar`}
                  className={[
                    'w-11 h-11 mx-auto rounded-2xl flex items-center justify-center transition-all',
                    av.bg,
                    selected
                      ? 'ring-2 ring-indigo-600'
                      : 'opacity-85 hover:opacity-100',
                  ].join(' ')}
                >
                  {av.render('w-7 h-7')}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Preferences Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Preferences</h2>
        <div className="flex items-center justify-between py-1">
          <div>
            <div className="text-xs font-semibold text-slate-800">Sound Effects</div>
            <div className="text-[11px] text-slate-500">Tap and win audio cues</div>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
              soundEnabled ? 'bg-indigo-600' : 'bg-slate-200'
            }`}
            aria-label="Toggle sound effects"
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                soundEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
        <div className="flex items-center justify-between py-1">
          <div>
            <div className="text-xs font-semibold text-slate-800">Vibration / Haptics</div>
            <div className="text-[11px] text-slate-500">Subtle mobile feedback on moves</div>
          </div>
          <button
            type="button"
            onClick={onToggleHaptics}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
              hapticsEnabled ? 'bg-indigo-600' : 'bg-slate-200'
            }`}
            aria-label="Toggle vibration"
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                hapticsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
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
              onClick={() => setConfirmSignOut(true)}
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

          {/* Per-Game Breakdown */}
          {authUser.stats.perGame && Object.keys(authUser.stats.perGame).length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500">By Game</div>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(authUser.stats.perGame).map(([gid, gStats]) => {
                  const gName = GAME_MODULES.find((g) => g.id === gid)?.name ?? gid;
                  return (
                    <div
                      key={gid}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                    >
                      <span className="font-semibold text-slate-800 truncate">{gName}</span>
                      <span className="font-bold text-slate-600 tabular-nums">
                        {gStats.won}/{gStats.played}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Friends Button */}
          <button
            type="button"
            onClick={onOpenFriends}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Users className="w-4 h-4" />
            Friends &amp; Requests
          </button>

          {/* Referral Code */}
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-indigo-50/70 border border-indigo-100">
            <div>
              <div className="text-[11px] font-semibold text-indigo-700">Your Referral Code</div>
              <div className="text-sm font-black font-mono tracking-wider text-indigo-950">
                {authUser.referralCode}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(authUser.referralCode);
                  setRefCopied(true);
                  window.setTimeout(() => setRefCopied(false), 1800);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white text-indigo-700 text-xs font-semibold inline-flex items-center gap-1 border border-indigo-200"
              >
                {refCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {refCopied ? 'Copied' : 'Code'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const url = `${window.location.origin}/profile?ref=${authUser.referralCode}`;
                  await navigator.clipboard.writeText(url);
                  setLinkCopied(true);
                  window.setTimeout(() => setLinkCopied(false), 1800);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                {linkCopied ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                {linkCopied ? 'Copied' : 'Link'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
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
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold"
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
                  <FloatingInput
                    label="Referral code (optional)"
                    maxLength={10}
                    value={referralCode}
                    onChange={(val) => setReferralCode(val.toUpperCase())}
                    className="font-mono uppercase"
                  />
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
                  className="text-indigo-600 hover:text-indigo-700"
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
      <ConfirmDialog
        open={confirmSignOut}
        title="Sign out?"
        description="Are you sure you want to sign out of your account?"
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        variant="danger"
        onCancel={() => setConfirmSignOut(false)}
        onConfirm={() => {
          setConfirmSignOut(false);
          onLogout();
        }}
      />
    </div>
  );
}
