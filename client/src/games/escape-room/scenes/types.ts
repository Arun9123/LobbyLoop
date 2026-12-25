import type { ComponentType } from 'react';
import type { EscapeRoomState } from '../types';

export interface RoomSceneProps {
  state: EscapeRoomState;
  offsetX: number;
  hoveredHotspotId: string | null;
  pulseHotspotId: string | null;
}

export interface RoomSceneBundle {
  /** Shared gradients, patterns, filters, and keyframes rendered once inside <defs>. */
  Defs: ComponentType;
  /** Panoramic 2400x320 wall artwork rendered at offsetX = 0 and offsetX = 2400. */
  Scene: ComponentType<RoomSceneProps>;
}
