import type { ServerGameModule } from '../../types.js';
import {
  applyMove,
  createInitialState,
  evaluateOutcome,
  type MemoryMove,
  type MemoryState,
} from '../../../../shared/dist/games/memory/rules.js';

function projectStateForPlayer(state: MemoryState, _playerId: string): MemoryState {
  const deck = state.deck.map((sym, idx) => {
    const isRevealed =
      state.matchedBy[idx] !== null ||
      state.firstPick === idx ||
      (state.mismatchPair !== null &&
        (state.mismatchPair[0] === idx || state.mismatchPair[1] === idx));
    return isRevealed ? sym : -1;
  });
  return {
    ...state,
    deck,
  };
}

export const memoryServerGame: ServerGameModule<MemoryState, MemoryMove> = {
  id: 'memory',
  name: 'Memory',
  minPlayers: 2,
  maxPlayers: 2,
  projectStateForPlayer,
  createInitialState: (players) => createInitialState(players),
  applyMove,
  evaluateOutcome,
};
