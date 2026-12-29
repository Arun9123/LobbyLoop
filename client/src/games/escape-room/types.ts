export type RoomId =
  | 'midnight-study'
  | 'submarine-breach'
  | 'bank-vault-404'
  | 'space-station-airlock';

export type WallDirection = 'N' | 'E' | 'S' | 'W';

export type HotspotWidgetType =
  | 'info'
  | 'decoy'
  | 'collect'
  | 'item-target'
  | 'keypad-4'
  | 'rotary-safe'
  | 'bookshelf-pull'
  | 'valves'
  | 'morse'
  | 'fuses'
  | 'laser-grid'
  | 'vault-wheel'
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
  /** Puzzle IDs that must be solved before this hotspot activates or unlocks. */
  requiresSolved?: string[];
  /** Message shown if inspected before prerequisites are met. */
  lockedMessage?: string;
  /** Diegetic message shown immediately in viewport toast when tapping a decoy. */
  flavorText?: string;
  /** Custom prompt copy for item-target widgets (fixes hardcoded painting text). */
  itemPrompt?: {
    lockedText: string;
    actionLabel: string;
  };
}

export type ItemIconId =
  | 'uv-light'
  | 'cipher-note'
  | 'brass-key'
  | 'sonar-log'
  | 'fuse-core'
  | 'vault-keycard'
  | 'vault-blueprint'
  | 'crew-keycard';

export interface ItemConfig {
  id: string;
  name: string;
  description: string;
  icon: ItemIconId;
}

export interface PuzzleValidationResult {
  ok: boolean;
  error?: string;
  rewardItem?: string;
  unlockHotspot?: string;
  unlockHotspots?: string[];
  message?: string;
}

export interface UseItemValidationResult {
  ok: boolean;
  error?: string;
  rewardItem?: string;
  unlockHotspot?: string;
  solvePuzzleId?: string;
  message?: string;
}

export interface RoomConfig {
  id: RoomId;
  title: string;
  subtitle: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  estimatedTime: string;
  themeColor: string;
  accentHex: string;
  hotspots: HotspotConfig[];
  items: Record<string, ItemConfig>;
  hints: HintSet[];
  /** Ordered puzzle IDs used to compute HUD completion progress. */
  puzzleSteps: string[];
  finalPuzzleId: string;
  generatePuzzleData: (seed: number) => Record<string, any>;
  /** Optional strict check ensuring item actually resides at hotspotId for this seed. */
  validateCollect?: (
    itemId: string,
    hotspotId: string,
    state: EscapeRoomState
  ) => { ok: boolean; error?: string; message?: string };
  /** Optional custom handler for using an item on a hotspot. */
  validateUseItem?: (
    itemId: string,
    targetHotspotId: string,
    state: EscapeRoomState
  ) => UseItemValidationResult;
  validatePuzzle: (
    puzzleId: string,
    answer: unknown,
    state: EscapeRoomState
  ) => PuzzleValidationResult;
}

export interface PlayerRunState {
  inventory: string[];
  unlockedHotspots: string[];
  solvedPuzzles: string[];
  revealedHints: Record<string, number>;
  hintsUsed: number;
  escapedAt: number | null;
}

export interface ActivePing {
  playerId: string;
  hotspotId: string;
  wall: WallDirection;
  label: string;
  at: number;
}

export interface PinnedClue {
  id: string;
  label: string;
  value: string;
  wall: WallDirection;
  byPlayerId: string;
  at: number;
}

export interface TeamCallout {
  id: string;
  playerId: string;
  text: string;
  at: number;
}

export interface EscapeRoomState {
  phase: 'selecting' | 'playing' | 'escaped';
  mode: 'coop' | 'race';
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
  playerIds: string[];
  playerRuns: Record<string, PlayerRunState>;
  winnerId: string | null;
  activePing: ActivePing | null;
  pinnedClues: PinnedClue[];
  callouts: TeamCallout[];
}

export type EscapeRoomMove =
  | { type: 'select_room'; roomId: RoomId; mode?: 'coop' | 'race'; seed?: number }
  | { type: 'inspect_hotspot'; hotspotId: string | null }
  | { type: 'collect_item'; itemId: string; hotspotId: string }
  | { type: 'use_item'; itemId: string; targetHotspotId: string }
  | { type: 'submit_puzzle'; puzzleId: string; answer: unknown }
  | { type: 'reveal_hint'; puzzleId: string }
  | { type: 'ping_hotspot'; hotspotId: string }
  | { type: 'send_callout'; text: string }
  | { type: 'play_again'; seed?: number }
  | { type: 'back_to_selector' };
  