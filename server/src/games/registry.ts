import type { ServerGameModule } from '../types.js';
import { ticTacToeServerGame } from './tic-tac-toe/rules.js';
import { connectFourServerGame } from './connect-four/rules.js';
import { dotsAndBoxesServerGame } from './dots-and-boxes/rules.js';
import { othelloServerGame } from './othello/rules.js';
import { battleshipServerGame } from './battleship/rules.js';
import { ludoServerGame } from './ludo/rules.js';
import { escapeRoomServerGame } from './escape-room/rules.js';
import { nutsAndBoltsServerGame } from './nuts-and-bolts/rules.js';
import { mazeServerGame } from './maze/rules.js';
import { colorSortServerGame } from './color-sort/rules.js';
import { game2048ServerGame } from './2048/rules.js';
import { wordCrossServerGame } from './word-cross/rules.js';
import { googleFeudServerGame } from './google-feud/rules.js';
import { hexDuelsServerGame } from './hex-duels/rules.js';

const games: Record<string, ServerGameModule<any, any>> = {
  [ticTacToeServerGame.id]: ticTacToeServerGame,
  [connectFourServerGame.id]: connectFourServerGame,
  [dotsAndBoxesServerGame.id]: dotsAndBoxesServerGame,
  [othelloServerGame.id]: othelloServerGame,
  [battleshipServerGame.id]: battleshipServerGame,
  [ludoServerGame.id]: ludoServerGame,
  [escapeRoomServerGame.id]: escapeRoomServerGame,
  [nutsAndBoltsServerGame.id]: nutsAndBoltsServerGame,
  [mazeServerGame.id]: mazeServerGame,
  [colorSortServerGame.id]: colorSortServerGame,
  [game2048ServerGame.id]: game2048ServerGame,
  [wordCrossServerGame.id]: wordCrossServerGame,
  [googleFeudServerGame.id]: googleFeudServerGame,
  [hexDuelsServerGame.id]: hexDuelsServerGame,
};

export function getServerGame(gameId: string): ServerGameModule<any, any> | undefined {
  return games[gameId];
}

export function listServerGames(): string[] {
  return Object.keys(games);
}
