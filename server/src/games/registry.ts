import type { ServerGameModule } from '../types.js';
import { ticTacToeServerGame } from './tic-tac-toe/rules.js';
import { connectFourServerGame } from './connect-four/rules.js';

const games: Record<string, ServerGameModule<any, any>> = {
  [ticTacToeServerGame.id]: ticTacToeServerGame,
  [connectFourServerGame.id]: connectFourServerGame,
};

export function getServerGame(gameId: string): ServerGameModule<any, any> | undefined {
  return games[gameId];
}

export function listServerGames(): string[] {
  return Object.keys(games);
}
