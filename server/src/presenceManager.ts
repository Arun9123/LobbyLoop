import crypto from 'node:crypto';
import type { PlayerInfo } from './types.js';

export type PresenceStatus = 'online' | 'in_game' | 'offline';

export interface UserPresence {
  status: PresenceStatus;
  gameId?: string;
}

export interface DirectInvite {
  inviteId: string;
  fromUserId: string;
  fromUsername: string;
  fromDisplayName: string;
  fromAvatarId?: string;
  fromPlayer: PlayerInfo;
  fromSessionId: string;
  fromSocketId: string;
  toUserId: string;
  gameId: string;
  createdAt: number;
}

const INVITE_TTL_MS = 60_000;

export class PresenceManager {
  private userSockets = new Map<string, Set<string>>();
  private socketToUser = new Map<string, string>();
  private socketInGame = new Map<string, { gameId: string; roomCode?: string }>();
  private pendingInvites = new Map<string, DirectInvite>();

  registerSocket(userId: string, socketId: string): boolean {
    const prevUser = this.socketToUser.get(socketId);
    if (prevUser && prevUser !== userId) {
      this.unregisterSocket(socketId);
    }

    let sockets = this.userSockets.get(userId);
    const wasOffline = !sockets || sockets.size === 0;
    if (!sockets) {
      sockets = new Set();
      this.userSockets.set(userId, sockets);
    }
    sockets.add(socketId);
    this.socketToUser.set(socketId, userId);
    return wasOffline;
  }

  unregisterSocket(socketId: string): { userId: string; wentOffline: boolean; wasInGame: boolean } | null {
    const userId = this.socketToUser.get(socketId);
    const wasInGame = this.socketInGame.delete(socketId);
    if (!userId) return null;
    this.socketToUser.delete(socketId);

    const sockets = this.userSockets.get(userId);
    if (sockets) {
      sockets.delete(socketId);
      if (sockets.size === 0) {
        this.userSockets.delete(userId);
        return { userId, wentOffline: true, wasInGame };
      }
    }
    return { userId, wentOffline: false, wasInGame };
  }

  getUserIdBySocket(socketId: string): string | undefined {
    return this.socketToUser.get(socketId);
  }

  getUserSocketIds(userId: string): string[] {
    const sockets = this.userSockets.get(userId);
    return sockets ? Array.from(sockets) : [];
  }

  setSocketInGame(socketId: string, inGame: boolean, gameId?: string, roomCode?: string): void {
    if (inGame && gameId) {
      this.socketInGame.set(socketId, { gameId, roomCode });
    } else {
      this.socketInGame.delete(socketId);
    }
  }

  setUserInGame(userId: string, inGame: boolean, gameId?: string, roomCode?: string): void {
    const sockets = this.userSockets.get(userId);
    if (!sockets) return;
    if (inGame && gameId) {
      for (const sid of sockets) {
        this.socketInGame.set(sid, { gameId, roomCode });
      }
    } else {
      for (const sid of sockets) {
        this.socketInGame.delete(sid);
      }
    }
  }

  clearUserRoomActivity(userId: string, roomCode: string): void {
    const sockets = this.userSockets.get(userId);
    if (!sockets) return;
    for (const sid of sockets) {
      const info = this.socketInGame.get(sid);
      if (info?.roomCode === roomCode) {
        this.socketInGame.delete(sid);
      }
    }
  }

  getUserInGameInfo(
    userId: string,
    exceptSocketId?: string
  ): { socketId: string; gameId: string; roomCode?: string } | null {
    const sockets = this.userSockets.get(userId);
    if (!sockets) return null;
    for (const sid of sockets) {
      if (exceptSocketId && sid === exceptSocketId) continue;
      const info = this.socketInGame.get(sid);
      if (info) {
        return { socketId: sid, gameId: info.gameId, roomCode: info.roomCode };
      }
    }
    return null;
  }

  isUserInGameOnOtherSocket(userId: string, socketId: string): boolean {
    return this.getUserInGameInfo(userId, socketId) !== null;
  }

  getStatus(userId: string): UserPresence {
    const sockets = this.userSockets.get(userId);
    if (!sockets || sockets.size === 0) {
      return { status: 'offline' };
    }
    for (const sid of sockets) {
      const gameInfo = this.socketInGame.get(sid);
      if (gameInfo) {
        return { status: 'in_game', gameId: gameInfo.gameId };
      }
    }
    return { status: 'online' };
  }

  getBulkStatus(userIds: string[]): Record<string, UserPresence> {
    const map: Record<string, UserPresence> = {};
    for (const uid of userIds) {
      map[uid] = this.getStatus(uid);
    }
    return map;
  }

  createInvite(invite: Omit<DirectInvite, 'inviteId' | 'createdAt'>): { invite: DirectInvite; replacedIds: string[] } {
    this.cleanupExpiredInvites();
    const replacedIds: string[] = [];
    for (const [id, existing] of this.pendingInvites.entries()) {
      if (existing.fromUserId === invite.fromUserId && existing.toUserId === invite.toUserId) {
        this.pendingInvites.delete(id);
        replacedIds.push(id);
      }
    }
    const inviteId = crypto.randomUUID();
    const full: DirectInvite = {
      ...invite,
      inviteId,
      createdAt: Date.now(),
    };
    this.pendingInvites.set(inviteId, full);
    return { invite: full, replacedIds };
  }

  cancelInviteBySender(inviteId: string, fromUserId: string): DirectInvite | null {
    const inv = this.pendingInvites.get(inviteId);
    if (!inv || inv.fromUserId !== fromUserId) return null;
    this.pendingInvites.delete(inviteId);
    return inv;
  }

  consumeInvite(inviteId: string): DirectInvite | null {
    const inv = this.pendingInvites.get(inviteId);
    this.pendingInvites.delete(inviteId);
    if (!inv || Date.now() - inv.createdAt > INVITE_TTL_MS) {
      return null;
    }
    return inv;
  }

  cancelInvitesForTarget(toUserId: string): DirectInvite[] {
    const cancelled: DirectInvite[] = [];
    const now = Date.now();
    for (const [id, inv] of this.pendingInvites.entries()) {
      if (inv.toUserId === toUserId) {
        this.pendingInvites.delete(id);
        if (now - inv.createdAt <= INVITE_TTL_MS) {
          cancelled.push(inv);
        }
      }
    }
    return cancelled;
  }

  cancelInvitesFromUser(fromUserId: string): DirectInvite[] {
    const cancelled: DirectInvite[] = [];
    const now = Date.now();
    for (const [id, inv] of this.pendingInvites.entries()) {
      if (inv.fromUserId === fromUserId) {
        this.pendingInvites.delete(id);
        if (now - inv.createdAt <= INVITE_TTL_MS) {
          cancelled.push(inv);
        }
      }
    }
    return cancelled;
  }

  cleanupExpiredInvites(): void {
    const now = Date.now();
    for (const [id, inv] of this.pendingInvites.entries()) {
      if (now - inv.createdAt > INVITE_TTL_MS) {
        this.pendingInvites.delete(id);
      }
    }
  }
}
