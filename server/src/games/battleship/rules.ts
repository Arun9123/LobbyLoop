import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  isShipSunk,
  type BattleshipMove,
  type BattleshipState,
  type ShipPlacement,
  type ShotResult,
} from '../../../../shared/dist/games/battleship/rules.js';

function projectStateForPlayer(state: BattleshipState, playerId: string) {
  const projectedBoards: Record<string, { ships: ShipPlacement[]; shots: Array<Array<ShotResult>> }> = {};
  const shipsRemaining: Record<string, number> = {};
  for (const pid of state.players) {
    const board = state.boards[pid];
    if (!board) continue;
    shipsRemaining[pid] = board.ships.filter((s) => !isShipSunk(s, board.shots)).length;
    if (pid === playerId) {
      projectedBoards[pid] = board;
    } else {
      // Only expose sunk enemy ships — never leak un-sunk enemy ship coordinates
      projectedBoards[pid] = {
        shots: board.shots,
        ships: board.ships.filter((s) => isShipSunk(s, board.shots)),
      };
    }
  }
  return {
    ...state,
    boards: projectedBoards,
    shipsRemaining,
  };
}

export const battleshipServerGame: ServerGameModule<BattleshipState, BattleshipMove> = {
  id: 'battleship',
  name: 'Battleship',
  minPlayers: 2,
  maxPlayers: 2,
  projectStateForPlayer,
  createInitialState,
  applyMove,
  evaluateOutcome,
};
