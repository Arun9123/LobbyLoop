import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export type RoomId = 'midnight-study' | 'submarine-breach' | 'bank-vault-404' | 'space-station-airlock';

export interface EscapeRoomState {
  phase: 'selecting' | 'playing' | 'escaped';
  roomId: RoomId | null;
  seed: number;
  startedAt: number | null;
  escapedAt: number | null;
  inventory: string[];
  unlockedHotspots: string[];
  solvedPuzzles: string[];
  revealedHints: Record<string, number>;
  hintsUsed: number;
  inspecting: Record<string, string>;
  puzzleData: Record<string, any>;
  lastActionMessage: string | null;
  hostId: string;
}

export type EscapeRoomMove =
  | { type: 'select_room'; roomId: RoomId; seed?: number }
  | { type: 'inspect_hotspot'; hotspotId: string | null }
  | { type: 'collect_item'; itemId: string; hotspotId: string }
  | { type: 'use_item'; itemId: string; targetHotspotId: string }
  | { type: 'submit_puzzle'; puzzleId: string; answer: unknown }
  | { type: 'reveal_hint'; puzzleId: string }
  | { type: 'play_again'; seed?: number }
  | { type: 'back_to_selector' };

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ROMAN_MAP: Record<number, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
  9: 'IX',
};

function randomSeed(): number {
  return Math.floor(Math.random() * 1_000_000_000) + 1;
}

function generatePuzzleData(roomId: RoomId, seed: number): Record<string, any> {
  const rand = mulberry32(seed);
  if (roomId === 'midnight-study') {
    const clockHour = Math.floor(rand() * 9) + 1;
    const crimsonBooks = Math.floor(rand() * 7) + 2;
    const romanValue = Math.floor(rand() * 9) + 1;
    const checkDigit = (clockHour + crimsonBooks + romanValue) % 10;
    return {
      clockHour,
      crimsonBooks,
      totalBooks: 12,
      romanValue,
      romanNumeral: ROMAN_MAP[romanValue],
      checkDigit,
      safeCode: `${clockHour}${crimsonBooks}${romanValue}${checkDigit}`,
    };
  }

  if (roomId === 'bank-vault-404') {
    const camSector = Math.floor(rand() * 8) + 1;
    const boxDigit = Math.floor(rand() * 8) + 1;
    const targetMirrors = [
      Math.floor(rand() * 3) + 1,
      Math.floor(rand() * 3) + 1,
      Math.floor(rand() * 3) + 1,
    ];
    const laserSumMod10 = (targetMirrors[0] + targetMirrors[1] + targetMirrors[2]) % 10;
    const checkDigit = (camSector + boxDigit + laserSumMod10) % 10;
    const vaultCode = `${camSector}${boxDigit}${laserSumMod10}${checkDigit}`;
    const blueprintSpots = ['blueprint', 'security-desk', 'guard-locker', 'filing-cabinet'];
    const blueprintLocation = blueprintSpots[Math.floor(rand() * blueprintSpots.length)];

    return {
      camSector,
      boxDigit,
      targetMirrors,
      laserSumMod10,
      checkDigit,
      vaultCode,
      blueprintLocation,
    };
  }

  if (roomId === 'space-station-airlock') {
    const starSector = Math.floor(rand() * 8) + 1;
    const o2Target = [
      Math.floor(rand() * 3) + 1,
      Math.floor(rand() * 3) + 1,
      Math.floor(rand() * 3) + 1,
    ];
    const o2SumMod10 = (o2Target[0] + o2Target[1] + o2Target[2]) % 10;
    const colors = ['red', 'amber', 'cyan'];
    const fuseOrder = [...colors].sort(() => rand() - 0.5);
    const fuseDigit = fuseOrder[0] === 'red' ? 3 : fuseOrder[0] === 'amber' ? 6 : 9;
    const checkDigit = (starSector + o2SumMod10 + fuseDigit) % 10;
    const airlockCode = `${starSector}${o2SumMod10}${fuseDigit}${checkDigit}`;
    const keycardSpots = ['cryo-pod', 'solar-monitor', 'tool-locker'];
    const keycardLocation = keycardSpots[Math.floor(rand() * keycardSpots.length)];

    return {
      starSector,
      o2Target,
      o2SumMod10,
      fuseOrder,
      fuseDigit,
      checkDigit,
      airlockCode,
      keycardLocation,
    };
  }

  const sonarX = Math.floor(rand() * 8) + 1;
  const sonarY = Math.floor(rand() * 8) + 1;
  const valveTarget = {
    red: rand() > 0.5,
    amber: rand() > 0.5,
    cyan: rand() > 0.5,
  };
  if (!valveTarget.red && !valveTarget.amber && !valveTarget.cyan) {
    valveTarget.cyan = true;
  }
  const morseDigits = [
    Math.floor(rand() * 5) + 1,
    Math.floor(rand() * 5) + 1,
    Math.floor(rand() * 5) + 1,
  ];
  const morseSumMod10 = (morseDigits[0] + morseDigits[1] + morseDigits[2]) % 10;
  const colors = ['red', 'amber', 'cyan'];
  const fuseOrder = [...colors].sort(() => rand() - 0.5);
  const fuseCheck = (sonarX + sonarY + morseSumMod10) % 10;
  const hatchCode = `${sonarX}${sonarY}${morseSumMod10}${fuseCheck}`;

  return {
    sonarX,
    sonarY,
    valveTarget,
    morseDigits,
    morseSumMod10,
    fuseOrder,
    fuseCheck,
    hatchCode,
  };
}

const VALID_ITEMS: Record<RoomId, Record<string, string>> = {
  'midnight-study': {
    'uv-flashlight': 'UV Flashlight',
    'cipher-note': 'Cipher Note',
  },
  'submarine-breach': {
    'valve-clearance': 'Pressure Stabilized',
    'fuse-routing': 'Hatch Power Online',
  },
  'bank-vault-404': {
    'vault-blueprint': 'Vault Blueprint',
  },
  'space-station-airlock': {
    'crew-keycard': 'Crew Keycard',
  },
};

const FINAL_PUZZLE: Record<RoomId, string> = {
  'midnight-study': 'safe_code',
  'submarine-breach': 'hatch_code',
  'bank-vault-404': 'vault_code',
  'space-station-airlock': 'airlock_code',
};

export const escapeRoomServerGame: ServerGameModule<EscapeRoomState, EscapeRoomMove> = {
  id: 'escape-room',
  name: 'Escape Room',
  minPlayers: 1,
  maxPlayers: 4,
  createInitialState: (players: PlayerInfo[]): EscapeRoomState => ({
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
  }),
  applyMove: (state, playerId, move): MoveResult<EscapeRoomState> => {
    if (move.type === 'select_room') {
      if (
        move.roomId !== 'midnight-study' &&
        move.roomId !== 'submarine-breach' &&
        move.roomId !== 'bank-vault-404' &&
        move.roomId !== 'space-station-airlock'
      ) {
        return { ok: false, error: 'Unknown escape room.' };
      }
      const seed = move.seed ?? randomSeed();
      return {
        ok: true,
        state: {
          ...state,
          phase: 'playing',
          roomId: move.roomId,
          seed,
          startedAt: Date.now(),
          escapedAt: null,
          inventory: [],
          unlockedHotspots: [],
          solvedPuzzles: [],
          revealedHints: {},
          hintsUsed: 0,
          inspecting: {},
          puzzleData: generatePuzzleData(move.roomId, seed),
          lastActionMessage: `Entered ${move.roomId === 'midnight-study' ? 'The Midnight Study' : 'Submarine Breach'}.`,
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
      if (!state.roomId) return { ok: false, error: 'No room selected.' };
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
          puzzleData: generatePuzzleData(state.roomId, seed),
          lastActionMessage: 'Restarted room with a fresh layout.',
        },
      };
    }

    if (state.phase !== 'playing' || !state.roomId) {
      return { ok: false, error: 'Game is not currently active.' };
    }

    if (move.type === 'inspect_hotspot') {
      const nextInspecting = { ...state.inspecting };
      if (move.hotspotId === null) {
        delete nextInspecting[playerId];
      } else {
        nextInspecting[playerId] = move.hotspotId;
      }
      return { ok: true, state: { ...state, inspecting: nextInspecting } };
    }

    if (move.type === 'collect_item') {
      const itemMap = VALID_ITEMS[state.roomId];
      if (!itemMap[move.itemId]) {
        return { ok: false, error: 'Unknown item.' };
      }
      const inventory = state.inventory.includes(move.itemId)
        ? state.inventory
        : [...state.inventory, move.itemId];
      const unlockedHotspots = state.unlockedHotspots.includes(move.hotspotId)
        ? state.unlockedHotspots
        : [...state.unlockedHotspots, move.hotspotId];
      return {
        ok: true,
        state: {
          ...state,
          inventory,
          unlockedHotspots,
          lastActionMessage: `Collected ${itemMap[move.itemId]}.`,
        },
      };
    }

    if (move.type === 'use_item') {
      if (!state.inventory.includes(move.itemId)) {
        return { ok: false, error: 'Item not in inventory.' };
      }
      if (state.roomId === 'midnight-study' && move.itemId === 'uv-flashlight' && move.targetHotspotId === 'painting') {
        const unlockedHotspots = state.unlockedHotspots.includes('painting')
          ? state.unlockedHotspots
          : [...state.unlockedHotspots, 'painting'];
        const solvedPuzzles = state.solvedPuzzles.includes('uv_painting')
          ? state.solvedPuzzles
          : [...state.solvedPuzzles, 'uv_painting'];
        return {
          ok: true,
          state: {
            ...state,
            unlockedHotspots,
            solvedPuzzles,
            lastActionMessage: 'Used UV Flashlight on Framed Painting.',
          },
        };
      }
      if (state.roomId === 'space-station-airlock' && move.itemId === 'crew-keycard' && move.targetHotspotId === 'crew-log') {
        const unlockedHotspots = state.unlockedHotspots.includes('crew-log')
          ? state.unlockedHotspots
          : [...state.unlockedHotspots, 'crew-log'];
        const solvedPuzzles = state.solvedPuzzles.includes('crew_log')
          ? state.solvedPuzzles
          : [...state.solvedPuzzles, 'crew_log'];
        return {
          ok: true,
          state: {
            ...state,
            unlockedHotspots,
            solvedPuzzles,
            lastActionMessage: 'Unlocked Crew Log Terminal with Crew Keycard.',
          },
        };
      }
      return { ok: false, error: 'That item does not work here.' };
    }

    if (move.type === 'submit_puzzle') {
      const data = state.puzzleData;
      let ok = false;
      let rewardItem: string | undefined;
      let message = 'Puzzle solved!';

      if (state.roomId === 'midnight-study' && move.puzzleId === 'safe_code') {
        if (String(move.answer ?? '').trim() === data.safeCode) {
          ok = true;
          message = 'Click! The floor safe swings open — you escaped The Midnight Study!';
        }
      } else if (state.roomId === 'bank-vault-404') {
        if (move.puzzleId === 'laser_grid') {
          const mirrors = Array.isArray(move.answer) ? move.answer : [];
          const expected = data.targetMirrors as number[];
          if (mirrors.length === 3 && mirrors.every((m, idx) => Number(m) === expected[idx])) {
            ok = true;
            message = `Lasers disarmed! Mirror sum mod 10 = ${data.laserSumMod10}.`;
          }
        } else if (move.puzzleId === 'vault_code') {
          if (String(move.answer ?? '').trim() === data.vaultCode) {
            ok = true;
            message = 'Clunk! The massive steel vault wheel spins open — you escaped Bank Vault 404!';
          }
        }
      } else if (state.roomId === 'space-station-airlock') {
        if (move.puzzleId === 'o2_gauges' && state.solvedPuzzles.includes('crew_log')) {
          const vals = Array.isArray(move.answer) ? move.answer : [];
          const expected = data.o2Target as number[];
          if (vals.length === 3 && vals.every((v, idx) => Number(v) === expected[idx])) {
            ok = true;
            message = `O2 calibrated! Sum mod 10 = ${data.o2SumMod10}.`;
          }
        } else if (move.puzzleId === 'station_fuses' && state.solvedPuzzles.includes('o2_gauges')) {
          const order = Array.isArray(move.answer) ? move.answer : [];
          const expected = data.fuseOrder as string[];
          if (order.length === 3 && order.every((c, idx) => c === expected[idx])) {
            ok = true;
            message = `Fuses routed! Fuse digit = ${data.fuseDigit}.`;
          }
        } else if (move.puzzleId === 'airlock_code' && state.solvedPuzzles.includes('station_fuses')) {
          if (String(move.answer ?? '').trim() === data.airlockCode) {
            ok = true;
            message = 'Airlock cycle complete! You escaped the Space Station!';
          }
        }
      } else if (state.roomId === 'submarine-breach') {
        if (move.puzzleId === 'valve_puzzle') {
          const val = move.answer as { red?: boolean; amber?: boolean; cyan?: boolean } | null;
          if (
            val &&
            Boolean(val.red) === data.valveTarget.red &&
            Boolean(val.amber) === data.valveTarget.amber &&
            Boolean(val.cyan) === data.valveTarget.cyan
          ) {
            ok = true;
            rewardItem = 'valve-clearance';
            message = 'Hull pressure stabilized! Morse Beacon is now transmitting.';
          }
        } else if (move.puzzleId === 'morse_puzzle') {
          if (String(move.answer ?? '').trim() === data.morseDigits.join('')) {
            ok = true;
            message = `Morse decoded! Sum mod 10 = ${data.morseSumMod10}.`;
          }
        } else if (move.puzzleId === 'fuse_puzzle') {
          const order = Array.isArray(move.answer) ? move.answer : [];
          const expected = data.fuseOrder as string[];
          if (order.length === 3 && order.every((c, idx) => c === expected[idx])) {
            ok = true;
            rewardItem = 'fuse-routing';
            message = 'Fuses routed! Emergency Hatch Keypad is now powered.';
          }
        } else if (move.puzzleId === 'hatch_code') {
          if (String(move.answer ?? '').trim() === data.hatchCode) {
            ok = true;
            message = 'Hatch override accepted! You escaped the Submarine Breach!';
          }
        }
      }

      if (!ok) {
        return { ok: false, error: 'Incorrect puzzle solution.' };
      }

      const solvedPuzzles = state.solvedPuzzles.includes(move.puzzleId)
        ? state.solvedPuzzles
        : [...state.solvedPuzzles, move.puzzleId];
      const inventory =
        rewardItem && !state.inventory.includes(rewardItem)
          ? [...state.inventory, rewardItem]
          : state.inventory;
      const isFinal = move.puzzleId === FINAL_PUZZLE[state.roomId];

      return {
        ok: true,
        state: {
          ...state,
          solvedPuzzles,
          inventory,
          phase: isFinal ? 'escaped' : 'playing',
          escapedAt: isFinal ? Date.now() : state.escapedAt,
          lastActionMessage: message,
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
          revealedHints: { ...state.revealedHints, [move.puzzleId]: currentTier + 1 },
          hintsUsed: state.hintsUsed + 1,
          lastActionMessage: `Revealed Hint Tier ${currentTier + 1}.`,
        },
      };
    }

    return { ok: false, error: 'Unsupported move.' };
  },
  evaluateOutcome: (state): GameOutcome => {
    if (state.phase === 'escaped') {
      return { status: 'won', winnerId: state.hostId || 'team' };
    }
    return { status: 'ongoing' };
  },
};
