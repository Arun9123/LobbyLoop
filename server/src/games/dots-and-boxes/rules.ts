import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export const BOX_SIZE = 5; // 5x5 boxes (6x6 dots)

export type BoxColor = 'indigo' | 'rose';

export interface DotsAndBoxesState {
  hEdges: Array<Array<string | null>>; // 4 rows x 3 cols
  vEdges: Array<Array<string | null>>; // 3 rows x 4 cols
  boxes: Array<Array<string | null>>;  // 3 rows x 3 cols
  players: [string, string];
  colors: Record<string, BoxColor>;
  scores: Record<string, number>;
  currentPlayerId: string;
  lastMove: { type: 'h' | 'v'; r: number; c: number; playerId: string } | null;
}

export interface DotsAndBoxesMove {
  type: 'h' | 'v';
  r: number;
  c: number;
}

export function createInitialState(players: PlayerInfo[]): DotsAndBoxesState {
  const [p1, p2] = players;
  return {
    hEdges: Array.from({ length: BOX_SIZE + 1 }, () => Array<string | null>(BOX_SIZE).fill(null)),
    vEdges: Array.from({ length: BOX_SIZE }, () => Array<string | null>(BOX_SIZE + 1).fill(null)),
    boxes: Array.from({ length: BOX_SIZE }, () => Array<string | null>(BOX_SIZE).fill(null)),
    players: [p1.id, p2.id],
    colors: {
      [p1.id]: 'indigo',
      [p2.id]: 'rose',
    },
    scores: {
      [p1.id]: 0,
      [p2.id]: 0,
    },
    currentPlayerId: p1.id,
    lastMove: null,
  };
}

export function evaluateOutcome(state: DotsAndBoxesState): GameOutcome {
  const [p1, p2] = state.players;
  const s1 = state.scores[p1] ?? 0;
  const s2 = state.scores[p2] ?? 0;

  if (s1 + s2 < BOX_SIZE * BOX_SIZE) {
    return { status: 'ongoing' };
  }

  if (s1 > s2) {
    return { status: 'won', winnerId: p1 };
  }
  if (s2 > s1) {
    return { status: 'won', winnerId: p2 };
  }
  return { status: 'draw' };
}

export function applyMove(
  state: DotsAndBoxesState,
  playerId: string,
  move: DotsAndBoxesMove
): MoveResult<DotsAndBoxesState> {
  if (evaluateOutcome(state).status !== 'ongoing') {
    return { ok: false, error: 'Game has already finished.' };
  }

  if (state.currentPlayerId !== playerId) {
    return { ok: false, error: 'Not your turn.' };
  }

  const { type, r, c } = move ?? {};
  if (type !== 'h' && type !== 'v') {
    return { ok: false, error: 'Invalid edge type.' };
  }

  if (type === 'h') {
    if (!Number.isInteger(r) || r < 0 || r > BOX_SIZE || !Number.isInteger(c) || c < 0 || c >= BOX_SIZE) {
      return { ok: false, error: 'Invalid horizontal edge.' };
    }
    if (state.hEdges[r][c] !== null) {
      return { ok: false, error: 'Edge already claimed.' };
    }
  } else {
    if (!Number.isInteger(r) || r < 0 || r >= BOX_SIZE || !Number.isInteger(c) || c < 0 || c > BOX_SIZE) {
      return { ok: false, error: 'Invalid vertical edge.' };
    }
    if (state.vEdges[r][c] !== null) {
      return { ok: false, error: 'Edge already claimed.' };
    }
  }

  const nextH = state.hEdges.map((row, ri) =>
    type === 'h' && ri === r ? row.map((cell, ci) => (ci === c ? playerId : cell)) : [...row]
  );
  const nextV = state.vEdges.map((row, ri) =>
    type === 'v' && ri === r ? row.map((cell, ci) => (ci === c ? playerId : cell)) : [...row]
  );
  const nextBoxes = state.boxes.map((row) => [...row]);

  let boxesClaimed = 0;
  for (let br = 0; br < BOX_SIZE; br++) {
    for (let bc = 0; bc < BOX_SIZE; bc++) {
      if (nextBoxes[br][bc] !== null) continue;
      const top = nextH[br][bc] !== null;
      const bottom = nextH[br + 1][bc] !== null;
      const left = nextV[br][bc] !== null;
      const right = nextV[br][bc + 1] !== null;
      if (top && bottom && left && right) {
        nextBoxes[br][bc] = playerId;
        boxesClaimed++;
      }
    }
  }

  const nextScores = {
    ...state.scores,
    [playerId]: (state.scores[playerId] ?? 0) + boxesClaimed,
  };

  // Extra turn if the player completed at least one box
  const nextPlayerId =
    boxesClaimed > 0
      ? playerId
      : state.players[0] === playerId
      ? state.players[1]
      : state.players[0];

  return {
    ok: true,
    state: {
      ...state,
      hEdges: nextH,
      vEdges: nextV,
      boxes: nextBoxes,
      scores: nextScores,
      currentPlayerId: nextPlayerId,
      lastMove: { type, r, c, playerId },
    },
  };
}

export const dotsAndBoxesServerGame: ServerGameModule<DotsAndBoxesState, DotsAndBoxesMove> = {
  id: 'dots-and-boxes',
  name: 'Dots & Boxes',
  minPlayers: 2,
  maxPlayers: 2,
  createInitialState,
  applyMove,
  evaluateOutcome,
};
