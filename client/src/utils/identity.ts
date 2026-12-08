import type { Player } from '../types/player';

const PLAYER_STORAGE_KEY = 'lobbyloop_player_v1';
const SESSION_STORAGE_KEY = 'lobbyloop_session_id_v1';
const ACTIVE_ROOM_KEY = 'lobbyloop_active_room_v1';

const ADJECTIVES = [
  'Swift',
  'Clever',
  'Bright',
  'Calm',
  'Bold',
  'Lucky',
  'Nimble',
  'Crisp',
  'Sunny',
  'Quiet',
  'Witty',
  'Brave',
];

const NOUNS = [
  'Fox',
  'Owl',
  'Lynx',
  'Otter',
  'Finch',
  'Panda',
  'Hare',
  'Kite',
  'Seal',
  'Wren',
  'Puma',
  'Hawk',
];

export function generateGuestName(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  return `${adj}${noun}`;
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreatePlayer(): Player {
  try {
    const raw = localStorage.getItem(PLAYER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Player>;
      if (parsed.id && parsed.name) {
        return {
          id: parsed.id,
          name: parsed.name,
          isGuest: parsed.isGuest ?? true,
          avatarId: parsed.avatarId,
        };
      }
    }
  } catch {
    // Ignore storage errors and fall back to fresh guest
  }

  const fresh: Player = {
    id: generateId('ply'),
    name: generateGuestName(),
    isGuest: true,
  };
  savePlayer(fresh);
  return fresh;
}

export function savePlayer(player: Player): void {
  try {
    localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(player));
  } catch {
    // Ignore storage quota errors
  }
}

export function getOrCreateSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing) return existing;
    const fresh = generateId('sess');
    sessionStorage.setItem(SESSION_STORAGE_KEY, fresh);
    return fresh;
  } catch {
    return generateId('sess');
  }
}

export function getStoredActiveRoom(): string | null {
  try {
    return sessionStorage.getItem(ACTIVE_ROOM_KEY);
  } catch {
    return null;
  }
}

export function setStoredActiveRoom(code: string | null): void {
  try {
    if (code) {
      sessionStorage.setItem(ACTIVE_ROOM_KEY, code.toUpperCase());
    } else {
      sessionStorage.removeItem(ACTIVE_ROOM_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
