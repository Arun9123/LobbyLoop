import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export type LudoColor = 'blue' | 'red';
const COLORS: LudoColor[] = ['blue', 'red'];

// Starting index on the 52-tile outer track (diagonally opposite: top-left & bottom-right)
const START_OFFSET: Record<LudoColor, number> = {
  blue: 0,
  red: 26,
};

// Safe global track indices (start tiles + star tiles)
export const SAFE_GLOBAL_TILES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export interface LudoState {
  players: string[];
  colors: Record<string, LudoColor>;
  // -1 = base, 0..50 = outer track (relative), 51..55 = home stretch, 56 = finished
  tokens: Record<string, [number, number, number, number]>;
  currentPlayerId: string;
  dice: number | null;
  phase: 'roll' | 'move';
  lastAction: string;
}

export type LudoMove =
  | { type: 'roll' }
  | { type: 'move'; tokenIndex: number };

export function toGlobalTrackIndex(color: LudoColor, relPos: number): number | null {
  if (relPos < 0 || relPos > 50) return null;
  return (START_OFFSET[color] + relPos) % 52;
}

export function getMovableTokens(
  tokens: [number, number, number, number],
  dice: number
): number[] {
  const movable: number[] = [];
  for (let i = 0; i < 4; i++) {
    const pos = tokens[i];
    if (pos === -1) {
      if (dice === 6) movable.push(i);
    } else if (pos < 56 && pos + dice <= 56) {
      movable.push(i);
    }
  }
  return movable;
}

export function createInitialState(players: PlayerInfo[]): LudoState {
  const colors: Record<string, LudoColor> = {};
  const tokens: Record<string, [number, number, number, number]> = {};

  players.forEach((p, idx) => {
    colors[p.id] = COLORS[idx % COLORS.length];
    tokens[p.id] = [-1, -1, -1, -1];
  });

  return {
    players: players.map((p) => p.id),
    colors,
    tokens,
    currentPlayerId: players[0].id,
    dice: null,
    phase: 'roll',
    lastAction: 'Roll the dice to start!',
  };
}

export function evaluateOutcome(state: LudoState): GameOutcome {
  for (const pid of state.players) {
    if (state.tokens[pid].every((pos) => pos === 56)) {
      return { status: 'won', winnerId: pid };
    }
  }
  return { status: 'ongoing' };
}

function nextPlayer(state: LudoState, currentId: string): string {
  const idx = state.players.indexOf(currentId);
  return state.players[(idx + 1) % state.players.length];
}

export function applyMove(
  state: LudoState,
  playerId: string,
  move: LudoMove
): MoveResult<LudoState> {
  if (evaluateOutcome(state).status !== 'ongoing') {
    return { ok: false, error: 'Game has already finished.' };
  }
  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  if (move?.type === 'roll') {
    if (state.phase !== 'roll') {
      return { ok: false, error: 'Select a token to move.' };
    }
    const dice = Math.floor(Math.random() * 6) + 1;
    const movable = getMovableTokens(state.tokens[playerId], dice);

    if (movable.length === 0) {
      return {
        ok: true,
        state: {
          ...state,
          dice,
          phase: 'roll',
          currentPlayerId: nextPlayer(state, playerId),
          lastAction: `Rolled ${dice} — no legal moves.`,
        },
      };
    }

    return {
      ok: true,
      state: {
        ...state,
        dice,
        phase: 'move',
        lastAction: `Rolled ${dice}! Choose a token.`,
      },
    };
  }

  if (move?.type === 'move') {
    if (state.phase !== 'move' || state.dice === null) {
      return { ok: false, error: 'Roll the dice first.' };
    }
    const { tokenIndex } = move;
    if (!Number.isInteger(tokenIndex) || tokenIndex < 0 || tokenIndex > 3) {
      return { ok: false, error: 'Invalid token.' };
    }

    const movable = getMovableTokens(state.tokens[playerId], state.dice);
    if (!movable.includes(tokenIndex)) {
      return { ok: false, error: 'That token cannot move.' };
    }

    const nextTokens: Record<string, [number, number, number, number]> = {};
    for (const pid of state.players) {
      nextTokens[pid] = [...state.tokens[pid]] as [number, number, number, number];
    }

    const curPos = nextTokens[playerId][tokenIndex];
    const newPos = curPos === -1 ? 0 : curPos + state.dice;
    nextTokens[playerId][tokenIndex] = newPos;

    // Check capture on outer track
    let captured = false;
    const myColor = state.colors[playerId];
    const globalIdx = toGlobalTrackIndex(myColor, newPos);
    if (globalIdx !== null && !SAFE_GLOBAL_TILES.has(globalIdx)) {
      for (const oppId of state.players) {
        if (oppId === playerId) continue;
        const oppColor = state.colors[oppId];
        for (let i = 0; i < 4; i++) {
          const oppGlobal = toGlobalTrackIndex(oppColor, nextTokens[oppId][i]);
          if (oppGlobal === globalIdx) {
            nextTokens[oppId][i] = -1;
            captured = true;
          }
        }
      }
    }

    const bonusTurn = state.dice === 6 || captured || newPos === 56;
    const nextPid = bonusTurn ? playerId : nextPlayer(state, playerId);

    return {
      ok: true,
      state: {
        ...state,
        tokens: nextTokens,
        dice: null,
        phase: 'roll',
        currentPlayerId: nextPid,
        lastAction: captured
          ? 'Captured an opponent! Bonus roll!'
          : newPos === 56
          ? 'Token reached Home! Bonus roll!'
          : state.dice === 6
          ? 'Rolled a 6! Bonus roll!'
          : 'Moved token.',
      },
    };
  }

  return { ok: false, error: 'Invalid move.' };
}

export const ludoServerGame: ServerGameModule<LudoState, LudoMove> = {
  id: 'ludo',
  name: 'Ludo',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState,
  applyMove,
  evaluateOutcome,
};
