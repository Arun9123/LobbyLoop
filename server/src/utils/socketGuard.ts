import type { PlayerInfo } from '../types.js';

export type AckCallback<T = unknown> = (response: T) => void;

export function safeAck<T = unknown>(ack: unknown, response: T): void {
  if (typeof ack === 'function') {
    ack(response);
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isNonEmptyString(value: unknown, maxLen = 200): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLen;
}

export function parsePlayerInfo(raw: unknown): PlayerInfo | null {
  if (!isRecord(raw)) return null;
  if (!isNonEmptyString(raw.id, 100)) return null;
  const name =
    typeof raw.name === 'string' && raw.name.trim().length > 0
      ? raw.name.trim().slice(0, 20)
      : 'Guest';
  const avatarId =
    typeof raw.avatarId === 'string' && raw.avatarId.trim().length > 0
      ? raw.avatarId.trim().slice(0, 40)
      : undefined;
  return {
    id: raw.id.trim(),
    name,
    isGuest: Boolean(raw.isGuest),
    ...(avatarId ? { avatarId } : {}),
  };
}

export function parsePartialPlayerInfo(raw: unknown): Partial<PlayerInfo> | undefined {
  if (!isRecord(raw)) return undefined;
  const out: Partial<PlayerInfo> = {};
  if (typeof raw.name === 'string' && raw.name.trim().length > 0) {
    out.name = raw.name.trim().slice(0, 20);
  }
  if (typeof raw.avatarId === 'string' && raw.avatarId.trim().length > 0) {
    out.avatarId = raw.avatarId.trim().slice(0, 40);
  }
  return out;
}

export function wrapSocketHandler(
  eventName: string,
  handler: (payload: unknown, ack: AckCallback | undefined) => unknown | Promise<unknown>
): (payload?: unknown, ack?: unknown) => void {
  return (payload?: unknown, ack?: unknown) => {
    const ackFn = typeof ack === 'function' ? (ack as AckCallback) : undefined;
    try {
      const result = handler(payload, ackFn);
      if (result instanceof Promise) {
        result.catch((err) => {
          console.error(`Socket handler error [${eventName}]:`, err);
          safeAck(ackFn, { ok: false, error: 'Invalid request or server error.' });
        });
      }
    } catch (err) {
      console.error(`Socket handler error [${eventName}]:`, err);
      safeAck(ackFn, { ok: false, error: 'Invalid request or server error.' });
    }
  };
}
