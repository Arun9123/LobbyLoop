import { midnightStudyRoom } from './midnightStudy.ts';
import { submarineBreachRoom } from './submarineBreach.ts';
import { bankVault404Room } from './bankVault404.ts';
import type { RoomConfig, RoomId } from '../types';

export const ESCAPE_ROOMS: RoomConfig[] = [
  midnightStudyRoom,
  submarineBreachRoom,
  bankVault404Room,
];

export function getEscapeRoom(roomId: RoomId | null): RoomConfig | undefined {
  if (!roomId) return undefined;
  return ESCAPE_ROOMS.find((r) => r.id === roomId);
}
