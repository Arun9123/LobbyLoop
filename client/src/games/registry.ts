import type { GameModule } from '../types/game';
import { ticTacToeGame } from './tic-tac-toe';
import { connectFourGame } from './connect-four';
import { dotsAndBoxesGame } from './dots-and-boxes';
import { escapeRoomGame } from './escape-room';
import { othelloGame } from './othello';
import { battleshipGame } from './battleship';
import { ludoGame } from './ludo';
import { nutsAndBoltsGame } from './nuts-and-bolts';
import { mazeGame } from './maze';
import { colorSortGame } from './color-sort';
import { game2048 } from './2048';
import { wordCrossGame } from './word-cross';
import { googleFeudGame } from './google-feud';
import { hexDuelsGame } from './hex-duels';

export const GAME_MODULES: GameModule<any, any>[] = [
  ticTacToeGame,
  connectFourGame,
  dotsAndBoxesGame,
  escapeRoomGame,
  othelloGame,
  battleshipGame,
  ludoGame,
  nutsAndBoltsGame,
  mazeGame,
  colorSortGame,
  game2048,
  wordCrossGame,
  googleFeudGame,
  hexDuelsGame,
];

export function getGameModule(gameId: string): GameModule<any, any> | undefined {
  return GAME_MODULES.find((g) => g.id === gameId);
}
