import type { GameOutcome, MoveResult } from '../../types.ts';
import type { Player } from '../../types.ts';
import { getEscapeRoom } from './rooms/index.ts';
import type {
  EscapeRoomMove,
  EscapeRoomState,
  PinnedClue,
  PlayerRunState,
  WallDirection,
} from './types.ts';
import { randomSeed } from './utils/prng.ts';

function addUnique(list: string[], ...values: Array<string | undefined>): string[] {
  const next = [...list];
  for (const val of values) {
    if (val && !next.includes(val)) {
      next.push(val);
    }
  }
  return next;
}

function createEmptyRun(): PlayerRunState {
  return {
    inventory: [],
    unlockedHotspots: [],
    solvedPuzzles: [],
    revealedHints: {},
    hintsUsed: 0,
    escapedAt: null,
  };
}

function initPlayerRuns(playerIds: string[]): Record<string, PlayerRunState> {
  const runs: Record<string, PlayerRunState> = {};
  for (const id of playerIds) {
    runs[id] = createEmptyRun();
  }
  return runs;
}

export function projectStateForPlayer(
  state: EscapeRoomState,
  playerId: string
): EscapeRoomState {
  if (state.mode !== 'race') {
    return state;
  }
  const run = state.playerRuns[playerId] ?? createEmptyRun();
  return {
    ...state,
    inventory: run.inventory,
    unlockedHotspots: run.unlockedHotspots,
    solvedPuzzles: run.solvedPuzzles,
    revealedHints: run.revealedHints,
    hintsUsed: run.hintsUsed,
    escapedAt: run.escapedAt,
  };
}

function pinClueIfNew(
  pinned: PinnedClue[],
  clue: Omit<PinnedClue, 'at'>
): PinnedClue[] {
  if (pinned.some((c) => c.id === clue.id)) {
    return pinned;
  }
  return [...pinned, { ...clue, at: Date.now() }];
}

function autoPinClues(
  state: EscapeRoomState,
  playerId: string,
  opts: { hotspotId?: string | null; puzzleId?: string }
): PinnedClue[] {
  if (state.mode !== 'coop' || !state.roomId) return state.pinnedClues;
  let next = state.pinnedClues;
  const pd = state.puzzleData;
  const { hotspotId, puzzleId } = opts;

  const add = (id: string, label: string, value: string, wall: WallDirection) => {
    next = pinClueIfNew(next, { id, label, value, wall, byPlayerId: playerId });
  };

  if (state.roomId === 'midnight-study') {
    if (hotspotId === 'grandfather-clock' && pd.clockHour !== undefined) {
      add('clock-hour', 'Clock Hour', `${pd.clockHour}:00`, 'W');
    }
    if (hotspotId === 'painting-uv' && pd.uvRoman) {
      add('uv-roman', 'UV Roman', String(pd.uvRoman), 'N');
    }
    if (puzzleId === 'bookshelf-pull' && Array.isArray(pd.bookOrder)) {
      add('book-order', 'Book Order', pd.bookOrder.join(' → '), 'E');
    }
  } else if (state.roomId === 'submarine-breach') {
    if (hotspotId === 'sonar-console' && pd.sonarX !== undefined && pd.sonarY !== undefined) {
      add('sonar-xy', 'Sonar X/Y', `X:${pd.sonarX} Y:${pd.sonarY}`, 'N');
    }
    if (puzzleId === 'morse-radio' && pd.morseWord) {
      add('morse-word', 'Morse Signal', String(pd.morseWord), 'E');
    }
  } else if (state.roomId === 'bank-vault-404') {
    if (hotspotId === 'cctv-monitor' && pd.cctvSector) {
      add('cctv-sector', 'CCTV Sector', String(pd.cctvSector), 'N');
    }
    if (hotspotId === 'teller-ledger' && pd.boxNumber !== undefined) {
      add('box-number', 'Deposit Box #', `#${pd.boxNumber}`, 'W');
    }
  } else if (state.roomId === 'space-station-airlock') {
    if (hotspotId === 'crew-tablet' && Array.isArray(pd.o2Targets)) {
      add('o2-targets', 'O2 Targets', pd.o2Targets.join(' / '), 'W');
    }
    if (hotspotId === 'star-chart' && pd.constellation) {
      add('constellation', 'Constellation', String(pd.constellation), 'S');
    }
  }

  return next;
}

export function createInitialEscapeRoomState(players: Player[]): EscapeRoomState {
  const playerIds = players.map((p) => p.id);
  return {
    phase: 'selecting',
    mode: 'coop',
    roomId: null,
    seed: randomSeed(),
    startedAt: null,
    escapedAt: null,
    inventory: [],
    unlockedHotspots: [],
    solvedPuzzles: [],
    revealedHints: {},
    hintsUsed: 0,
    inspecting: {},
    puzzleData: {},
    lastActionMessage: null,
    hostId: players[0]?.id ?? '',
    playerIds,
    playerRuns: initPlayerRuns(playerIds),
    winnerId: null,
    activePing: null,
    pinnedClues: [],
    callouts: [],
  };
}

export function applyEscapeRoomMove(
  state: EscapeRoomState,
  playerId: string,
  move: EscapeRoomMove
): MoveResult<EscapeRoomState> {
  if (move.type === 'select_room') {
    if (state.hostId && playerId !== state.hostId) {
      return { ok: false, error: 'Only the host can select the room and mode.' };
    }
    const room = getEscapeRoom(move.roomId);
    if (!room) {
      return { ok: false, error: 'Unknown escape room.' };
    }
    const seed = randomSeed();
    const effectiveMode: 'coop' | 'race' =
      state.playerIds.length <= 1 ? 'coop' : (move.mode ?? 'coop');
    return {
      ok: true,
      state: {
        ...state,
        phase: 'playing',
        mode: effectiveMode,
        roomId: room.id,
        seed,
        startedAt: Date.now(),
        escapedAt: null,
        inventory: [],
        unlockedHotspots: [],
        solvedPuzzles: [],
        revealedHints: {},
        hintsUsed: 0,
        inspecting: {},
        puzzleData: room.generatePuzzleData(seed),
        lastActionMessage: `Entered ${room.title}.`,
        playerRuns: initPlayerRuns(state.playerIds),
        winnerId: null,
        activePing: null,
        pinnedClues: [],
        callouts: [],
      },
    };
  }

  if (move.type === 'back_to_selector') {
    if (state.hostId && playerId !== state.hostId) {
      return { ok: false, error: 'Only the host can return to room selection.' };
    }
    return {
      ok: true,
      state: {
        ...state,
        phase: 'selecting',
        roomId: null,
        startedAt: null,
        escapedAt: null,
        inventory: [],
        unlockedHotspots: [],
        solvedPuzzles: [],
        revealedHints: {},
        hintsUsed: 0,
        inspecting: {},
        puzzleData: {},
        lastActionMessage: null,
        playerRuns: initPlayerRuns(state.playerIds),
        winnerId: null,
        activePing: null,
        pinnedClues: [],
        callouts: [],
      },
    };
  }

  if (move.type === 'play_again') {
    if (state.hostId && playerId !== state.hostId) {
      return { ok: false, error: 'Only the host can restart the escape room.' };
    }
    const room = getEscapeRoom(state.roomId);
    if (!room) {
      return { ok: false, error: 'No room selected.' };
    }
    const seed = randomSeed();
    return {
      ok: true,
      state: {
        ...state,
        phase: 'playing',
        seed,
        startedAt: Date.now(),
        escapedAt: null,
        inventory: [],
        unlockedHotspots: [],
        solvedPuzzles: [],
        revealedHints: {},
        hintsUsed: 0,
        inspecting: {},
        puzzleData: room.generatePuzzleData(seed),
        lastActionMessage: `Restarted ${room.title} with a fresh layout.`,
        playerRuns: initPlayerRuns(state.playerIds),
        winnerId: null,
        activePing: null,
        pinnedClues: [],
        callouts: [],
      },
    };
  }

  if (state.phase !== 'playing' || !state.roomId) {
    return { ok: false, error: 'Game is not currently active.' };
  }

  const room = getEscapeRoom(state.roomId);
  if (!room) {
    return { ok: false, error: 'Room configuration missing.' };
  }

  if (move.type === 'inspect_hotspot') {
    const nextInspecting = { ...state.inspecting };
    if (move.hotspotId === null) {
      delete nextInspecting[playerId];
    } else {
      nextInspecting[playerId] = move.hotspotId;
    }
    const pinnedClues =
      move.hotspotId !== null
        ? autoPinClues(state, playerId, { hotspotId: move.hotspotId })
        : state.pinnedClues;
    return {
      ok: true,
      state: {
        ...state,
        inspecting: nextInspecting,
        pinnedClues,
      },
    };
  }

  if (move.type === 'ping_hotspot') {
    if (state.mode !== 'coop') {
      return { ok: false, error: 'Pings are only available in Co-op mode.' };
    }
    const hotspot = room.hotspots.find((h) => h.id === move.hotspotId);
    if (!hotspot) {
      return { ok: false, error: 'Unknown hotspot.' };
    }
    return {
      ok: true,
      state: {
        ...state,
        activePing: {
          playerId,
          hotspotId: hotspot.id,
          wall: hotspot.wall,
          label: hotspot.label,
          at: Date.now(),
        },
        lastActionMessage: `Pinged ${hotspot.label} (${hotspot.wall} wall).`,
      },
    };
  }

  if (move.type === 'send_callout') {
    if (state.mode !== 'coop') {
      return { ok: false, error: 'Team callouts are only available in Co-op mode.' };
    }
    const trimmed = move.text.trim().slice(0, 120);
    if (!trimmed) {
      return { ok: false, error: 'Callout cannot be empty.' };
    }
    const nextCallouts = [
      ...state.callouts,
      {
        id: `${Date.now()}-${playerId}-${state.callouts.length}`,
        playerId,
        text: trimmed,
        at: Date.now(),
      },
    ].slice(-25);
    return {
      ok: true,
      state: {
        ...state,
        callouts: nextCallouts,
      },
    };
  }

  const pState = projectStateForPlayer(state, playerId);
  const applyRunUpdate = (
    patch: Partial<PlayerRunState>,
    extra?: Partial<EscapeRoomState>
  ): EscapeRoomState => {
    if (state.mode === 'race') {
      const prevRun = state.playerRuns[playerId] ?? createEmptyRun();
      return {
        ...state,
        ...extra,
        playerRuns: {
          ...state.playerRuns,
          [playerId]: { ...prevRun, ...patch },
        },
      };
    }
    return {
      ...state,
      ...patch,
      ...extra,
    };
  };

  if (move.type === 'collect_item') {
    if (!room.items[move.itemId]) {
      return { ok: false, error: 'Unknown item.' };
    }
    if (room.validateCollect) {
      const check = room.validateCollect(move.itemId, move.hotspotId, pState);
      if (!check.ok) {
        return { ok: false, error: check.error ?? 'Nothing to collect here.' };
      }
      return {
        ok: true,
        state: applyRunUpdate(
          {
            inventory: addUnique(pState.inventory, move.itemId),
            unlockedHotspots: addUnique(pState.unlockedHotspots, move.hotspotId),
          },
          {
            lastActionMessage:
              check.message ?? `Collected ${room.items[move.itemId].name}.`,
          }
        ),
      };
    }

    return {
      ok: true,
      state: applyRunUpdate(
        {
          inventory: addUnique(pState.inventory, move.itemId),
          unlockedHotspots: addUnique(pState.unlockedHotspots, move.hotspotId),
        },
        {
          lastActionMessage: `Collected ${room.items[move.itemId].name}.`,
        }
      ),
    };
  }

  if (move.type === 'use_item') {
    if (!pState.inventory.includes(move.itemId)) {
      return { ok: false, error: 'Item not in inventory.' };
    }
    const hotspot = room.hotspots.find((h) => h.id === move.targetHotspotId);
    if (!hotspot) {
      return { ok: false, error: 'Unknown target.' };
    }

    if (room.validateUseItem) {
      const res = room.validateUseItem(move.itemId, move.targetHotspotId, pState);
      if (!res.ok) {
        return { ok: false, error: res.error ?? 'That item does not work here.' };
      }
      const solvedId = res.solvePuzzleId ?? hotspot.puzzleId;
      return {
        ok: true,
        state: applyRunUpdate(
          {
            inventory: addUnique(pState.inventory, res.rewardItem),
            unlockedHotspots: addUnique(
              pState.unlockedHotspots,
              hotspot.id,
              res.unlockHotspot
            ),
            solvedPuzzles: addUnique(pState.solvedPuzzles, solvedId),
          },
          {
            pinnedClues: autoPinClues(state, playerId, {
              hotspotId: hotspot.id,
              puzzleId: solvedId,
            }),
            lastActionMessage:
              res.message ??
              `Used ${room.items[move.itemId]?.name ?? move.itemId} on ${hotspot.label}.`,
          }
        ),
      };
    }

    if (hotspot.requiredItem !== move.itemId) {
      return { ok: false, error: 'That item does not work here.' };
    }

    if (
      hotspot.requiresSolved?.some((req) => !pState.solvedPuzzles.includes(req))
    ) {
      return {
        ok: false,
        error: hotspot.lockedMessage ?? 'You need to solve something else first.',
      };
    }

    return {
      ok: true,
      state: applyRunUpdate(
        {
          unlockedHotspots: addUnique(pState.unlockedHotspots, hotspot.id),
          solvedPuzzles: addUnique(pState.solvedPuzzles, hotspot.puzzleId),
        },
        {
          pinnedClues: autoPinClues(state, playerId, {
            hotspotId: hotspot.id,
            puzzleId: hotspot.puzzleId,
          }),
          lastActionMessage: `Used ${room.items[move.itemId]?.name ?? move.itemId} on ${hotspot.label}.`,
        }
      ),
    };
  }

  if (move.type === 'submit_puzzle') {
    const res = room.validatePuzzle(move.puzzleId, move.answer, pState);
    if (!res.ok) {
      return { ok: false, error: res.error ?? 'Incorrect answer.' };
    }

    const solvedPuzzles = addUnique(pState.solvedPuzzles, move.puzzleId);
    const inventory = addUnique(pState.inventory, res.rewardItem);
    const unlockedHotspots = addUnique(
      pState.unlockedHotspots,
      res.unlockHotspot,
      ...(res.unlockHotspots ?? [])
    );
    const isFinal = move.puzzleId === room.finalPuzzleId;
    const now = Date.now();

    return {
      ok: true,
      state: applyRunUpdate(
        {
          solvedPuzzles,
          inventory,
          unlockedHotspots,
          escapedAt: isFinal ? now : pState.escapedAt,
        },
        {
          phase: isFinal ? 'escaped' : 'playing',
          escapedAt: isFinal ? now : state.escapedAt,
          winnerId: isFinal && state.mode === 'race' ? (state.winnerId ?? playerId) : state.winnerId,
          pinnedClues: autoPinClues(state, playerId, { puzzleId: move.puzzleId }),
          lastActionMessage: res.message ?? 'Puzzle solved!',
        }
      ),
    };
  }

  if (move.type === 'reveal_hint') {
    const currentTier = pState.revealedHints[move.puzzleId] ?? 0;
    if (currentTier >= 3) {
      return { ok: false, error: 'All 3 hints already revealed for this puzzle.' };
    }
    return {
      ok: true,
      state: applyRunUpdate(
        {
          revealedHints: {
            ...pState.revealedHints,
            [move.puzzleId]: currentTier + 1,
          },
          hintsUsed: pState.hintsUsed + 1,
        },
        {
          lastActionMessage: `Revealed Hint Tier ${currentTier + 1}.`,
        }
      ),
    };
  }

  return { ok: false, error: 'Unsupported move.' };
}

export function evaluateEscapeRoomOutcome(state: EscapeRoomState): GameOutcome {
  if (state.phase === 'escaped') {
    if (state.mode === 'coop') {
      return {
        status: 'won',
        winnerId: state.hostId || state.playerIds[0] || 'team',
        winnerIds: [...state.playerIds],
      };
    }
    return {
      status: 'won',
      winnerId: state.winnerId || state.hostId || 'team',
    };
  }
  return { status: 'ongoing' };
}
