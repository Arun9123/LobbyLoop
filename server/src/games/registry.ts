import type { ServerGameModule } from '../types.js';
import { ticTacToeServerGame } from './tic-tac-toe/rules.js';
import { connectFourServerGame } from './connect-four/rules.js';
import { dotsAndBoxesServerGame } from './dots-and-boxes/rules.js';
import { othelloServerGame } from './othello/rules.js';

const games: Record<string, ServerGameModule<any, any>> = {
  [ticTacToeServerGame.id]: ticTacToeServerGame,
  [connectFourServerGame.id]: connectFourServerGame,
  [dotsAndBoxesServerGame.id]: dotsAndBoxesServerGame,
  [othelloServerGame.id]: othelloServerGame,
};

export function getServerGame(gameId: string): ServerGameModule<any, any> | undefined {
  return games[gameId];
}

export function listServerGames(): string[] {
  return Object.keys(games);
}
