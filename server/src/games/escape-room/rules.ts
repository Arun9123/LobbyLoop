import type { GameOutcome, MoveResult, PlayerInfo, ServerGameModule } from '../../types.js';

export type RoomId =
  | 'midnight-study'
  | 'submarine-breach'
  | 'bank-vault-404'
  | 'space-station-airlock';

export type WallDirection = 'N' | 'E' | 'S' | 'W';

export interface PlayerRunState {
  inventory: string[];
  unlockedHotspots: string[];
  solvedPuzzles: string[];
  revealedHints: Record<string, number>;
  hintsUsed: number;
  escapedAt: number | null;
}

export interface ActivePing {
  playerId: string;
  hotspotId: string;
  wall: WallDirection;
  label: string;
  at: number;
}

export interface PinnedClue {
  id: string;
  label: string;
  value: string;
  wall: WallDirection;
  byPlayerId: string;
  at: number;
}

export interface TeamCallout {
  id: string;
  playerId: string;
  text: string;
  at: number;
}

export interface EscapeRoomState {
  phase: 'selecting' | 'playing' | 'escaped';
  mode: 'coop' | 'race';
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
  playerIds: string[];
  playerRuns: Record<string, PlayerRunState>;
  winnerId: string | null;
  activePing: ActivePing | null;
  pinnedClues: PinnedClue[];
  callouts: TeamCallout[];
}

export type EscapeRoomMove =
  | { type: 'select_room'; roomId: RoomId; mode?: 'coop' | 'race'; seed?: number }
  | { type: 'inspect_hotspot'; hotspotId: string | null }
  | { type: 'collect_item'; itemId: string; hotspotId: string }
  | { type: 'use_item'; itemId: string; targetHotspotId: string }
  | { type: 'submit_puzzle'; puzzleId: string; answer: unknown }
  | { type: 'reveal_hint'; puzzleId: string }
  | { type: 'ping_hotspot'; hotspotId: string }
  | { type: 'send_callout'; text: string }
  | { type: 'play_again'; seed?: number }
  | { type: 'back_to_selector' };

type Rng = () => number;

function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: Rng, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randomSeed(): number {
  return Math.floor(Math.random() * 1_000_000_000) + 1;
}

function addUnique(list: string[], ...values: Array<string | undefined>): string[] {
  const next = [...list];
  for (const val of values) {
    if (val && !next.includes(val)) {
      next.push(val);
    }
  }
  return next;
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

const ROOM_TITLES: Record<RoomId, string> = {
  'midnight-study': 'The Midnight Study',
  'submarine-breach': 'Submarine Breach',
  'bank-vault-404': 'Bank Vault 404',
  'space-station-airlock': 'Space Station Airlock',
};

const VALID_ITEMS: Record<RoomId, Record<string, string>> = {
  'midnight-study': {
    'uv-flashlight': 'UV Flashlight',
    'brass-key': 'Ornate Brass Key',
    'cipher-note': 'Cipher Note',
  },
  'submarine-breach': {
    'fuse-core': 'Spare Fuse Core',
    'valve-clearance': 'Pressure Stabilized',
    'fuse-routing': 'Hatch Power Online',
  },
  'bank-vault-404': {
    'vault-blueprint': 'Vault Blueprint',
    'vault-keycard': 'Vault Override Keycard',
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

function generatePuzzleData(roomId: RoomId, seed: number): Record<string, any> {
  const rng = mulberry32(seed);

  if (roomId === 'midnight-study') {
    const clockHour = randInt(rng, 1, 9);
    const crimsonBooks = randInt(rng, 2, 8);
    const totalBooks = 12;
    const romanValue = randInt(rng, 1, 9);
    const hearthStars = randInt(rng, 1, 3);
    const checkDigit = (clockHour + crimsonBooks + romanValue + hearthStars) % 10;
    const safeCode = `${clockHour}${crimsonBooks}${romanValue}${checkDigit}`;

    const uvLocation = pick(rng, ['uv-table', 'armchair', 'globe', 'lamp'] as const);
    const bookOrder = shuffle(rng, ['crimson', 'emerald', 'gold', 'navy'] as const).slice(0, 3);
    const crimsonIndices = shuffle(
      rng,
      Array.from({ length: totalBooks }, (_, i) => i)
    )
      .slice(0, crimsonBooks)
      .sort((a, b) => a - b);

    return {
      clockHour,
      crimsonBooks,
      totalBooks,
      crimsonIndices,
      romanValue,
      romanNumeral: ROMAN_MAP[romanValue],
      hearthStars,
      checkDigit,
      safeCode,
      uvLocation,
      bookOrder,
    };
  }

  if (roomId === 'bank-vault-404') {
    const camSector = randInt(rng, 1, 8);
    const boxDigit = randInt(rng, 1, 8);
    const targetMirrors = [randInt(rng, 1, 3), randInt(rng, 1, 3), randInt(rng, 1, 3)];
    const laserSumMod10 = (targetMirrors[0] + targetMirrors[1] + targetMirrors[2]) % 10;
    const checkDigit = (camSector + boxDigit + laserSumMod10) % 10;
    const vaultCode = `${camSector}${boxDigit}${laserSumMod10}${checkDigit}`;
    const blueprintLocation = pick(rng, [
      'blueprint',
      'security-desk',
      'guard-locker',
      'filing-cabinet',
    ] as const);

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
    const starSector = randInt(rng, 1, 8);
    const o2Target = [randInt(rng, 1, 3), randInt(rng, 1, 3), randInt(rng, 1, 3)];
    const o2SumMod10 = (o2Target[0] + o2Target[1] + o2Target[2]) % 10;
    const fuseOrder = shuffle(rng, ['red', 'amber', 'cyan'] as const);
    const fuseDigit = fuseOrder[0] === 'red' ? 3 : fuseOrder[0] === 'amber' ? 6 : 9;
    const checkDigit = (starSector + o2SumMod10 + fuseDigit) % 10;
    const airlockCode = `${starSector}${o2SumMod10}${fuseDigit}${checkDigit}`;
    const keycardLocation = pick(rng, ['cryo-pod', 'solar-monitor', 'tool-locker'] as const);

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

  // submarine-breach
  const sonarX = randInt(rng, 1, 8);
  let sonarY = randInt(rng, 1, 8);

  const computeValves = (x: number, y: number) => ({
    red: x % 2 === 0,
    amber: y >= 5,
    cyan: (x + y) % 2 === 1,
  });

  let valveTarget = computeValves(sonarX, sonarY);
  if (!valveTarget.red && !valveTarget.amber && !valveTarget.cyan) {
    sonarY = randInt(rng, 5, 8);
    valveTarget = computeValves(sonarX, sonarY);
  }

  const morseDigits = [randInt(rng, 1, 5), randInt(rng, 1, 5), randInt(rng, 1, 5)];
  const morseSumMod10 = (morseDigits[0] + morseDigits[1] + morseDigits[2]) % 10;
  const fuseOrder = shuffle(rng, ['red', 'amber', 'cyan'] as const);
  const fuseCoreLocation = pick(rng, ['toolbox', 'hull-vent', 'periscope'] as const);
  const fuseCheck = (sonarX + sonarY + morseSumMod10) % 10;
  const hatchCode = `${sonarX}${sonarY}${morseSumMod10}${fuseCheck}`;

  return {
    sonarX,
    sonarY,
    valveTarget,
    morseDigits,
    morseSumMod10,
    fuseOrder,
    fuseCoreLocation,
    fuseCheck,
    hatchCode,
  };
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

function projectStateForPlayer(
  state: EscapeRoomState,
  playerId: string
): EscapeRoomState {
  if (state.mode !== 'race') return state;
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
  if (pinned.some((c) => c.id === clue.id)) return pinned;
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

export const escapeRoomServerGame: ServerGameModule<EscapeRoomState, EscapeRoomMove> = {
  id: 'escape-room',
  name: 'Escape Room',
  minPlayers: 1,
  maxPlayers: 4,
  createInitialState: (players: PlayerInfo[]): EscapeRoomState => {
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
  },
  applyMove: (state, playerId, move): MoveResult<EscapeRoomState> => {
    if (move.type === 'select_room') {
      if (state.hostId && playerId !== state.hostId) {
        return { ok: false, error: 'Only the host can select the room and mode.' };
      }
      if (!(move.roomId in ROOM_TITLES)) {
        return { ok: false, error: 'Unknown escape room.' };
      }
      const seed = move.seed ?? randomSeed();
      const effectiveMode: 'coop' | 'race' =
        state.playerIds.length <= 1 ? 'coop' : (move.mode ?? 'coop');
      return {
        ok: true,
        state: {
          ...state,
          phase: 'playing',
          mode: effectiveMode,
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
          lastActionMessage: `Entered ${ROOM_TITLES[move.roomId]}.`,
          playerRuns: initPlayerRuns(state.playerIds),
          winnerId: null,
          activePing: null,
          pinnedClues: [],
          callouts: [],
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
          playerRuns: initPlayerRuns(state.playerIds),
          winnerId: null,
          activePing: null,
          pinnedClues: [],
          callouts: [],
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
          lastActionMessage: `Restarted ${ROOM_TITLES[state.roomId]} with a fresh layout.`,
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

    const data = state.puzzleData;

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
      return { ok: true, state: { ...state, inspecting: nextInspecting, pinnedClues } };
    }

    if (move.type === 'ping_hotspot') {
      if (state.mode !== 'coop') {
        return { ok: false, error: 'Pings are only available in Co-op mode.' };
      }
      return {
        ok: true,
        state: {
          ...state,
          activePing: {
            playerId,
            hotspotId: move.hotspotId,
            wall: 'N',
            label: move.hotspotId,
            at: Date.now(),
          },
          lastActionMessage: `Pinged ${move.hotspotId}.`,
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
      return { ok: true, state: { ...state, callouts: nextCallouts } };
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
      const itemMap = VALID_ITEMS[state.roomId];
      if (!itemMap[move.itemId]) {
        return { ok: false, error: 'Unknown item.' };
      }

      // Strict per-room seeded location & prerequisite validation
      if (state.roomId === 'midnight-study') {
        if (move.itemId !== 'uv-flashlight' || move.hotspotId !== data.uvLocation) {
          return { ok: false, error: 'Nothing useful is hidden here.' };
        }
      } else if (state.roomId === 'submarine-breach') {
        if (move.itemId !== 'fuse-core' || move.hotspotId !== data.fuseCoreLocation) {
          return { ok: false, error: 'Nothing useful is stored here.' };
        }
      } else if (state.roomId === 'bank-vault-404') {
        if (move.itemId === 'vault-blueprint') {
          if (move.hotspotId !== data.blueprintLocation) {
            return { ok: false, error: 'No blueprint is hidden here.' };
          }
        } else if (move.itemId === 'vault-keycard') {
          if (move.hotspotId !== 'deposit-box' || !pState.solvedPuzzles.includes('laser_grid')) {
            return {
              ok: false,
              error: 'Disarm the Laser Mirror Grid before reaching into the deposit boxes.',
            };
          }
        } else {
          return { ok: false, error: 'That item cannot be collected here.' };
        }
      } else if (state.roomId === 'space-station-airlock') {
        if (move.itemId !== 'crew-keycard' || move.hotspotId !== data.keycardLocation) {
          return { ok: false, error: 'Nothing useful is stored here.' };
        }
      }

      return {
        ok: true,
        state: applyRunUpdate(
          {
            inventory: addUnique(pState.inventory, move.itemId),
            unlockedHotspots: addUnique(pState.unlockedHotspots, move.hotspotId),
          },
          {
            lastActionMessage: `Collected ${itemMap[move.itemId]}.`,
          }
        ),
      };
    }

    if (move.type === 'use_item') {
      if (!pState.inventory.includes(move.itemId)) {
        return { ok: false, error: 'Item not in inventory.' };
      }

      if (
        state.roomId === 'midnight-study' &&
        move.itemId === 'uv-flashlight' &&
        move.targetHotspotId === 'painting'
      ) {
        return {
          ok: true,
          state: applyRunUpdate(
            {
              unlockedHotspots: addUnique(pState.unlockedHotspots, 'painting'),
              solvedPuzzles: addUnique(pState.solvedPuzzles, 'uv_painting'),
            },
            {
              lastActionMessage: `UV light revealed Roman numeral ${data.romanNumeral} and a 3-book sequence on the painting!`,
            }
          ),
        };
      }

      if (
        state.roomId === 'midnight-study' &&
        move.itemId === 'brass-key' &&
        move.targetHotspotId === 'desk-drawer'
      ) {
        if (!pState.solvedPuzzles.includes('bookshelf_secret')) {
          return { ok: false, error: 'Solve the hidden bookcase mechanism first.' };
        }
        return {
          ok: true,
          state: applyRunUpdate(
            {
              inventory: addUnique(pState.inventory, 'cipher-note'),
              unlockedHotspots: addUnique(pState.unlockedHotspots, 'desk-drawer'),
              solvedPuzzles: addUnique(pState.solvedPuzzles, 'desk_unlock'),
            },
            {
              lastActionMessage: 'Unlocked the writing desk! Collected the Cipher Note.',
            }
          ),
        };
      }

      if (
        state.roomId === 'bank-vault-404' &&
        move.itemId === 'vault-keycard' &&
        move.targetHotspotId === 'alarm-panel'
      ) {
        if (!pState.solvedPuzzles.includes('laser_grid')) {
          return { ok: false, error: 'Disarm the Laser Mirror Grid first.' };
        }
        return {
          ok: true,
          state: applyRunUpdate(
            {
              unlockedHotspots: addUnique(pState.unlockedHotspots, 'alarm-panel'),
              solvedPuzzles: addUnique(pState.solvedPuzzles, 'alarm_bypass'),
            },
            {
              lastActionMessage: 'Lockdown bypassed! Titanium Vault Wheel unlocked.',
            }
          ),
        };
      }

      if (
        state.roomId === 'space-station-airlock' &&
        move.itemId === 'crew-keycard' &&
        move.targetHotspotId === 'crew-log'
      ) {
        return {
          ok: true,
          state: applyRunUpdate(
            {
              unlockedHotspots: addUnique(pState.unlockedHotspots, 'crew-log'),
              solvedPuzzles: addUnique(pState.solvedPuzzles, 'crew_log'),
            },
            {
              lastActionMessage: `Crew Log decrypted! Target O2 mixture: ${(data.o2Target as number[]).join(' - ')}.`,
            }
          ),
        };
      }

      return { ok: false, error: 'That item does not work here.' };
    }

    if (move.type === 'submit_puzzle') {
      let ok = false;
      let rewardItem: string | undefined;
      let unlockHotspot: string | undefined;
      let message = 'Puzzle solved!';

      if (state.roomId === 'midnight-study') {
        if (
          move.puzzleId === 'bookshelf_secret' &&
          pState.solvedPuzzles.includes('uv_painting')
        ) {
          const order = Array.isArray(move.answer) ? move.answer : [];
          const expected = data.bookOrder as string[];
          if (order.length === 3 && order.every((c, idx) => String(c) === expected[idx])) {
            ok = true;
            rewardItem = 'brass-key';
            unlockHotspot = 'bookshelf';
            message = 'Click! The mahogany bookcase slides ajar, revealing an Ornate Brass Key.';
          }
        } else if (
          move.puzzleId === 'safe_code' &&
          pState.solvedPuzzles.includes('desk_unlock')
        ) {
          if (String(move.answer ?? '').trim() === data.safeCode) {
            ok = true;
            unlockHotspot = 'floor-safe';
            message =
              'Clunk! The heavy brass floor safe swings open — you escaped The Midnight Study!';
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
            unlockHotspot = 'color-valves';
            message = 'Hull pressure stabilized! Morse Beacon is now transmitting.';
          }
        } else if (
          move.puzzleId === 'morse_puzzle' &&
          pState.solvedPuzzles.includes('valve_puzzle')
        ) {
          if (String(move.answer ?? '').trim() === (data.morseDigits as number[]).join('')) {
            ok = true;
            unlockHotspot = 'morse-beacon';
            message = `Morse decoded! Sum mod 10 = ${data.morseSumMod10}. Fuse schematic unlocked.`;
          }
        } else if (
          move.puzzleId === 'fuse_puzzle' &&
          pState.solvedPuzzles.includes('morse_puzzle') &&
          pState.inventory.includes('fuse-core')
        ) {
          const order = Array.isArray(move.answer) ? move.answer : [];
          const expected = data.fuseOrder as string[];
          if (order.length === 3 && order.every((c, idx) => String(c) === expected[idx])) {
            ok = true;
            rewardItem = 'fuse-routing';
            unlockHotspot = 'fuse-panel';
            message = 'Power restored! Emergency Hatch Keypad is now online.';
          }
        } else if (
          move.puzzleId === 'hatch_code' &&
          pState.solvedPuzzles.includes('fuse_puzzle')
        ) {
          if (String(move.answer ?? '').trim() === data.hatchCode) {
            ok = true;
            unlockHotspot = 'hatch-keypad';
            message = 'Hatch override accepted! You escaped Submarine Breach!';
          }
        }
      } else if (state.roomId === 'bank-vault-404') {
        if (move.puzzleId === 'laser_grid') {
          const mirrors = Array.isArray(move.answer) ? move.answer : [];
          const expected = data.targetMirrors as number[];
          if (mirrors.length === 3 && mirrors.every((m, idx) => Number(m) === expected[idx])) {
            ok = true;
            unlockHotspot = 'laser-grid';
            message = `Lasers disarmed! Mirror sum mod 10 = ${data.laserSumMod10}. Safety Deposit Boxes unlocked!`;
          }
        } else if (
          move.puzzleId === 'vault_code' &&
          pState.solvedPuzzles.includes('alarm_bypass')
        ) {
          if (String(move.answer ?? '').trim() === data.vaultCode) {
            ok = true;
            unlockHotspot = 'vault-wheel';
            message =
              'Clunk! The massive titanium vault wheel spins open — you escaped Bank Vault 404!';
          }
        }
      } else if (state.roomId === 'space-station-airlock') {
        if (
          move.puzzleId === 'o2_gauges' &&
          pState.solvedPuzzles.includes('crew_log')
        ) {
          const vals = Array.isArray(move.answer) ? move.answer : [];
          const expected = data.o2Target as number[];
          if (vals.length === 3 && vals.every((v, idx) => Number(v) === expected[idx])) {
            ok = true;
            unlockHotspot = 'oxygen-gauges';
            message = `O2 calibrated! Sum mod 10 = ${data.o2SumMod10}.`;
          }
        } else if (
          move.puzzleId === 'station_fuses' &&
          pState.solvedPuzzles.includes('o2_gauges')
        ) {
          const order = Array.isArray(move.answer) ? move.answer : [];
          const expected = data.fuseOrder as string[];
          if (order.length === 3 && order.every((c, idx) => String(c) === expected[idx])) {
            ok = true;
            unlockHotspot = 'power-fuses';
            message = `Fuses routed! Airlock energized (Fuse digit = ${data.fuseDigit}).`;
          }
        } else if (
          move.puzzleId === 'airlock_code' &&
          pState.solvedPuzzles.includes('station_fuses')
        ) {
          if (String(move.answer ?? '').trim() === data.airlockCode) {
            ok = true;
            unlockHotspot = 'airlock-panel';
            message = 'Airlock cycle complete! You escaped Space Station Airlock!';
          }
        }
      }

      if (!ok) {
        return { ok: false, error: 'Incorrect puzzle solution or prerequisite not met.' };
      }

      const isFinal = move.puzzleId === FINAL_PUZZLE[state.roomId];
      const now = Date.now();
      if (state.mode === 'race') {
        const pState = projectStateForPlayer(state, playerId);
        const prevRun = state.playerRuns[playerId] ?? createEmptyRun();
        return {
          ok: true,
          state: {
            ...state,
            phase: isFinal ? 'escaped' : 'playing',
            escapedAt: isFinal ? now : state.escapedAt,
            winnerId: isFinal ? (state.winnerId ?? playerId) : state.winnerId,
            lastActionMessage: message,
            playerRuns: {
              ...state.playerRuns,
              [playerId]: {
                ...prevRun,
                solvedPuzzles: addUnique(pState.solvedPuzzles, move.puzzleId),
                inventory: addUnique(pState.inventory, rewardItem),
                unlockedHotspots: addUnique(pState.unlockedHotspots, unlockHotspot),
                escapedAt: isFinal ? now : prevRun.escapedAt,
              },
            },
          },
        };
      }
      return {
        ok: true,
        state: {
          ...state,
          solvedPuzzles: addUnique(state.solvedPuzzles, move.puzzleId),
          inventory: addUnique(state.inventory, rewardItem),
          unlockedHotspots: addUnique(state.unlockedHotspots, unlockHotspot),
          phase: isFinal ? 'escaped' : 'playing',
          escapedAt: isFinal ? now : state.escapedAt,
          pinnedClues: autoPinClues(state, playerId, { puzzleId: move.puzzleId }),
          lastActionMessage: message,
        },
      };
    }

    if (move.type === 'reveal_hint') {
      const pState = projectStateForPlayer(state, playerId);
      const currentTier = pState.revealedHints[move.puzzleId] ?? 0;
      if (currentTier >= 3) {
        return { ok: false, error: 'All 3 hints already revealed for this puzzle.' };
      }
      if (state.mode === 'race') {
        const prevRun = state.playerRuns[playerId] ?? createEmptyRun();
        return {
          ok: true,
          state: {
            ...state,
            lastActionMessage: `Revealed Hint Tier ${currentTier + 1}.`,
            playerRuns: {
              ...state.playerRuns,
              [playerId]: {
                ...prevRun,
                revealedHints: { ...pState.revealedHints, [move.puzzleId]: currentTier + 1 },
                hintsUsed: pState.hintsUsed + 1,
              },
            },
          },
        };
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
      return { status: 'won', winnerId: state.winnerId || state.hostId || 'team' };
    }
    return { status: 'ongoing' };
  },
};
