export const AUTH_TOKEN_KEY = 'lobbyloop_auth_token';
export const AUTH_USER_CACHE_KEY = 'lobbyloop_auth_user_v1';

export function getStoredAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string): void {
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedAuthUser<T>(): T | null {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) {
      localStorage.removeItem(AUTH_USER_CACHE_KEY);
      return null;
    }
    const raw = localStorage.getItem(AUTH_USER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as T;
    if (!parsed || typeof parsed !== 'object' || !('id' in parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveCachedAuthUser<T>(user: T): void {
  try {
    if (!localStorage.getItem(AUTH_TOKEN_KEY)) return;
    localStorage.setItem(AUTH_USER_CACHE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}
