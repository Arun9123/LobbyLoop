import type { RoomId } from '../types';
import type { RoomSceneBundle } from './types';
import { midnightStudyScene } from './MidnightStudyScene';
import { submarineBreachScene } from './SubmarineBreachScene';
import { bankVaultScene } from './BankVaultScene';
import { spaceStationScene } from './SpaceStationScene';

const SCENE_REGISTRY: Record<RoomId, RoomSceneBundle> = {
  'midnight-study': midnightStudyScene,
  'submarine-breach': submarineBreachScene,
  'bank-vault-404': bankVaultScene,
  'space-station-airlock': spaceStationScene,
};

export function getRoomScene(roomId: RoomId): RoomSceneBundle {
  return SCENE_REGISTRY[roomId];
}
