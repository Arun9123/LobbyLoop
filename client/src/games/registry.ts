import type { GameModule } from '../types/game';
import { ticTacToeGame } from './tic-tac-toe';
import { connectFourGame } from './connect-four';

export const GAME_MODULES: GameModule<any, any>[] = [
  ticTacToeGame,
  connectFourGame,
];

export function getGameModule(gameId: string): GameModule<any, any> | undefined {
  return GAME_MODULES.find((g) => g.id === gameId);
}
