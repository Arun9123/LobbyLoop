import { midnightStudyRoom } from './midnightStudy.ts';
import { submarineBreachRoom } from './submarineBreach.ts';
import { bankVault404Room } from './bankVault404.ts';
import { spaceStationAirlockRoom } from './spaceStationAirlock.ts';
import type { RoomConfig, RoomId } from '../types.ts';

export const ESCAPE_ROOMS: RoomConfig[] = [
  midnightStudyRoom,
  submarineBreachRoom,
  bankVault404Room,
  spaceStationAirlockRoom,
];

export function getEscapeRoom(roomId: RoomId | null): RoomConfig | undefined {
  if (!roomId) return undefined;
  return ESCAPE_ROOMS.find((r) => r.id === roomId);
}
