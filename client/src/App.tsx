import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, Flame, Loader2, Users, X } from 'lucide-react';
import { AnalyticsPage } from './components/AnalyticsPage';
import { FriendsPage } from './components/FriendsPage';
import { GameCard } from './components/GameCard';
import { Header } from './components/Header';
import { ModeSelector } from './components/ModeSelector';
import { NavBar, type MainTab } from './components/NavBar';
import { ProfileEditPage } from './components/ProfileEditPage';
import { ProfilePage, type AuthUserProfile } from './components/ProfilePage';
import { ReferralPage } from './components/ReferralPage';
import { RoomLobby } from './components/RoomLobby';
import { Scoreboard } from './components/Scoreboard';
import { SettingsPage, type AccentColor } from './components/SettingsPage';
import { WalletModal } from './components/WalletModal';
import { CodeInput } from './components/shared/CodeInput';
import { ConfirmDialog } from './components/shared/ConfirmDialog';
import { GamePickerModal } from './components/shared/GamePickerModal';
import { HowToPlayModal } from './components/shared/HowToPlayModal';
import { RubyIcon } from './components/shared/RubyIcon';
import { StartCountdown } from './components/shared/StartCountdown';
import { Toast } from './components/shared/Toast';
import { GAME_MODULES, getGameModule } from './games/registry';
import { useSocketRoom } from './hooks/useSocketRoom';
import type { GameModule, GameOutcome, PlayerCardDisplay } from './types/game';
import type { Player } from './types/player';
import type { Difficulty } from './types/room';
import {
  AUTH_TOKEN_KEY,
  clearAuthSession,
  getCachedAuthUser,
  getStoredAuthToken,
  saveCachedAuthUser,
  setStoredAuthToken,
} from './utils/authCache';
import {
  getOrCreatePlayer,
  getOrCreateSessionId,
  getStoredActiveRoom,
  savePlayer,
} from './utils/identity';
import { playTapSound, playWinSound } from './utils/sound';

import { SERVER_URL } from './utils/serverUrl';
const AUTH_RETRY_DELAYS_MS = [3000, 8000, 20000];
const ROOM_COUNTDOWN_GAMES = new Set(['2048', 'color-sort', 'whack-a-mole', 'maze', 'word-cross']);
const SOLO_COUNTDOWN_GAMES = new Set(['whack-a-mole']);
const ANIMATED_SETTLE_GAMES = new Set(['carrom', 'snakes-and-ladders', 'cannon-duels']);

// Realistic per-game bot pacing [minMs, maxMs] so simple placements feel snappy
// while aiming/physics/memory turns give players time to follow the action.
const BOT_THINK_MS: Record<string, [number, number]> = {
  // Fast grid / placement games
  'tic-tac-toe': [380, 580],
  'connect-four': [420, 620],
  'dots-and-boxes': [380, 580],
  'othello': [450, 680],
  'hex-duels': [420, 640],
  'pop-it': [400, 620],
  'color-wars': [450, 680],
  'mancala': [480, 720],
  'battleship': [480, 720],
  // Tactical / trivia games
  'chess': [650, 1000],
  'checkers': [650, 920],
  'google-feud': [750, 1100],
  // Dice / multi-step turns (paced so die spins & bonus rolls read naturally)
  'ludo': [850, 1050],
  'snakes-and-ladders': [800, 1000],
  'yatzy': [820, 1050],
  'backgammon': [850, 1050],
  // Memory needs a beat so the player can actually see each flipped card
  'memory': [900, 1120],
  // Physics / aiming games (added on top of previous shot's animDurationMs)
  'cannon-duels': [950, 1350],
  'carrom': [950, 1350],
};

function randBetween(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function getBotThinkMs(gameId: string, gameState: any): number {
  if (gameId === 'memory' && gameState?.mismatchPair) {
    return 1100; // Give player a clear look at both mismatched cards
  }
  if (gameId === 'ludo') {
    if (gameState?.phase === 'move') {
      // Wait for the 600ms die spin + a readable pause before moving a pawn
      return randBetween(1150, 1380);
    }
    if (gameState?.phase === 'roll' && gameState?.dice === 6) {
      // Bonus roll after a 6: give player a moment to see the previous move
      return randBetween(980, 1200);
    }
  }
  if (gameId === 'snakes-and-ladders') {
    // Full roll/hop/slide animation is already gated by isWaitingForSettle in App.tsx,
    // so only a clean natural beat is needed after the previous turn finishes.
    return randBetween(780, 980);
  }
  if (gameId === 'backgammon') {
    if (gameState?.phase === 'move') {
      const remaining = Array.isArray(gameState?.remainingMoves)
        ? gameState.remainingMoves.length
        : 0;
      // Fresh roll uses 600ms spin; subsequent checker moves get a crisp readable beat
      return remaining >= 2 && gameState?.lastDice ? randBetween(1150, 1380) : randBetween(780, 980);
    }
  }
  if (gameId === 'yatzy' && typeof gameState?.rollsLeft === 'number' && gameState.rollsLeft < 3) {
    // Wait for the 600ms die roll + time to read the rolled/held dice
    return randBetween(1280, 1520);
  }
  const [min, max] = BOT_THINK_MS[gameId] ?? [550, 850];
  return randBetween(min, max);
}

interface LocalSession {
  sessionKey: string;
  mode: 'single' | 'pass-and-play';
  gameId: string;
  difficulty?: Difficulty;
  players: Array<Player & { score: number }>;
  startingPlayerIndex: number;
  roundNumber: number;
  gameState: any;
  outcome: GameOutcome;
}

function getPlayerDotColors(gameState: unknown): Record<string, string> {
  const state = gameState as {
    colors?: Record<string, string>;
    marks?: Record<string, string>;
  } | null;
  const map: Record<string, string> = {};
  if (state?.colors) {
    for (const [pid, color] of Object.entries(state.colors)) {
      if (color === 'blue' || color === 'indigo') map[pid] = 'bg-indigo-600';
      else if (color === 'red' || color === 'rose') map[pid] = 'bg-rose-500';
      else if (color === 'dark') map[pid] = 'bg-slate-900';
      else if (color === 'emerald' || color === 'green') map[pid] = 'bg-emerald-500';
      else if (color === 'amber') map[pid] = 'bg-amber-400';
    }
  } else if (state?.marks) {
    for (const [pid, mark] of Object.entries(state.marks)) {
      map[pid] = mark === 'X' ? 'bg-indigo-600' : 'bg-rose-500';
    }
  }
  return map;
}

function getTurnBackgroundClass(gameState: unknown, outcome: GameOutcome): string {
  if (outcome.status !== 'ongoing' || !gameState) return 'bg-slate-50';
  const state = gameState as {
    phase?: string;
    currentPlayerId?: string;
    colors?: Record<string, string>;
    marks?: Record<string, string>;
  };
  if (state.phase === 'placement' || state.phase === 'simultaneous') return 'bg-slate-50';
  const pid = state.currentPlayerId;
  if (!pid) return 'bg-slate-50';

  const color = state.colors?.[pid];
  if (color === 'blue' || color === 'indigo') return 'bg-indigo-100';
  if (color === 'red' || color === 'rose') return 'bg-rose-100';
  if (color === 'dark') return 'bg-slate-200';
  if (color === 'emerald' || color === 'green') return 'bg-emerald-100';
  if (color === 'amber') return 'bg-amber-100';

  const mark = state.marks?.[pid];
  if (mark === 'X') return 'bg-indigo-100';
  if (mark === 'O') return 'bg-rose-100';

  return 'bg-slate-50';
}

function getPlacementStatuses(
  gameState: unknown,
  players?: Array<{ id: string }>,
  gameId?: string
): Record<string, string> | undefined {
  const state = gameState as {
    phase?: string;
    ready?: Record<string, boolean>;
    mode?: 'coop' | 'race';
    hostId?: string;
    solvedPuzzles?: string[];
    pinnedClues?: Array<{ byPlayerId: string }>;
    playerRuns?: Record<string, { solvedPuzzles: string[]; escapedAt: number | null }>;
    playerStatuses?: Record<string, string>;
  } | null;

  if (state?.playerStatuses) {
    return state.playerStatuses;
  }

  if (gameId === 'escape-room' && state && players) {
    const statuses: Record<string, string> = {};
    for (const p of players) {
      if (state.phase === 'selecting') {
        statuses[p.id] = p.id === state.hostId ? 'Choosing room...' : 'Waiting for host';
      } else if (state.phase === 'escaped') {
        statuses[p.id] = 'Escaped!';
      } else if (state.mode === 'race') {
        const solved = state.playerRuns?.[p.id]?.solvedPuzzles?.length ?? 0;
        statuses[p.id] = `${solved} solved`;
      } else {
        const myClues =
          state.pinnedClues?.filter((c) => c.byPlayerId === p.id).length ?? 0;
        const teamSolved = state.solvedPuzzles?.length ?? 0;
        statuses[p.id] = `${myClues} clues · ${teamSolved} solved`;
      }
    }
    return statuses;
  }

  if (state?.phase !== 'placement' || !state.ready) return undefined;
  const statuses: Record<string, string> = {};
  for (const [pid, isReady] of Object.entries(state.ready)) {
    statuses[pid] = isReady ? 'Ready' : 'Placing...';
  }
  return statuses;
}

function buildPlayerCards(
  game: GameModule<any, any>,
  gameState: unknown,
  players: Array<{ id: string }>,
  currentTurnPlayerId: string,
  outcome: GameOutcome,
  viewerPlayerId?: string
): Record<string, PlayerCardDisplay | undefined> | undefined {
  if (!game.getPlayerCardDisplay || !gameState) return undefined;
  const cards: Record<string, PlayerCardDisplay | undefined> = {};
  for (const p of players) {
    const isWinner = outcome.status === 'won' && outcome.winnerId === p.id;
    const isTurn = outcome.status === 'ongoing' && currentTurnPlayerId === p.id;
    const isViewer = !viewerPlayerId || viewerPlayerId === p.id;
    const defaultTurnText = isWinner
      ? 'Winner!'
      : isTurn
      ? isViewer
        ? 'Your turn'
        : 'Their turn'
      : 'Waiting';
    cards[p.id] = game.getPlayerCardDisplay(gameState, p.id, {
      isTurn,
      isViewer,
      isWinner,
      defaultTurnText,
    });
  }
  return cards;
}

function parsePathRoute(pathname: string) {
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] === 'profile' && parts[1] === 'edit') {
    return { view: 'profile-edit' as const, gameId: null, roomCode: null, mode: null };
  }
  if (parts[0] === 'profile') {
    return { view: 'profile' as const, gameId: null, roomCode: null, mode: null };
  }
  if (parts[0] === 'friends') {
    return { view: 'friends' as const, gameId: null, roomCode: null, mode: null };
  }
  if (parts[0] === 'settings') {
    return { view: 'settings' as const, gameId: null, roomCode: null, mode: null };
  }
  if (parts[0] === 'referral') {
    return { view: 'referral' as const, gameId: null, roomCode: null, mode: null };
  }
  if (parts[0] === 'analytics') {
    return { view: 'analytics' as const, gameId: null, roomCode: null, mode: null };
  }
  if (parts[0] === 'room' && parts[1]) {
    return { view: 'home' as const, gameId: null, roomCode: parts[1].toUpperCase(), mode: null };
  }
  if (parts[0] === 'game' && parts[1]) {
    return { view: 'home' as const, gameId: parts[1], roomCode: null, mode: parts[2] ?? null };
  }
  return { view: 'home' as const, gameId: null, roomCode: null, mode: null };
}

export function App() {
  const [player, setPlayer] = useState<Player>(() => getOrCreatePlayer());
  const sessionId = useMemo(() => getOrCreateSessionId(), []);
  const initialRoute = useMemo(() => parsePathRoute(window.location.pathname), []);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(initialRoute.gameId);
  const [modeFilter, setModeFilter] = useState<'all' | 'solo' | 'pass-and-play' | 'room'>('all');
  const [view, setView] = useState<'home' | 'profile' | 'profile-edit' | 'friends' | 'settings' | 'referral' | 'analytics'>(initialRoute.view);
  const [authUser, setAuthUser] = useState<AuthUserProfile | null>(() =>
    getCachedAuthUser<AuthUserProfile>()
  );
  const [isSyncingAuth, setIsSyncingAuth] = useState<boolean>(() =>
    Boolean(getStoredAuthToken())
  );
  const [isRestoringAuth, setIsRestoringAuth] = useState<boolean>(() =>
    Boolean(getStoredAuthToken()) && !getCachedAuthUser<AuthUserProfile>()
  );
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authRetryTick, setAuthRetryTick] = useState(0);
  const authSyncedRef = useRef(false);
  const lastAuthSyncDateRef = useRef<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsRefreshKey, setNotificationsRefreshKey] = useState(0);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [friendsRefreshKey, setFriendsRefreshKey] = useState(0);
  const [walletOpen, setWalletOpen] = useState(false);
  const [dailyStreakToast, setDailyStreakToast] = useState<{ current: number; reward: number } | null>(null);
  const [pendingInviteAccept, setPendingInviteAccept] = useState<{
    inviteId: string;
    fromName: string;
    roomCode: string;
  } | null>(null);
  const [confirmLeave, setConfirmLeave] = useState<{
    kind: 'room' | 'local';
    mode?: 'leave-room' | 'back-to-lobby';
    destination:
      | { type: 'home' }
      | { type: 'friends' }
      | { type: 'profile' }
      | { type: 'game-detail'; gameId: string }
      | { type: 'history-back' }
      | { type: 'lobby' };
    title: string;
    description: string;
    confirmLabel: string;
    cancelLabel?: string;
    variant?: 'primary' | 'danger';
    secondaryLabel?: string;
    secondaryVariant?: 'primary' | 'danger';
    secondaryAction?: 'leave-room';
  } | null>(null);
  const guardKeyRef = useRef<string | null>(null);
  const skipNextPopStateGuardRef = useRef(false);
  const [countdownKey, setCountdownKey] = useState<string | null>(null);
  const [countdownGameName, setCountdownGameName] = useState<string | undefined>(undefined);
  const [settledAnimKey, setSettledAnimKey] = useState<string | null>(null);
  const animObjIdMapRef = useRef(new WeakMap<object, number>());
  const nextAnimObjIdRef = useRef(1);
  const lastSessionAnimRef = useRef<{ sessionKey: string; initialAnimKey: string | null }>({
    sessionKey: '',
    initialAnimKey: null,
  });
  const lastRoomRoundKeyRef = useRef<string>('');
  const lastWinSoundKeyRef = useRef<string>('');
  const [showGuestPrompt, setShowGuestPrompt] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('lobbyloop_sound_enabled');
    return saved === null ? true : saved === 'true';
  });
  const [accentColor, setAccentColor] = useState<AccentColor>(() => {
    return (localStorage.getItem('lobbyloop_accent_color') as AccentColor) || 'blue';
  });

  useEffect(() => {
    document.documentElement.dataset.accent = accentColor;
  }, [accentColor]);
  const [localSession, setLocalSession] = useState<LocalSession | null>(null);
  const [homeRoomCode, setHomeRoomCode] = useState('');
  const [createRoomPickerOpen, setCreateRoomPickerOpen] = useState(false);
  const [inGameTutorialOpen, setInGameTutorialOpen] = useState(false);

  const {
    status: connectionStatus,
    room,
    error: socketError,
    presenceMap,
    incomingInvite,
    pendingInvite,
    directNotice,
    clearError,
    clearDirectNotice,
    fetchPresence,
    setActivity,
    sendDirectInvite,
    cancelDirectInvite,
    respondDirectInvite,
    createRoom,
    joinRoom,
    reconnectRoom,
    toggleReady,
    switchGame,
    startGame,
    sendMove,
    playAgain: roomPlayAgain,
    backToLobby: roomBackToLobby,
    kickPlayer,
    closeRoom,
    leaveRoom,
  } = useSocketRoom(player, sessionId, {
    isSignedIn: Boolean(authUser),
    onDirectMatched: () => {
      setLocalSession(null);
      setView('home');
    },
    onRoomEnded: () => {
      if (window.location.pathname.startsWith('/room/')) {
        window.history.replaceState({}, '', '/');
      }
    },
    onProfileUpdated: (payload) => {
      if (payload?.dailyStreakAwarded) {
        setDailyStreakToast(payload.dailyStreakAwarded);
      }
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      if (!token) return;
      fetch(`${SERVER_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.user) setAuthUser(d.user);
        })
        .catch(() => {});
    },
    onFriendsUpdated: () => {
      setFriendsRefreshKey((k) => k + 1);
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      if (!token) return;
      fetch(`${SERVER_URL}/api/friends`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setPendingRequestsCount((d.incoming ?? []).length);
        })
        .catch(() => {});
    },
    onNotificationsUpdated: () => {
      setNotificationsRefreshKey((k) => k + 1);
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      if (!token) return;
      fetch(`${SERVER_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setUnreadCount(d.unreadCount ?? 0);
        })
        .catch(() => {});
    },
  });

  // Use server-assigned viewerId so multi-tab sessions in the same browser never collide
  const myRoomPlayerId = room?.viewerId ?? player.id;

  const didAutoJoinRef = useRef(false);
  const lastRecordedMatchRef = useRef<string>('');

  // Keep cached auth profile in sync whenever authUser updates while signed in
  useEffect(() => {
    if (authUser) {
      saveCachedAuthUser(authUser);
    }
  }, [authUser]);

  // Restore signed-in session (and handle Google OAuth ?token= callback) with silent backoff retry
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthToken = params.get('token');
    if (oauthToken) {
      setStoredAuthToken(oauthToken);
      window.history.replaceState({}, '', window.location.pathname);
    }

    const token = oauthToken || getStoredAuthToken();
    if (!token) {
      setIsSyncingAuth(false);
      setIsRestoringAuth(false);
      return;
    }

    let cancelled = false;
    let attempt = 0;
    let retryTimer: number | null = null;
    authSyncedRef.current = false;

    const clearRetryTimer = () => {
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
        retryTimer = null;
      }
    };

    const scheduleRetry = () => {
      if (cancelled || authSyncedRef.current) return;
      if (attempt >= AUTH_RETRY_DELAYS_MS.length) {
        setIsSyncingAuth(false);
        return;
      }
      const delay = AUTH_RETRY_DELAYS_MS[attempt++];
      clearRetryTimer();
      retryTimer = window.setTimeout(() => {
        void fetchMe();
      }, delay);
    };

    const fetchMe = async () => {
      if (cancelled || authSyncedRef.current) return;
      const activeToken = getStoredAuthToken();
      if (!activeToken) {
        setIsSyncingAuth(false);
        setIsRestoringAuth(false);
        return;
      }

      setIsSyncingAuth(true);
      const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const tzQuery = localTz ? `?timeZone=${encodeURIComponent(localTz)}` : '';

      try {
        const res = await fetch(`${SERVER_URL}/api/auth/me${tzQuery}`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        if (cancelled) return;

        // Explicit unauthorized/invalid token: sign out immediately and clear cache
        if (res.status === 401) {
          clearAuthSession();
          localStorage.removeItem('lobbyloop_player_v1');
          setAuthUser(null);
          setPlayer(getOrCreatePlayer());
          setIsSyncingAuth(false);
          setIsRestoringAuth(false);
          setAuthNotice('Your session expired. Please sign in again.');
          return;
        }

        // Transient server wake-up / gateway errors: keep cached profile and retry gently
        if (!res.ok) {
          scheduleRetry();
          return;
        }

        const data = await res.json();
        if (cancelled) return;

        if (data.ok && data.user) {
          authSyncedRef.current = true;
          lastAuthSyncDateRef.current = new Date().toDateString();
          clearRetryTimer();
          if (data.token) {
            setStoredAuthToken(data.token);
          }
          setAuthUser(data.user);
          saveCachedAuthUser(data.user);
          if (data.dailyStreakAwarded) {
            setDailyStreakToast(data.dailyStreakAwarded);
          }
          if (data.user.preferences) {
            setSoundEnabled(data.user.preferences.soundEnabled ?? true);
            setAccentColor((data.user.preferences.accentColor as AccentColor) || 'blue');
          }
          const synced: Player = {
            id: data.user.id,
            name: data.user.displayName,
            isGuest: false,
            avatarId: data.user.avatarId,
          };
          setPlayer(synced);
          savePlayer(synced);
          setIsSyncingAuth(false);
          setIsRestoringAuth(false);
        } else if (data.ok === false) {
          clearAuthSession();
          localStorage.removeItem('lobbyloop_player_v1');
          setAuthUser(null);
          setPlayer(getOrCreatePlayer());
          setIsSyncingAuth(false);
          setIsRestoringAuth(false);
          setAuthNotice('Your session expired. Please sign in again.');
        } else {
          scheduleRetry();
        }
      } catch {
        // Network offline or backend still waking up — keep cached profile and retry
        scheduleRetry();
      }
    };

    const handleResume = () => {
      if (document.visibilityState !== 'visible' || !getStoredAuthToken()) return;
      const isNewDay = lastAuthSyncDateRef.current !== new Date().toDateString();
      if (!authSyncedRef.current || isNewDay) {
        if (isNewDay) authSyncedRef.current = false;
        attempt = 0;
        void fetchMe();
      }
    };

    void fetchMe();
    window.addEventListener('online', handleResume);
    document.addEventListener('visibilitychange', handleResume);

    return () => {
      cancelled = true;
      clearRetryTimer();
      window.removeEventListener('online', handleResume);
      document.removeEventListener('visibilitychange', handleResume);
    };
  }, [authRetryTick]);

  // Fetch unread notifications & pending friend requests count when signed in
  useEffect(() => {
    if (!authUser) {
      setUnreadCount(0);
      setPendingRequestsCount(0);
      return;
    }
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) return;
    fetch(`${SERVER_URL}/api/notifications`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setUnreadCount(d.unreadCount ?? 0);
      })
      .catch(() => {});
    fetch(`${SERVER_URL}/api/friends`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setPendingRequestsCount((d.incoming ?? []).length);
      })
      .catch(() => {});
  }, [authUser?.id]);

  // Sync solo / pass-and-play activity to live presence (and auto-cancel incoming invites)
  useEffect(() => {
    if (!authUser || room) return;
    void setActivity(Boolean(localSession), localSession?.gameId);
  }, [authUser, room, localSession, setActivity]);

  // Auto-close stale leave/end confirmation dialog if the room phase changes naturally
  const prevRoomPhaseRef = useRef<string | undefined>(room?.phase);
  useEffect(() => {
    if (prevRoomPhaseRef.current && room?.phase && prevRoomPhaseRef.current !== room.phase) {
      setConfirmLeave((prev) => (prev?.kind === 'room' ? null : prev));
    }
    prevRoomPhaseRef.current = room?.phase;
  }, [room?.phase]);

  // Disable mobile pull-to-refresh while inside any active game or room
  useEffect(() => {
    const inGame = Boolean(room || localSession);
    const value = inGame ? 'contain' : '';
    document.documentElement.style.overscrollBehaviorY = value;
    document.body.style.overscrollBehaviorY = value;
    return () => {
      document.documentElement.style.overscrollBehaviorY = '';
      document.body.style.overscrollBehaviorY = '';
    };
  }, [room, localSession]);

  // Trigger 3-2-1-GO countdown when a race/reflex room game starts or restarts
  useEffect(() => {
    if (!room || room.phase !== 'playing') {
      if (!room) {
        lastRoomRoundKeyRef.current = '';
        if (!localSession) setCountdownKey(null);
      } else {
        setCountdownKey(null);
      }
      return;
    }
    if (!ROOM_COUNTDOWN_GAMES.has(room.gameId)) return;
    // Skip 3-2-1 countdown when refreshing mid-race after countdown already elapsed
    if (room.startedAt && Date.now() - room.startedAt > 2750) return;
    const key = `room-${room.code}-${room.gameId}-${room.roundNumber}-${room.startedAt ?? ''}`;
    if (lastRoomRoundKeyRef.current === key) return;
    lastRoomRoundKeyRef.current = key;
    setCountdownGameName(getGameModule(room.gameId)?.name);
    setCountdownKey(key);
  }, [room, localSession]);

  // Push a same-URL history guard when entering an active room or ongoing local game
  // so mobile Back swipe pops the same URL instead of flashing the previous page first.
  useEffect(() => {
    if (room) {
      const targetPath = `/room/${room.code}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      const key = `room:${room.code}`;
      if (guardKeyRef.current !== key) {
        guardKeyRef.current = key;
        window.history.pushState({ llGuard: key }, '', targetPath);
      }
      return;
    }

    if (localSession && localSession.outcome.status === 'ongoing') {
      const key = `local:${localSession.gameId}:${localSession.roundNumber}`;
      if (guardKeyRef.current !== key) {
        guardKeyRef.current = key;
        window.history.pushState({ llGuard: key }, '', window.location.pathname);
      }
      return;
    }

    guardKeyRef.current = null;
  }, [room, localSession]);

  // Sync URL with browser Back/Forward buttons
  useEffect(() => {
    const handlePopState = () => {
      if (skipNextPopStateGuardRef.current) {
        skipNextPopStateGuardRef.current = false;
        const route = parsePathRoute(window.location.pathname);
        setView(route.view);
        setSelectedGameId(route.gameId);
        if (!route.mode) {
          setLocalSession(null);
        }
        if (route.roomCode && route.roomCode.length === 6 && (!room || room.code !== route.roomCode)) {
          void joinRoom(route.roomCode);
        }
        return;
      }

      // Guard accidental Back button/swipe out of an active room
      if (room) {
        const isHost = room.hostId === myRoomPlayerId;
        setConfirmLeave({
          kind: 'room',
          mode: 'leave-room',
          destination: { type: 'history-back' },
          title: room.isDirect ? 'Leave match?' : 'Leave room?',
          description:
            room.isDirect && room.phase === 'playing'
              ? 'The current match will end for both players.'
              : room.phase === 'playing'
              ? isHost
                ? 'Leaving ends the current match for everyone and transfers host to another player.'
                : 'Leaving ends the current match for everyone and returns them to the lobby.'
              : 'Are you sure you want to leave this room?',
          confirmLabel: room.isDirect ? 'Leave Match' : 'Leave Room',
          cancelLabel: 'Stay',
          variant: 'danger',
        });
        return;
      }

      // Guard accidental Back button/swipe out of an ongoing Solo / Pass & Play game
      if (localSession && localSession.outcome.status === 'ongoing') {
        setConfirmLeave({
          kind: 'local',
          destination: { type: 'history-back' },
          title: 'Leave match?',
          description: 'Your current game progress will be lost.',
          confirmLabel: 'Leave Match',
          cancelLabel: 'Keep Playing',
        });
        return;
      }

      const route = parsePathRoute(window.location.pathname);
      setView(route.view);
      setSelectedGameId(route.gameId);
      if (!route.mode) {
        setLocalSession(null);
      }
      if (route.roomCode && route.roomCode.length === 6) {
        void joinRoom(route.roomCode);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [room, localSession, joinRoom, myRoomPlayerId]);

  // Auto-join from /room/K7M2P9 or reconnect to active room in sessionStorage
  useEffect(() => {
    if (didAutoJoinRef.current) return;
    didAutoJoinRef.current = true;

    const route = parsePathRoute(window.location.pathname);
    if (route.roomCode && route.roomCode.length === 6) {
      void joinRoom(route.roomCode).then((res) => {
        if (!res.ok) {
          window.history.replaceState({}, '', '/');
        }
      });
      return;
    }

    const storedCode = getStoredActiveRoom();
    if (storedCode) {
      void reconnectRoom(storedCode);
    }
  }, [joinRoom, reconnectRoom]);

  const handleUpdateName = (name: string) => {
    const updated: Player = { ...player, name };
    setPlayer(updated);
    savePlayer(updated);

    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      fetch(`${SERVER_URL}/api/auth/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ displayName: name }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.user) setAuthUser(d.user);
        })
        .catch(() => {});
    }
  };

  const handleUpdateAvatar = (avatarId: string) => {
    const updated: Player = { ...player, avatarId };
    setPlayer(updated);
    savePlayer(updated);

    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      fetch(`${SERVER_URL}/api/auth/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ avatarId }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.user) setAuthUser(d.user);
        })
        .catch(() => {});
    }
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem('lobbyloop_sound_enabled', String(next));
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      fetch(`${SERVER_URL}/api/auth/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ preferences: { soundEnabled: next } }),
      }).catch(() => {});
    }
  };

  const handleChangeAccent = (color: AccentColor) => {
    setAccentColor(color);
    localStorage.setItem('lobbyloop_accent_color', color);
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      fetch(`${SERVER_URL}/api/auth/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ preferences: { accentColor: color } }),
      }).catch(() => {});
    }
  };

  const handleOpenProfile = () => {
    setView('profile');
    window.history.pushState({}, '', '/profile');
  };


  const handleSelectGame = (gameId: string) => {
    setSelectedGameId(gameId);
    window.history.pushState({}, '', `/game/${gameId}`);
  };

  // Start Single Player
  const handleStartSingle = async (difficulty: Difficulty) => {
    if (!selectedGameId) return;
    const game = getGameModule(selectedGameId);
    if (!game) return;

    if (authUser && connectionStatus === 'connected') {
      const check = await setActivity(true, game.id);
      if (!check.ok) return;
    }

    window.history.pushState({}, '', `/game/${game.id}/single`);

    const botName =
      difficulty === 'easy'
        ? 'Bot (Easy)'
        : difficulty === 'medium'
        ? 'Bot (Medium)'
        : 'Bot (Hard)';

    const players: Array<Player & { score: number }> =
      game.minPlayers === 1 && !game.getBotMove
        ? [{ ...player, score: 0 }]
        : [
            { ...player, score: 0 },
            { id: 'bot', name: botName, isGuest: true, score: 0 },
          ];

    setLocalSession({
      sessionKey: `${game.id}-single-${Date.now()}`,
      mode: 'single',
      gameId: game.id,
      difficulty,
      players,
      startingPlayerIndex: 0,
      roundNumber: 1,
      gameState: game.createInitialState(players),
      outcome: { status: 'ongoing' },
    });
    if (SOLO_COUNTDOWN_GAMES.has(game.id)) {
      setCountdownGameName(game.name);
      setCountdownKey(`solo-${game.id}-1-${Date.now()}`);
    }
  };

  // Start Pass & Play
  const handleStartPassAndPlay = async (p2Name: string) => {
    if (!selectedGameId) return;
    const game = getGameModule(selectedGameId);
    if (!game) return;

    if (authUser && connectionStatus === 'connected') {
      const check = await setActivity(true, game.id);
      if (!check.ok) return;
    }

    window.history.pushState({}, '', `/game/${game.id}/pass-and-play`);

    const players: Array<Player & { score: number }> = [
      { ...player, score: 0 },
      { id: 'local-p2', name: p2Name, isGuest: true, score: 0 },
    ];

    setLocalSession({
      sessionKey: `${game.id}-pnp-${Date.now()}`,
      mode: 'pass-and-play',
      gameId: game.id,
      players,
      startingPlayerIndex: 0,
      roundNumber: 1,
      gameState: game.createInitialState(players),
      outcome: { status: 'ongoing' },
    });
  };

  // Apply move in local mode
  const handleLocalMove = (move: unknown) => {
    setLocalSession((prev) => {
      if (!prev) return prev;
      const moveType = (move as { type?: string } | null)?.type;
      const isEscapePostGameReset =
        prev.gameId === 'escape-room' &&
        (moveType === 'back_to_selector' || moveType === 'play_again');
      if (prev.outcome.status !== 'ongoing' && !isEscapePostGameReset) return prev;
      const game = getGameModule(prev.gameId);
      if (!game) return prev;

      let activeId = prev.gameState.currentPlayerId as string;
      if (prev.gameId === 'escape-room' || game.uiConfig?.simultaneousInRoom) {
        activeId = prev.players[0]?.id ?? '';
      } else if (
        prev.gameId === 'battleship' &&
        prev.gameState.phase === 'placement'
      ) {
        activeId = !prev.gameState.ready[prev.players[0].id]
          ? prev.players[0].id
          : prev.players[1].id;
      }

      const result = game.applyMove(prev.gameState, activeId, move);
      if (!result.ok) return prev;

      let finalState = result.state;
      // In Single Player Battleship, bot places its fleet immediately after human
      if (
        prev.gameId === 'battleship' &&
        prev.mode === 'single' &&
        finalState.phase === 'placement' &&
        !finalState.ready['bot'] &&
        game.getBotMove
      ) {
        const botPlacement = game.getBotMove(
          finalState,
          'bot',
          prev.difficulty ?? 'medium'
        );
        const botRes = game.applyMove(finalState, 'bot', botPlacement);
        if (botRes.ok) finalState = botRes.state;
      }

      const nextOutcome = game.evaluateOutcome(finalState);
      let nextPlayers = prev.players;

      if (nextOutcome.status === 'won') {
        nextPlayers = prev.players.map((p) =>
          p.id === nextOutcome.winnerId ? { ...p, score: p.score + 1 } : p
        );
        // Defer win chime for animated boards until their final visual frame settles
        if (soundEnabled && !ANIMATED_SETTLE_GAMES.has(prev.gameId)) playWinSound();
      } else if (soundEnabled) {
        playTapSound(activeId === prev.players[0].id ? 480 : 380);
      }

      return {
        ...prev,
        players: nextPlayers,
        gameState: finalState,
        outcome: nextOutcome,
      };
    });
  };

  // Determine synchronous visual animation settle state across room & local sessions.
  // Because this runs during render (not inside a useEffect), there is zero 1-frame flash
  // of early Winner banners, "Ready for round 2" dialogs, progress bars, or turn colors.
  const activeSessionKey = room
    ? `room:${room.code}:${room.gameId}:${room.roundNumber}`
    : localSession
    ? `local:${localSession.gameId}:${localSession.roundNumber}`
    : '';
  const activeGameId = room?.gameId ?? localSession?.gameId ?? '';
  const activeRawState = room ? room.gameState : localSession?.gameState;
  const activeRawOutcome: GameOutcome = room
    ? room.outcome ?? { status: 'ongoing' }
    : localSession?.outcome ?? { status: 'ongoing' };

  let currentAnimKey: string | null = null;
  if (activeRawState && ANIMATED_SETTLE_GAMES.has(activeGameId)) {
    if (activeGameId === 'carrom' || activeGameId === 'cannon-duels') {
      currentAnimKey =
        activeRawState.shotSeq > 0 && activeRawState.lastShot
          ? `${activeGameId}:${activeSessionKey}:${activeRawState.shotSeq}`
          : null;
    } else if (
      activeGameId === 'snakes-and-ladders' &&
      activeRawState.lastMove &&
      typeof activeRawState.lastMove === 'object'
    ) {
      let id = animObjIdMapRef.current.get(activeRawState.lastMove);
      if (!id) {
        id = nextAnimObjIdRef.current++;
        animObjIdMapRef.current.set(activeRawState.lastMove, id);
      }
      currentAnimKey = `snl:${activeSessionKey}:${id}`;
    }
  }

  if (lastSessionAnimRef.current.sessionKey !== activeSessionKey) {
    lastSessionAnimRef.current = {
      sessionKey: activeSessionKey,
      initialAnimKey: currentAnimKey,
    };
  }

  const isWaitingForSettle =
    currentAnimKey !== null &&
    currentAnimKey !== lastSessionAnimRef.current.initialAnimKey &&
    settledAnimKey !== currentAnimKey;

  // Hold Snakes & Ladders progress bar, active player ring, and turn background color
  // until the token finishes hopping & sliding to its final square.
  const displayActiveState =
    activeGameId === 'snakes-and-ladders' && isWaitingForSettle && activeRawState?.lastMove
      ? {
          ...activeRawState,
          positions: {
            ...activeRawState.positions,
            [activeRawState.lastMove.playerId]: activeRawState.lastMove.from,
          },
          currentPlayerId: activeRawState.lastMove.playerId,
        }
      : activeRawState;

  const displayActiveOutcome: GameOutcome =
    activeRawOutcome.status !== 'ongoing' && isWaitingForSettle
      ? { status: 'ongoing' }
      : activeRawOutcome;

  const handleVisualSettled = () => {
    if (currentAnimKey) {
      setSettledAnimKey(currentAnimKey);
    }
  };

  // Play deferred win sound exactly when animated boards finish settling
  useEffect(() => {
    if (!localSession || localSession.outcome.status !== 'won') return;
    if (!ANIMATED_SETTLE_GAMES.has(localSession.gameId)) return;
    if (isWaitingForSettle) return;
    const key = `local-${localSession.gameId}-${localSession.roundNumber}-${localSession.outcome.winnerId}`;
    if (lastWinSoundKeyRef.current === key) return;
    lastWinSoundKeyRef.current = key;
    if (soundEnabled) playWinSound();
  }, [localSession, isWaitingForSettle, soundEnabled]);

  // Bot turn scheduler: wait until any active board animation settles before starting the bot's turn
  useEffect(() => {
    if (!localSession || localSession.mode !== 'single') return;
    if (localSession.outcome.status !== 'ongoing') return;
    if (localSession.gameState.currentPlayerId !== 'bot') return;
    if (isWaitingForSettle) return;

    const game = getGameModule(localSession.gameId);
    if (!game?.getBotMove) return;

    const prevAnimMs =
      ANIMATED_SETTLE_GAMES.has(localSession.gameId)
        ? 0
        : typeof localSession.gameState?.lastShot?.animDurationMs === 'number'
        ? localSession.gameState.lastShot.animDurationMs
        : 0;
    const thinkMs = getBotThinkMs(localSession.gameId, localSession.gameState);

    const timer = window.setTimeout(() => {
      const botMove = game.getBotMove!(
        localSession.gameState,
        'bot',
        localSession.difficulty ?? 'medium'
      );
      handleLocalMove(botMove);
    }, prevAnimMs + thinkMs);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSession, isWaitingForSettle]);

  // Show dismissible guest sign-in nudge once per session after first finished match
  useEffect(() => {
    if (authUser) {
      setShowGuestPrompt(false);
      return;
    }
    const finished =
      (room?.phase === 'finished' && room.outcome?.status !== 'ongoing') ||
      (localSession && localSession.outcome.status !== 'ongoing');
    if (finished && sessionStorage.getItem('lobbyloop_guest_prompt_shown') !== '1') {
      sessionStorage.setItem('lobbyloop_guest_prompt_shown', '1');
      setShowGuestPrompt(true);
    }
  }, [authUser, room, localSession]);

  // Record local match stats & badges in MongoDB when a local match finishes
  // (Multiplayer match stats are recorded authoritatively by the server.)
  useEffect(() => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) return;

    if (localSession && localSession.outcome.status !== 'ongoing') {
      const matchKey = `local-${localSession.sessionKey}-${localSession.roundNumber}`;
      if (lastRecordedMatchRef.current === matchKey) return;
      lastRecordedMatchRef.current = matchKey;

      const won =
        localSession.outcome.status === 'won' &&
        localSession.outcome.winnerId === player.id;

      fetch(`${SERVER_URL}/api/auth/record-match`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          won,
          gameId: localSession.gameId,
          durationSeconds: 60,
          mode: 'local',
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.user) setAuthUser(d.user);
          if (d.ok && d.dailyStreakAwarded) setDailyStreakToast(d.dailyStreakAwarded);
        })
        .catch(() => {});
    }
  }, [localSession, player.id]);

  const handleLocalPlayAgain = () => {
    setLocalSession((prev) => {
      if (!prev) return prev;
      const game = getGameModule(prev.gameId);
      if (!game) return prev;

      const nextStart = (prev.startingPlayerIndex + 1) % prev.players.length;
      const ordered = [
        ...prev.players.slice(nextStart),
        ...prev.players.slice(0, nextStart),
      ];

      if (prev.mode === 'single' && SOLO_COUNTDOWN_GAMES.has(prev.gameId)) {
        setCountdownGameName(game.name);
        setCountdownKey(`solo-${prev.gameId}-${prev.roundNumber + 1}-${Date.now()}`);
      }

      return {
        ...prev,
        startingPlayerIndex: nextStart,
        roundNumber: prev.roundNumber + 1,
        gameState: game.createInitialState(ordered, prev.difficulty),
        outcome: { status: 'ongoing' },
      };
    });
  };

  const requestNavigateWithGuard = (
    destination:
      | { type: 'home' }
      | { type: 'friends' }
      | { type: 'profile' }
      | { type: 'game-detail'; gameId: string }
  ) => {
    if (room) {
      const isHost = room.hostId === myRoomPlayerId;
      setConfirmLeave({
        kind: 'room',
        mode: 'leave-room',
        destination,
        title: room.isDirect ? 'Leave match?' : 'Leave room?',
        description:
          room.isDirect && room.phase === 'playing'
            ? 'Leaving will end the current match for both players.'
            : room.phase === 'playing'
            ? isHost
              ? 'Leaving ends the current match for everyone and transfers host to another player.'
              : 'Leaving ends the current match for everyone and returns them to the lobby.'
            : 'Are you sure you want to leave this room?',
        confirmLabel: room.isDirect ? 'Leave Match' : 'Leave Room',
        cancelLabel: 'Stay',
        variant: 'danger',
      });
      return;
    }

    if (localSession && localSession.outcome.status === 'ongoing') {
      setConfirmLeave({
        kind: 'local',
        destination,
        title: 'Leave match?',
        description: 'Your current game progress will be lost.',
        confirmLabel: 'Leave Match',
        cancelLabel: 'Keep Playing',
      });
      return;
    }

    performDestinationNavigation(destination);
  };

  const performDestinationNavigation = (
    destination:
      | { type: 'home' }
      | { type: 'friends' }
      | { type: 'profile' }
      | { type: 'game-detail'; gameId: string }
      | { type: 'history-back' }
      | { type: 'lobby' }
  ) => {
    if (destination.type === 'lobby') {
      void roomBackToLobby();
      return;
    }
    if (destination.type === 'history-back') {
      guardKeyRef.current = null;
      skipNextPopStateGuardRef.current = true;
      window.history.back();
      return;
    }
    guardKeyRef.current = null;
    setLocalSession(null);
    clearError();
    if (destination.type === 'home') {
      setSelectedGameId(null);
      setView('home');
      if (window.location.pathname !== '/') {
        window.history.replaceState({}, '', '/');
      }
    } else if (destination.type === 'friends') {
      setSelectedGameId(null);
      setView('friends');
      if (window.location.pathname !== '/friends') {
        window.history.pushState({}, '', '/friends');
      }
    } else if (destination.type === 'profile') {
      handleOpenProfile();
    } else if (destination.type === 'game-detail') {
      setSelectedGameId(destination.gameId);
      setView('home');
      const target = `/game/${destination.gameId}`;
      if (window.location.pathname !== target) {
        window.history.replaceState({}, '', target);
      }
    }
  };

  const handleLogoClick = () => {
    requestNavigateWithGuard({ type: 'home' });
  };

  const selectedGame = selectedGameId ? getGameModule(selectedGameId) : undefined;
  const isConnecting =
    connectionStatus === 'connecting' || connectionStatus === 'waking';

  const activeBgClass = room
    ? room.phase === 'playing' && displayActiveState
      ? getTurnBackgroundClass(displayActiveState, displayActiveOutcome)
      : 'bg-slate-50'
    : localSession
    ? getTurnBackgroundClass(displayActiveState, displayActiveOutcome)
    : 'bg-slate-50';

  return (
    <div className={`min-h-dvh flex flex-col text-slate-900 transition-colors duration-300 ${activeBgClass}`}>
      <Header
        connectionStatus={connectionStatus}
        isSignedIn={Boolean(authUser)}
        rubyBalance={authUser?.wallet?.balance ?? 0}
        unreadCount={unreadCount}
        notificationsRefreshKey={notificationsRefreshKey}
        compactLogo={Boolean((room && room.phase === 'playing') || localSession)}
        inRoom={Boolean(room)}
        onLogoClick={handleLogoClick}
        onOpenWallet={() => setWalletOpen(true)}
        onUnreadCountChange={setUnreadCount}
        onFriendsChanged={() => {
          const token = localStorage.getItem(AUTH_TOKEN_KEY);
          if (!token) return;
          fetch(`${SERVER_URL}/api/friends`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((r) => r.json())
            .then((d) => {
              if (d.ok) setPendingRequestsCount((d.incoming ?? []).length);
            })
            .catch(() => {});
        }}
      />

      <div className="flex-1 max-w-5xl w-full mx-auto flex">
        {!room && !localSession && (
          <NavBar
            activeTab={
              (view === 'friends'
                ? 'friends'
                : view === 'profile' ||
                  view === 'profile-edit' ||
                  view === 'settings' ||
                  view === 'referral' ||
                  view === 'analytics'
                ? 'profile'
                : 'home') as MainTab
            }
            player={player}
            pendingRequestsCount={pendingRequestsCount}
            onSelectTab={(tab) => {
              if (tab === 'home') {
                handleLogoClick();
              } else if (tab === 'friends') {
                setView('friends');
                window.history.pushState({}, '', '/friends');
              } else {
                handleOpenProfile();
              }
            }}
          />
        )}

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-5 sm:py-7 pb-24 md:pb-8 space-y-5">
        {showGuestPrompt && !authUser && (
          <div className="rounded-2xl bg-accent-50 border border-accent-200 text-accent-900 px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-medium">
            <span>
              Want to save your stats &amp; badges?{' '}
              <button
                type="button"
                onClick={() => {
                  setShowGuestPrompt(false);
                  handleOpenProfile();
                }}
                className="font-bold underline hover:text-accent-700"
              >
                Save your profile
              </button>
            </span>
            <button
              type="button"
              onClick={() => setShowGuestPrompt(false)}
              className="p-1 rounded-lg hover:bg-accent-100 text-accent-600"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {socketError && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 flex items-center justify-between gap-3 text-xs font-medium">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{socketError}</span>
            </div>
            <button
              type="button"
              onClick={clearError}
              className="p-1 rounded-lg hover:bg-rose-100 text-rose-600"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 1. Profile Page (?view=profile) */}
        {view === 'profile' ? (
          <ProfilePage
            player={player}
            authUser={authUser}
            isRestoringAuth={isRestoringAuth}
            isSyncingAuth={isSyncingAuth}
            onRetryAuth={() => setAuthRetryTick((k) => k + 1)}
            onAuthSuccess={(token, user) => {
              setStoredAuthToken(token);
              saveCachedAuthUser(user);
              authSyncedRef.current = true;
              setIsSyncingAuth(false);
              setIsRestoringAuth(false);
              setAuthNotice(null);
              setAuthUser(user);
              const updated: Player = {
                id: user.id,
                name: user.displayName,
                isGuest: false,
                avatarId: user.avatarId ?? player.avatarId,
              };
              setPlayer(updated);
              savePlayer(updated);
            }}
            onOpenEditProfile={() => {
              setView('profile-edit');
              window.history.pushState({}, '', '/profile/edit');
            }}
            onOpenSettings={() => {
              setView('settings');
              window.history.pushState({}, '', '/settings');
            }}
            onOpenReferral={() => {
              setView('referral');
              window.history.pushState({}, '', '/referral');
            }}
            onOpenAnalytics={() => {
              setView('analytics');
              window.history.pushState({}, '', '/analytics');
            }}
          />
        ) : view === 'analytics' && authUser ? (
          <AnalyticsPage
            authUser={authUser}
            onBack={() => {
              setView('profile');
              window.history.pushState({}, '', '/profile');
            }}
          />
        ) : view === 'profile-edit' ? (
          <ProfileEditPage
            player={player}
            onUpdateName={handleUpdateName}
            onUpdateAvatar={handleUpdateAvatar}
            onBack={() => {
              setView('profile');
              window.history.pushState({}, '', '/profile');
            }}
          />
        ) : view === 'referral' && authUser ? (
          <ReferralPage
            authUser={authUser}
            onUserUpdated={setAuthUser}
            onBack={() => {
              setView('profile');
              window.history.pushState({}, '', '/profile');
            }}
          />
        ) : view === 'settings' ? (
          <SettingsPage
            authUser={authUser}
            soundEnabled={soundEnabled}
            accentColor={accentColor}
            onToggleSound={handleToggleSound}
            onChangeAccent={handleChangeAccent}
            onLogout={() => {
              clearAuthSession();
              localStorage.removeItem('lobbyloop_player_v1');
              authSyncedRef.current = false;
              setIsSyncingAuth(false);
              setIsRestoringAuth(false);
              setAuthUser(null);
              const freshGuest = getOrCreatePlayer();
              setPlayer(freshGuest);
              setView('profile');
              window.history.pushState({}, '', '/profile');
            }}
            onBack={() => {
              setView('profile');
              window.history.pushState({}, '', '/profile');
            }}
          />
        ) : view === 'friends' ? (
          <FriendsPage
            refreshKey={friendsRefreshKey}
            isSignedIn={Boolean(authUser)}
            presenceMap={presenceMap}
            pendingInvite={pendingInvite}
            onFetchPresence={fetchPresence}
            onDirectPlay={sendDirectInvite}
            onCancelInvite={cancelDirectInvite}
            onRequestsCountChange={setPendingRequestsCount}
            onOpenProfile={handleOpenProfile}
          />
        ) : room ? (
          room.phase === 'lobby' ? (
            <RoomLobby
              room={room}
              currentPlayerId={myRoomPlayerId}
              onStartGame={async () => {
                await startGame();
              }}
              onToggleReady={async () => {
                await toggleReady();
              }}
              onSwitchGame={async (gameId) => {
                await switchGame(gameId);
              }}
              onKickPlayer={async (targetPlayerId) => {
                await kickPlayer(targetPlayerId);
              }}
              onCloseRoom={async () => {
                guardKeyRef.current = null;
                await closeRoom();
              }}
              onLeaveRoom={async () => {
                guardKeyRef.current = null;
                await leaveRoom();
              }}
            />
          ) : (
            (() => {
              const roomGame = getGameModule(room.gameId);
              if (!roomGame || !room.gameState) return null;
              const Board = roomGame.Board;
              const currentTurnPlayerId = (room.gameState as { currentPlayerId: string })
                .currentPlayerId;
              const outcome = room.outcome ?? { status: 'ongoing' as const };
              const displayOutcome = displayActiveOutcome;
              const displayState = displayActiveState ?? room.gameState;
              const displayTurnPlayerId = (displayState as { currentPlayerId: string })
                .currentPlayerId;
              const isEscapeRoom = room.gameId === 'escape-room';
              const isSimultaneous =
                isEscapeRoom || Boolean(roomGame.uiConfig?.simultaneousInRoom);
              const isPlacement =
                room.gameId === 'battleship' &&
                (room.gameState as { phase?: string }).phase === 'placement';
              const isMyTurn = isSimultaneous
                ? true
                : isPlacement
                ? !(room.gameState as { ready?: Record<string, boolean> }).ready?.[myRoomPlayerId]
                : currentTurnPlayerId === myRoomPlayerId;

              return (
                <div className="space-y-5">
                  <Scoreboard
                    players={room.players}
                    currentPlayerId={displayTurnPlayerId}
                    viewerPlayerId={myRoomPlayerId}
                    playerColors={getPlayerDotColors(displayState)}
                    playerStatuses={getPlacementStatuses(
                      displayState,
                      room.players,
                      room.gameId
                    )}
                    playerCards={buildPlayerCards(
                      roomGame,
                      displayState,
                      room.players,
                      displayTurnPlayerId,
                      displayOutcome,
                      myRoomPlayerId
                    )}
                    outcome={displayOutcome}
                    roundNumber={room.roundNumber}
                    subtitle={room.isDirect ? 'Direct Match' : `Room ${room.code}`}
                    backLabel={
                      room.isDirect || room.hostId !== myRoomPlayerId
                        ? room.isDirect || outcome.status === 'ongoing'
                          ? 'Leave Match'
                          : 'Leave Room'
                        : outcome.status === 'ongoing'
                        ? 'End Match'
                        : undefined
                    }
                    hidePlayerCards={Boolean(roomGame.uiConfig?.hideScoreboardCards)}
                    hidePostGameBanner={isEscapeRoom}
                    rematchVotes={room.rematchVotes}
                    rematchNeeded={room.players.filter((p) => p.connected).length}
                    hasVotedRematch={Boolean(room.rematchVotes?.includes(myRoomPlayerId))}
                    opponentLeft={Boolean(room.directOpponentLeft)}
                    opponentLeftName={room.directOpponentLeftName}
                    hostDisconnectDeadline={room.hostDisconnectDeadline}
                    onPlayAgain={() => void roomPlayAgain()}
                    onBackToLobby={() => {
                      if (room.isDirect) {
                        if (outcome.status === 'ongoing') {
                          setConfirmLeave({
                            kind: 'room',
                            mode: 'leave-room',
                            destination: { type: 'home' },
                            title: 'Leave match?',
                            description: 'The current match will end for both players.',
                            confirmLabel: 'Leave Match',
                            cancelLabel: 'Keep Playing',
                          });
                        } else {
                          guardKeyRef.current = null;
                          void leaveRoom();
                        }
                      } else if (outcome.status === 'ongoing') {
                        const isRoomHost = room.hostId === myRoomPlayerId;
                        setConfirmLeave({
                          kind: 'room',
                          mode: isRoomHost ? 'back-to-lobby' : 'leave-room',
                          destination: isRoomHost ? { type: 'lobby' } : { type: 'home' },
                          title: isRoomHost ? 'End match?' : 'Leave match?',
                          description: isRoomHost
                            ? 'This will end the current match and return everyone to the lobby.'
                            : 'Leaving ends the current match and returns everyone else to the lobby.',
                          confirmLabel: isRoomHost ? 'End Match' : 'Leave Room',
                          cancelLabel: 'Stay',
                          variant: isRoomHost ? 'primary' : 'danger',
                        });
                      } else if (room.hostId === myRoomPlayerId) {
                        void roomBackToLobby();
                      } else {
                        setConfirmLeave({
                          kind: 'room',
                          mode: 'leave-room',
                          destination: { type: 'home' },
                          title: 'Leave room?',
                          description:
                            room.players.length <= 2
                              ? 'Leaving will end this room and return you home.'
                              : 'You will leave the room while others stay on the scoreboard.',
                          confirmLabel: 'Leave Room',
                          cancelLabel: 'Stay',
                          variant: 'danger',
                        });
                      }
                    }}
                    onOpenTutorial={
                      roomGame.tutorial?.length
                        ? () => setInGameTutorialOpen(true)
                        : undefined
                    }
                  />
                  {roomGame.tutorial && roomGame.tutorial.length > 0 && (
                    <HowToPlayModal
                      open={inGameTutorialOpen}
                      gameName={roomGame.name}
                      slides={roomGame.tutorial}
                      onClose={() => setInGameTutorialOpen(false)}
                    />
                  )}
                  <div className="relative">
                    {(connectionStatus === 'reconnecting' || connectionStatus === 'waking') && (
                      <div className="absolute inset-0 z-20 rounded-3xl bg-white/75 backdrop-blur-[2px] flex items-center justify-center">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-900 text-white text-xs font-semibold shadow-lg">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Reconnecting to match…
                        </div>
                      </div>
                    )}
                    <Board
                      state={room.gameState}
                      currentPlayerId={
                        room.gameId === 'battleship' || isSimultaneous
                          ? myRoomPlayerId
                          : currentTurnPlayerId
                      }
                      viewerPlayerId={myRoomPlayerId}
                      players={room.players}
                      outcome={outcome}
                      disabled={
                        !isMyTurn ||
                        outcome.status !== 'ongoing' ||
                        Boolean(countdownKey) ||
                        connectionStatus === 'reconnecting' ||
                        connectionStatus === 'waking'
                      }
                      onVisualSettled={handleVisualSettled}
                      onMove={(move) => {
                        if (
                          !isMyTurn ||
                          countdownKey ||
                          connectionStatus === 'reconnecting' ||
                          connectionStatus === 'waking'
                        ) {
                          return;
                        }
                        if (soundEnabled) playTapSound(460);
                        void sendMove(move);
                      }}
                    />
                  </div>
                </div>
              );
            })()
          )
        ) : localSession ? (
          /* 2. Local Single-Player or Pass & Play View */
          (() => {
            const game = getGameModule(localSession.gameId);
            if (!game) return null;
            const Board = game.Board;
            const currentTurnPlayerId = localSession.gameState.currentPlayerId as string;
            const isBotTurn =
              localSession.mode === 'single' && currentTurnPlayerId === 'bot';
            const displayLocalOutcome = displayActiveOutcome;
            const displayLocalState = displayActiveState ?? localSession.gameState;
            const displayLocalTurnId = displayLocalState.currentPlayerId as string;

            return (
              <div className="space-y-5">
                <Scoreboard
                  players={localSession.players}
                  currentPlayerId={displayLocalTurnId}
                  viewerPlayerId={
                    localSession.mode === 'single' ? player.id : undefined
                  }
                  playerColors={getPlayerDotColors(displayLocalState)}
                  playerStatuses={getPlacementStatuses(displayLocalState)}
                  playerCards={buildPlayerCards(
                    game,
                    displayLocalState,
                    localSession.players,
                    displayLocalTurnId,
                    displayLocalOutcome,
                    localSession.mode === 'single' ? player.id : undefined
                  )}
                  outcome={displayLocalOutcome}
                  roundNumber={localSession.roundNumber}
                  subtitle={
                    localSession.mode === 'single'
                      ? game.uiConfig?.showBotDifficulty === false
                        ? 'Solo'
                        : `Solo (${localSession.difficulty})`
                      : 'Pass & Play'
                  }
                  hidePlayerCards={Boolean(game.uiConfig?.hideScoreboardCards)}
                  onPlayAgain={handleLocalPlayAgain}
                  onBackToLobby={() => {
                    const dest = selectedGameId
                      ? ({ type: 'game-detail', gameId: selectedGameId } as const)
                      : ({ type: 'home' } as const);
                    requestNavigateWithGuard(dest);
                  }}
                  onOpenTutorial={
                    game.tutorial?.length ? () => setInGameTutorialOpen(true) : undefined
                  }
                />
                {game.tutorial && game.tutorial.length > 0 && (
                  <HowToPlayModal
                    open={inGameTutorialOpen}
                    gameName={game.name}
                    slides={game.tutorial}
                    onClose={() => setInGameTutorialOpen(false)}
                  />
                )}
                <Board
                  state={localSession.gameState}
                  currentPlayerId={
                    localSession.gameId === 'escape-room' || game.uiConfig?.simultaneousInRoom
                      ? localSession.players[0]?.id ?? ''
                      : currentTurnPlayerId
                  }
                  viewerPlayerId={
                    localSession.mode === 'single' ? player.id : undefined
                  }
                  players={localSession.players}
                  outcome={localSession.outcome}
                  disabled={isBotTurn || localSession.outcome.status !== 'ongoing' || Boolean(countdownKey)}
                  onVisualSettled={handleVisualSettled}
                  onMove={(move) => {
                    if (isBotTurn || countdownKey) return;
                    handleLocalMove(move);
                  }}
                />
              </div>
            );
          })()
        ) : selectedGame ? (
          /* 3. Selected Game Mode Page (?game=<id>) */
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setSelectedGameId(null);
                window.history.pushState({}, '', '/');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All
            </button>

            <ModeSelector
              game={selectedGame}
              onStartSingle={(diff) => {
                void handleStartSingle(diff);
              }}
              onStartPassAndPlay={(p2Name) => {
                void handleStartPassAndPlay(p2Name);
              }}
              onCreateRoom={async () => {
                await createRoom(selectedGame.id);
              }}
              onJoinRoom={async (code) => {
                await joinRoom(code);
              }}
              isConnecting={isConnecting}
            />
          </div>
        ) : (
          /* 4. Home Lobby View (/) */
          <div className="space-y-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Talk big. Play bigger.
              </h1>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">Play with Friends</div>
                    <div className="text-xs text-slate-500">Create a room or join one</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isConnecting}
                  onClick={() => setCreateRoomPickerOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  {isConnecting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create Room
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (homeRoomCode.trim().length === 6) {
                    void joinRoom(homeRoomCode.trim().toUpperCase());
                  }
                }}
                className="flex flex-col min-[360px]:flex-row items-stretch min-[360px]:items-center gap-2"
              >
                <div className="flex-1 min-w-0">
                  <CodeInput
                    value={homeRoomCode}
                    onChange={setHomeRoomCode}
                    accent="emerald"
                    ariaLabel="Enter 6-character room code"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isConnecting || homeRoomCode.trim().length < 6}
                  className="px-4 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold transition-colors shrink-0"
                >
                  Join
                </button>
              </form>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'room', label: 'Room' },
                  { id: 'solo', label: 'Solo' },
                  { id: 'pass-and-play', label: 'Pass & Play' },
                ] as const
              ).map((tab) => {
                const active = modeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setModeFilter(tab.id)}
                    className={[
                      'px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors',
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
                    ].join(' ')}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {GAME_MODULES.filter((game) => {
                if (modeFilter === 'solo') return game.supportsSinglePlayer;
                if (modeFilter === 'pass-and-play') return game.supportsPassAndPlay;
                if (modeFilter === 'room') return game.supportsRoom;
                return true;
              }).map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  onSelect={() => handleSelectGame(game.id)}
                />
              ))}
            </div>
          </div>
        )}
      </main>
      </div>
      {authUser && (
        <WalletModal
          open={walletOpen}
          balance={authUser.wallet?.balance ?? 0}
          lifetimeEarned={authUser.wallet?.lifetimeEarned ?? 0}
          onClose={() => setWalletOpen(false)}
        />
      )}
      <ConfirmDialog
        open={Boolean(confirmLeave)}
        title={confirmLeave?.title ?? 'Leave room?'}
        description={confirmLeave?.description}
        confirmLabel={confirmLeave?.confirmLabel ?? 'Leave'}
        cancelLabel={confirmLeave?.cancelLabel ?? 'Stay'}
        variant={confirmLeave?.variant ?? 'danger'}
        secondaryLabel={confirmLeave?.secondaryLabel}
        secondaryVariant={confirmLeave?.secondaryVariant}
        onSecondary={
          confirmLeave?.secondaryAction === 'leave-room'
            ? () => {
                setConfirmLeave(null);
                guardKeyRef.current = null;
                void leaveRoom({ skipOnEnded: true });
                performDestinationNavigation({ type: 'home' });
              }
            : undefined
        }
        onCancel={() => {
          const action = confirmLeave;
          setConfirmLeave(null);
          // Re-arm the same-URL history guard so the next Back swipe is also caught without flashing
          if (action?.destination.type === 'history-back' && guardKeyRef.current) {
            window.history.pushState(
              { llGuard: guardKeyRef.current },
              '',
              window.location.pathname
            );
          }
        }}
        onConfirm={() => {
          const action = confirmLeave;
          setConfirmLeave(null);
          if (!action) return;
          if (action.kind === 'room') {
            if (action.mode === 'back-to-lobby') {
              void roomBackToLobby();
              return;
            }
            guardKeyRef.current = null;
            void leaveRoom({ skipOnEnded: true });
            performDestinationNavigation(action.destination);
          } else {
            guardKeyRef.current = null;
            performDestinationNavigation(action.destination);
          }
        }}
      />
      <StartCountdown
        triggerKey={countdownKey}
        gameName={countdownGameName}
        onComplete={() => setCountdownKey(null)}
      />
      <Toast
        open={Boolean(dailyStreakToast)}
        tone="amber"
        autoDismissMs={6000}
        onDismiss={() => setDailyStreakToast(null)}
      >
        {dailyStreakToast && (
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              Day {dailyStreakToast.current} Streak!{' '}
              <span className="font-bold text-rose-600 inline-flex items-center gap-0.5">
                +{dailyStreakToast.reward}
                <RubyIcon className="w-3.5 h-3.5" />
              </span>{' '}
              added to your wallet.
            </span>
          </div>
        )}
      </Toast>

      <Toast
        open={Boolean(authNotice)}
        tone="dark"
        autoDismissMs={6000}
        onDismiss={() => setAuthNotice(null)}
      >
        {authNotice}
      </Toast>

      <Toast
        open={Boolean(directNotice) && !incomingInvite && !authNotice}
        tone="dark"
        autoDismissMs={5000}
        onDismiss={clearDirectNotice}
      >
        {directNotice}
      </Toast>

      <Toast
        open={Boolean(incomingInvite)}
        tone="light"
        primaryAction={
          incomingInvite
            ? {
                label: 'Accept',
                variant: 'emerald',
                onClick: async () => {
                  if (room) {
                    setPendingInviteAccept({
                      inviteId: incomingInvite.inviteId,
                      fromName: incomingInvite.fromUser.displayName,
                      roomCode: room.code,
                    });
                    return;
                  }
                  const res = await respondDirectInvite(incomingInvite.inviteId, true);
                  if (res.ok) {
                    setLocalSession(null);
                    setView('home');
                  }
                },
              }
            : undefined
        }
        secondaryAction={
          incomingInvite
            ? {
                label: 'Decline',
                variant: 'danger',
                onClick: () => void respondDirectInvite(incomingInvite.inviteId, false),
              }
            : undefined
        }
      >
        {incomingInvite && (
          <span>
            <span className="font-bold text-slate-900">
              {incomingInvite.fromUser.displayName}
            </span>{' '}
            wants to play{' '}
            <span className="font-bold text-slate-900">
              {getGameModule(incomingInvite.gameId)?.name ?? incomingInvite.gameId}
            </span>
          </span>
        )}
      </Toast>
      <ConfirmDialog
        open={Boolean(pendingInviteAccept)}
        title="Leave current room?"
        description={
          pendingInviteAccept
            ? `You'll leave room ${pendingInviteAccept.roomCode} to play with ${pendingInviteAccept.fromName}.`
            : undefined
        }
        confirmLabel="Switch Match"
        cancelLabel="Stay"
        variant="primary"
        onCancel={() => setPendingInviteAccept(null)}
        onConfirm={async () => {
          const target = pendingInviteAccept;
          setPendingInviteAccept(null);
          if (!target) return;
          const res = await respondDirectInvite(target.inviteId, true);
          if (res.ok) {
            setLocalSession(null);
            setView('home');
          }
        }}
      />
      <GamePickerModal
        open={createRoomPickerOpen}
        title="Create a Room"
        subtitle="Pick a game to start your room lobby."
        onSelect={(gameId) => {
          setCreateRoomPickerOpen(false);
          void createRoom(gameId);
        }}
        onClose={() => setCreateRoomPickerOpen(false)}
      />
    </div>
  );
}

export default App;
