import type { ComponentType, ReactNode } from 'react';
import type { Player } from './player';
import type { Difficulty } from './room';

export type GameOutcome =
  | { status: 'ongoing' }
  | {
      status: 'won';
      winnerId: string;
      winnerIds?: string[];
      winningLine?: number[];
      winningCells?: Array<[number, number]>;
    }
  | { status: 'draw' };

export type MoveResult<TState> =
  | { ok: true; state: TState }
  | { ok: false; error: string };

export interface GameBoardProps<TState, TMove> {
  state: TState;
  currentPlayerId: string;
  viewerPlayerId?: string;
  players: Player[];
  outcome: GameOutcome;
  onMove: (move: TMove) => void;
  disabled?: boolean;
  /** Optional signal when the board is still playing a shot/movement animation after state updates. */
  onVisualBusyChange?: (busy: boolean) => void;
  /** Fired once when the latest animated move/shot finishes its final visual frame. */
  onVisualSettled?: () => void;
}

export interface TutorialSlide {
  title: string;
  description: string;
  Illustration?: ComponentType<{ className?: string }>;
}

export interface GameUIConfig {
  singlePlayerSubtitle?: string;
  showBotDifficulty?: boolean;
  hideScoreboardCards?: boolean;
  simultaneousInRoom?: boolean;
}

export interface PlayerCardDisplay {
  metric?: string;
  subtitle?: string;
  dotClass?: string;
  progressPct?: number;
  progressBarClass?: string;
  extraNode?: ReactNode;
}

export interface GameModule<TState = any, TMove = any> {
  id: string;
  name: string;
  tagline: string;
  minPlayers: number;
  maxPlayers: number;
  supportsSinglePlayer: boolean;
  supportsPassAndPlay: boolean;
  supportsRoom: boolean;
  uiConfig?: GameUIConfig;
  tutorial?: TutorialSlide[];
  createInitialState: (players: Player[], difficulty?: Difficulty) => TState;
  applyMove: (state: TState, playerId: string, move: TMove) => MoveResult<TState>;
  evaluateOutcome: (state: TState) => GameOutcome;
  getBotMove?: (state: TState, botPlayerId: string, difficulty: Difficulty) => TMove;
  getPlayerCardDisplay?: (
    state: TState,
    playerId: string,
    context: {
      isTurn: boolean;
      isViewer: boolean;
      isWinner: boolean;
      defaultTurnText: string;
    }
  ) => PlayerCardDisplay | undefined;
  Board: ComponentType<GameBoardProps<TState, TMove>>;
  CardArt: ComponentType<{ className?: string }>;
}
