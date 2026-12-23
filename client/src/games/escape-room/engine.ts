import type { GameOutcome, MoveResult } from '../../types/game';
import type { Player } from '../../types/player';
import { getEscapeRoom } from './rooms/index.ts';
import type { EscapeRoomMove, EscapeRoomState } from './types.ts';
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

export function createInitialEscapeRoomState(players: Player[]): EscapeRoomState {
  return {
    phase: 'selecting',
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
  };
}

export function applyEscapeRoomMove(
  state: EscapeRoomState,
  playerId: string,
  move: EscapeRoomMove
): MoveResult<EscapeRoomState> {
  if (move.type === 'select_room') {
    const room = getEscapeRoom(move.roomId);
    if (!room) {
      return { ok: false, error: 'Unknown escape room.' };
    }
    const seed = move.seed ?? randomSeed();
    return {
      ok: true,
      state: {
        ...state,
        phase: 'playing',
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
      },
    };
  }

  if (move.type === 'back_to_selector') {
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
      },
    };
  }

  if (move.type === 'play_again') {
    const room = getEscapeRoom(state.roomId);
    if (!room) {
      return { ok: false, error: 'No room selected.' };
    }
    const seed = move.seed ?? randomSeed();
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
    return {
      ok: true,
      state: {
        ...state,
        inspecting: nextInspecting,
      },
    };
  }

  if (move.type === 'collect_item') {
    if (!room.items[move.itemId]) {
      return { ok: false, error: 'Unknown item.' };
    }
    if (room.validateCollect) {
      const check = room.validateCollect(move.itemId, move.hotspotId, state);
      if (!check.ok) {
        return { ok: false, error: check.error ?? 'Nothing to collect here.' };
      }
      return {
        ok: true,
        state: {
          ...state,
          inventory: addUnique(state.inventory, move.itemId),
          unlockedHotspots: addUnique(state.unlockedHotspots, move.hotspotId),
          lastActionMessage:
            check.message ?? `Collected ${room.items[move.itemId].name}.`,
        },
      };
    }

    return {
      ok: true,
      state: {
        ...state,
        inventory: addUnique(state.inventory, move.itemId),
        unlockedHotspots: addUnique(state.unlockedHotspots, move.hotspotId),
        lastActionMessage: `Collected ${room.items[move.itemId].name}.`,
      },
    };
  }

  if (move.type === 'use_item') {
    if (!state.inventory.includes(move.itemId)) {
      return { ok: false, error: 'Item not in inventory.' };
    }
    const hotspot = room.hotspots.find((h) => h.id === move.targetHotspotId);
    if (!hotspot) {
      return { ok: false, error: 'Unknown target.' };
    }

    if (room.validateUseItem) {
      const res = room.validateUseItem(move.itemId, move.targetHotspotId, state);
      if (!res.ok) {
        return { ok: false, error: res.error ?? 'That item does not work here.' };
      }
      return {
        ok: true,
        state: {
          ...state,
          inventory: addUnique(state.inventory, res.rewardItem),
          unlockedHotspots: addUnique(
            state.unlockedHotspots,
            hotspot.id,
            res.unlockHotspot
          ),
          solvedPuzzles: addUnique(
            state.solvedPuzzles,
            res.solvePuzzleId ?? hotspot.puzzleId
          ),
          lastActionMessage:
            res.message ??
            `Used ${room.items[move.itemId]?.name ?? move.itemId} on ${hotspot.label}.`,
        },
      };
    }

    if (hotspot.requiredItem !== move.itemId) {
      return { ok: false, error: 'That item does not work here.' };
    }

    if (
      hotspot.requiresSolved?.some((req) => !state.solvedPuzzles.includes(req))
    ) {
      return {
        ok: false,
        error: hotspot.lockedMessage ?? 'You need to solve something else first.',
      };
    }

    return {
      ok: true,
      state: {
        ...state,
        unlockedHotspots: addUnique(state.unlockedHotspots, hotspot.id),
        solvedPuzzles: addUnique(state.solvedPuzzles, hotspot.puzzleId),
        lastActionMessage: `Used ${room.items[move.itemId]?.name ?? move.itemId} on ${hotspot.label}.`,
      },
    };
  }

  if (move.type === 'submit_puzzle') {
    const res = room.validatePuzzle(move.puzzleId, move.answer, state);
    if (!res.ok) {
      return { ok: false, error: res.error ?? 'Incorrect answer.' };
    }

    const solvedPuzzles = addUnique(state.solvedPuzzles, move.puzzleId);
    const inventory = addUnique(state.inventory, res.rewardItem);
    const unlockedHotspots = addUnique(
      state.unlockedHotspots,
      res.unlockHotspot,
      ...(res.unlockHotspots ?? [])
    );
    const isFinal = move.puzzleId === room.finalPuzzleId;

    return {
      ok: true,
      state: {
        ...state,
        solvedPuzzles,
        inventory,
        unlockedHotspots,
        phase: isFinal ? 'escaped' : 'playing',
        escapedAt: isFinal ? Date.now() : state.escapedAt,
        lastActionMessage: res.message ?? 'Puzzle solved!',
      },
    };
  }

  if (move.type === 'reveal_hint') {
    const currentTier = state.revealedHints[move.puzzleId] ?? 0;
    if (currentTier >= 3) {
      return { ok: false, error: 'All 3 hints already revealed for this puzzle.' };
    }
    return {
      ok: true,
      state: {
        ...state,
        revealedHints: {
          ...state.revealedHints,
          [move.puzzleId]: currentTier + 1,
        },
        hintsUsed: state.hintsUsed + 1,
        lastActionMessage: `Revealed Hint Tier ${currentTier + 1}.`,
      },
    };
  }

  return { ok: false, error: 'Unsupported move.' };
}

export function evaluateEscapeRoomOutcome(state: EscapeRoomState): GameOutcome {
  if (state.phase === 'escaped') {
    return {
      status: 'won',
      winnerId: state.hostId || 'team',
    };
  }
  return { status: 'ongoing' };
}
