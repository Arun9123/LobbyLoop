import type { RoomConfig } from '../types.ts';
import { mulberry32, pick, randInt, shuffle } from '../utils/prng.ts';

const KEYCARD_SPOT_LABELS: Record<string, string> = {
  'cryo-pod': 'Cryo-Stasis Pod (East wall)',
  'solar-monitor': 'Solar Array Monitor (South wall)',
  'tool-locker': 'Zero-G Tool Locker (South wall)',
};

export const spaceStationAirlockRoom: RoomConfig = {
  id: 'space-station-airlock',
  title: 'Space Station Airlock',
  subtitle:
    'Recover the Crew Keycard, calibrate pressurized O2 cylinders, route constellation power fuses, and cycle the orbital airlock.',
  difficulty: 'Hard',
  estimatedTime: '10–15 min',
  themeColor: '#7c3aed',
  accentHex: '#a78bfa',
  puzzleSteps: ['crew_log', 'o2_gauges', 'station_fuses', 'airlock_code'],
  finalPuzzleId: 'airlock_code',
  hotspots: [
    // NORTH WALL (0..600)
    {
      id: 'star-map',
      label: 'Star Map Viewport',
      wall: 'N',
      x: 38,
      y: 40,
      width: 274,
      height: 176,
      widget: 'info',
    },
    {
      id: 'crew-log',
      label: 'Crew Log Terminal',
      wall: 'N',
      x: 348,
      y: 102,
      width: 204,
      height: 146,
      widget: 'item-target',
      requiredItem: 'crew-keycard',
      puzzleId: 'crew_log',
      itemPrompt: {
        lockedText:
          'Commander terminal is biometrically locked. Search the habitat compartments for an authorized Crew Keycard.',
        actionLabel: 'Swipe Crew Keycard at Terminal',
      },
    },

    // EAST WALL (600..1200)
    {
      id: 'oxygen-gauges',
      label: 'Pressurized O2 Manifold',
      wall: 'E',
      x: 42,
      y: 54,
      width: 266,
      height: 186,
      widget: 'o2-gauges',
      puzzleId: 'o2_gauges',
      requiresSolved: ['crew_log'],
      lockedMessage:
        'Atmospheric regulators are locked to manual override. Decrypt the Crew Log Terminal on the North wall first to see the safe O2 mixture.',
    },
    {
      id: 'cryo-pod',
      label: 'Cryo-Stasis Pod',
      wall: 'E',
      x: 356,
      y: 44,
      width: 184,
      height: 206,
      widget: 'collect',
    },

    // SOUTH WALL (1200..1800)
    {
      id: 'power-fuses',
      label: 'Power Fuses Rack',
      wall: 'S',
      x: 44,
      y: 62,
      width: 192,
      height: 174,
      widget: 'fuses',
      puzzleId: 'station_fuses',
      requiresSolved: ['o2_gauges'],
      lockedMessage:
        'Bus interlock active during low-O2 alert. Calibrate the Pressurized O2 Manifold on the East wall first.',
    },
    {
      id: 'solar-monitor',
      label: 'Solar Array Monitor',
      wall: 'S',
      x: 260,
      y: 84,
      width: 144,
      height: 118,
      widget: 'collect',
    },
    {
      id: 'tool-locker',
      label: 'Zero-G Tool Locker',
      wall: 'S',
      x: 428,
      y: 58,
      width: 132,
      height: 192,
      widget: 'collect',
    },

    // WEST WALL (1800..2400)
    {
      id: 'eva-suit',
      label: 'EVA Spacesuit Alcove',
      wall: 'W',
      x: 34,
      y: 62,
      width: 98,
      height: 188,
      widget: 'decoy',
      flavorText:
        'Pressurized white EVA suit on magnetic clamps. Helmet visor reflects the pulsing cabin strobes—pockets are empty.',
    },
    {
      id: 'airlock-panel',
      label: 'Airlock Override Panel',
      wall: 'W',
      x: 158,
      y: 38,
      width: 382,
      height: 212,
      widget: 'keypad-4',
      puzzleId: 'airlock_code',
      requiresSolved: ['station_fuses'],
      lockedMessage:
        'Airlock override console is unpowered. Route the Power Fuses Rack on the South bulkhead first.',
    },
  ],
  items: {
    'crew-keycard': {
      id: 'crew-keycard',
      name: 'Crew Keycard',
      description:
        'Commander-level RFID badge. Unlocks the Crew Log Terminal on the North bulkhead.',
      icon: 'crew-keycard',
    },
  },
  generatePuzzleData: (seed: number) => {
    const rng = mulberry32(seed);
    const starSector = randInt(rng, 1, 8);
    const o2Target = [randInt(rng, 1, 3), randInt(rng, 1, 3), randInt(rng, 1, 3)];
    const o2SumMod10 = (o2Target[0] + o2Target[1] + o2Target[2]) % 10;
    const fuseOrder = shuffle(rng, ['red', 'amber', 'cyan'] as const);
    const fuseDigit = fuseOrder[0] === 'red' ? 3 : fuseOrder[0] === 'amber' ? 6 : 9;
    const checkDigit = (starSector + o2SumMod10 + fuseDigit) % 10;
    const airlockCode = `${starSector}${o2SumMod10}${fuseDigit}${checkDigit}`;

    const keycardSpots = ['cryo-pod', 'solar-monitor', 'tool-locker'] as const;
    const keycardLocation = pick(rng, keycardSpots);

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
  },
  validateCollect: (itemId, hotspotId, state) => {
    if (itemId !== 'crew-keycard') {
      return { ok: false, error: 'That item cannot be collected here.' };
    }
    if (hotspotId !== state.puzzleData.keycardLocation) {
      return { ok: false, error: 'Nothing useful is stored here.' };
    }
    return {
      ok: true,
      message:
        'Collected Crew Keycard! Swipe it at the Crew Log Terminal on the North wall.',
    };
  },
  validateUseItem: (itemId, targetHotspotId, state) => {
    if (itemId === 'crew-keycard' && targetHotspotId === 'crew-log') {
      return {
        ok: true,
        solvePuzzleId: 'crew_log',
        unlockHotspot: 'crew-log',
        message: `Crew Log decrypted! Target O2 tank mixture: ${(state.puzzleData.o2Target as number[]).join(' - ')}.`,
      };
    }
    return { ok: false, error: 'That item does not work here.' };
  },
  validatePuzzle: (puzzleId, answer, state) => {
    const data = state.puzzleData;

    if (puzzleId === 'o2_gauges') {
      if (!state.solvedPuzzles.includes('crew_log')) {
        return {
          ok: false,
          error: 'Unlock the Crew Log Terminal first to view O2 mixture targets.',
        };
      }
      const vals = Array.isArray(answer) ? answer : [];
      const expected = data.o2Target as number[];
      if (vals.length === 3 && vals.every((v, idx) => Number(v) === expected[idx])) {
        return {
          ok: true,
          unlockHotspot: 'oxygen-gauges',
          message: `O2 calibrated! Sum mod 10 = ${data.o2SumMod10}. Star Map hologram cleared and Power Fuses unlocked.`,
        };
      }
      return {
        ok: false,
        error: 'O2 mixture mismatch — verify the 3 tank levels on the Crew Log Terminal.',
      };
    }

    if (puzzleId === 'station_fuses') {
      if (!state.solvedPuzzles.includes('o2_gauges')) {
        return {
          ok: false,
          error: 'Calibrate the Pressurized O2 Manifold before routing power fuses.',
        };
      }
      const order = Array.isArray(answer) ? answer : [];
      const expected = data.fuseOrder as string[];
      if (order.length === 3 && order.every((c, idx) => String(c) === expected[idx])) {
        return {
          ok: true,
          unlockHotspot: 'power-fuses',
          message: `Fuses routed! Airlock Panel energized (Fuse digit = ${data.fuseDigit}).`,
        };
      }
      return {
        ok: false,
        error: 'Constellation sequence mismatch — check the Star Map Viewport.',
      };
    }

    if (puzzleId === 'airlock_code') {
      if (!state.solvedPuzzles.includes('station_fuses')) {
        return {
          ok: false,
          error: 'Airlock Override Panel has no power! Route the Power Fuses Rack first.',
        };
      }
      const code = String(answer ?? '').trim();
      if (code === data.airlockCode) {
        return {
          ok: true,
          unlockHotspot: 'airlock-panel',
          message:
            'Airlock depressurization complete! Bulkhead doors open — you escaped Space Station Airlock!',
        };
      }
      return {
        ok: false,
        error: 'Override rejected — incorrect 4-digit airlock code.',
      };
    }

    return { ok: false, error: 'Unknown puzzle.' };
  },
  hints: [
    {
      puzzleId: 'crew_log',
      title: '1. Find Crew Keycard & Unlock Log',
      getHints: (data) => [
        'Search the Cryo-Stasis Pod, Solar Array Monitor, and Zero-G Tool Locker for the glowing Crew Keycard.',
        `The Crew Keycard is at the ${KEYCARD_SPOT_LABELS[data.keycardLocation] ?? 'habitat bay'}. Swipe it at the Crew Log Terminal on the North wall.`,
        `Collect the Crew Keycard from the ${KEYCARD_SPOT_LABELS[data.keycardLocation]} and use it on the Crew Log Terminal to unlock O2 target levels ${(data.o2Target as number[]).join(' - ')}.`,
      ],
    },
    {
      puzzleId: 'o2_gauges',
      title: '2. Calibrate Pressurized O2 Manifold',
      getHints: (data) => [
        'Once the Crew Log Terminal is unlocked, adjust the 3 pressurized glass O2 cylinders on the East wall to match.',
        `Set the three cylinders from left to right to ${(data.o2Target as number[]).join(' — ')}.`,
        `Exact O2 mixture: ${(data.o2Target as number[]).join(', ')} (Sum mod 10 = ${data.o2SumMod10}).`,
      ],
    },
    {
      puzzleId: 'station_fuses',
      title: '3. Route Constellation Power Fuses',
      getHints: (data) => [
        'Inspect the Star Map Viewport on the North wall—its holographic constellation nodes connect in the exact color order for the South Fuse Rack.',
        `The constellation sequence starts with ${(data.fuseOrder[0] as string).toUpperCase()} (Fuse Digit = ${data.fuseDigit}).`,
        `Insert fuses on the South wall in order: ${(data.fuseOrder as string[]).map((c) => c.toUpperCase()).join(' → ')}.`,
      ],
    },
    {
      puzzleId: 'airlock_code',
      title: '4. Cycle the Airlock Override Panel',
      getHints: (data) => [
        'Formula on the Star Map: [Star Sector] [O2 Sum mod 10] [Fuse Digit (R=3, A=6, C=9)] [(Sum) mod 10].',
        `Digits: Sector = ${data.starSector}, O2 Sum = ${data.o2SumMod10}, Fuse Digit = ${data.fuseDigit}, Check = (${data.starSector} + ${data.o2SumMod10} + ${data.fuseDigit}) mod 10 = ${data.checkDigit}.`,
        `Enter ${data.airlockCode} into the West wall Airlock Override Panel.`,
      ],
    },
  ],
};
