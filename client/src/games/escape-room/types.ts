export type RoomId = 'midnight-study' | 'submarine-breach' | 'bank-vault-404' | 'space-station-airlock';

export type WallDirection = 'N' | 'E' | 'S' | 'W';

export type HotspotWidgetType =
  | 'info'
  | 'collect'
  | 'item-target'
  | 'keypad-4'
  | 'valves'
  | 'morse'
  | 'fuses'
  | 'laser-grid'
  | 'o2-gauges';

export interface HintSet {
  puzzleId: string;
  title: string;
  getHints: (puzzleData: Record<string, any>) => [string, string, string];
}

export interface HotspotConfig {
  id: string;
  label: string;
  wall: WallDirection;
  x: number;
  y: number;
  width: number;
  height: number;
  widget: HotspotWidgetType;
  requiredItem?: string;
  puzzleId?: string;
}

export interface ItemConfig {
  id: string;
  name: string;
  description: string;
  icon: 'uv-light' | 'cipher-note' | 'brass-key' | 'sonar-log' | 'fuse-core' | 'vault-keycard' | 'vault-blueprint' | 'crew-keycard';
}

export interface RoomConfig {
  id: RoomId;
  title: string;
  subtitle: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  estimatedTime: string;
  themeColor: string;
  hotspots: HotspotConfig[];
  items: Record<string, ItemConfig>;
  hints: HintSet[];
  finalPuzzleId: string;
  generatePuzzleData: (seed: number) => Record<string, any>;
  validatePuzzle: (
    puzzleId: string,
    answer: unknown,
    state: EscapeRoomState
  ) => { ok: boolean; error?: string; rewardItem?: string; unlockHotspot?: string; message?: string };
}

export interface EscapeRoomState {
  phase: 'selecting' | 'playing' | 'escaped';
  roomId: RoomId | null;
  seed: number;
  startedAt: number | null;
  escapedAt: number | null;
  inventory: string[];
  unlockedHotspots: string[];
  solvedPuzzles: string[];
  revealedHints: Record<string, number>;
  hintsUsed: number;
  inspecting: Record<string, string>;
  puzzleData: Record<string, any>;
  lastActionMessage: string | null;
  hostId: string;
}

export type EscapeRoomMove =
  | { type: 'select_room'; roomId: RoomId; seed?: number }
  | { type: 'inspect_hotspot'; hotspotId: string | null }
  | { type: 'collect_item'; itemId: string; hotspotId: string }
  | { type: 'use_item'; itemId: string; targetHotspotId: string }
  | { type: 'submit_puzzle'; puzzleId: string; answer: unknown }
  | { type: 'reveal_hint'; puzzleId: string }
  | { type: 'play_again'; seed?: number }
  | { type: 'back_to_selector' };
