import type { RoomConfig } from '../types.ts';
import { mulberry32, pick, randInt, shuffle } from '../utils/prng.ts';

const FUSE_CORE_LABELS: Record<string, string> = {
  toolbox: 'Red Steel Toolbox (East wall)',
  'hull-vent': 'Bulkhead Air Vent (West wall)',
  periscope: 'Periscope Housing (North wall)',
};

export const submarineBreachRoom: RoomConfig = {
  id: 'submarine-breach',
  title: 'Submarine Breach',
  subtitle:
    'Hull pressure is critical! Deduce the ballast valves, decode the live Morse beacon, route power, and override the escape hatch.',
  difficulty: 'Medium',
  estimatedTime: '8–12 min',
  themeColor: '#0284c7',
  accentHex: '#38bdf8',
  puzzleSteps: ['valve_puzzle', 'morse_puzzle', 'fuse_puzzle', 'hatch_code'],
  finalPuzzleId: 'hatch_code',
  hotspots: [
    // NORTH WALL (0..600)
    {
      id: 'periscope',
      label: 'Periscope Column',
      wall: 'N',
      x: 34,
      y: 36,
      width: 92,
      height: 222,
      widget: 'collect',
    },
    {
      id: 'sonar-screen',
      label: 'Sonar CRT Console',
      wall: 'N',
      x: 158,
      y: 48,
      width: 266,
      height: 196,
      widget: 'info',
    },
    {
      id: 'porthole',
      label: 'Abyssal Porthole',
      wall: 'N',
      x: 454,
      y: 64,
      width: 112,
      height: 112,
      widget: 'decoy',
      flavorText:
        '320 meters below sea level. Rising bubbles drift past reinforced glass while the steel hull groans.',
    },

    // EAST WALL (600..1200)
    {
      id: 'pressure-gauge',
      label: 'Hull Pressure Gauge',
      wall: 'E',
      x: 30,
      y: 74,
      width: 96,
      height: 104,
      widget: 'info',
    },
    {
      id: 'color-valves',
      label: 'Ballast Valve Manifold',
      wall: 'E',
      x: 146,
      y: 58,
      width: 298,
      height: 186,
      widget: 'valves',
      puzzleId: 'valve_puzzle',
    },
    {
      id: 'toolbox',
      label: 'Red Steel Toolbox',
      wall: 'E',
      x: 462,
      y: 186,
      width: 108,
      height: 82,
      widget: 'collect',
    },

    // SOUTH WALL (1200..1800)
    {
      id: 'morse-beacon',
      label: 'Morse Signal Beacon',
      wall: 'S',
      x: 68,
      y: 66,
      width: 184,
      height: 168,
      widget: 'morse',
      puzzleId: 'morse_puzzle',
      requiresSolved: ['valve_puzzle'],
      lockedMessage:
        'Signal lamp is dead. Stabilize the Ballast Valve Manifold on the East bulkhead to restore auxiliary power.',
    },
    {
      id: 'fuse-panel',
      label: 'High-Voltage Fuse Panel',
      wall: 'S',
      x: 306,
      y: 56,
      width: 226,
      height: 186,
      widget: 'fuses',
      puzzleId: 'fuse_puzzle',
      requiresSolved: ['morse_puzzle'],
      lockedMessage:
        'Routing schematic missing. Decode the Morse Signal Beacon first to receive the safe fuse sequence.',
    },

    // WEST WALL (1800..2400)
    {
      id: 'hatch-keypad',
      label: 'Emergency Escape Hatch',
      wall: 'W',
      x: 110,
      y: 48,
      width: 312,
      height: 214,
      widget: 'keypad-4',
      puzzleId: 'hatch_code',
      requiresSolved: ['fuse_puzzle'],
      lockedMessage:
        'Hatch override keypad is offline. Route the High-Voltage Fuse Panel on the South bulkhead first.',
    },
    {
      id: 'hull-vent',
      label: 'Bulkhead Air Vent',
      wall: 'W',
      x: 456,
      y: 78,
      width: 108,
      height: 104,
      widget: 'collect',
    },
  ],
  items: {
    'fuse-core': {
      id: 'fuse-core',
      name: 'Spare Fuse Core',
      description:
        'High-amperage glass cartridge fuse needed to complete the South bulkhead Fuse Panel.',
      icon: 'fuse-core',
    },
    'valve-clearance': {
      id: 'valve-clearance',
      name: 'Pressure Stabilized',
      description:
        'Ballast pressure nominal at 190 PSI. Morse Signal Beacon is transmitting.',
      icon: 'sonar-log',
    },
    'fuse-routing': {
      id: 'fuse-routing',
      name: 'Hatch Power Online',
      description:
        'Fuse bus routed. Emergency Escape Hatch Keypad is energized.',
      icon: 'fuse-core',
    },
  },
  generatePuzzleData: (seed: number) => {
    const rng = mulberry32(seed);
    const sonarX = randInt(rng, 1, 8);
    let sonarY = randInt(rng, 1, 8);

    // Ensure at least one valve evaluates to OPEN under the honest rules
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
    const fuseCoreSpots = ['toolbox', 'hull-vent', 'periscope'] as const;
    const fuseCoreLocation = pick(rng, fuseCoreSpots);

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
  },
  validateCollect: (itemId, hotspotId, state) => {
    if (itemId !== 'fuse-core') {
      return { ok: false, error: 'That item cannot be collected here.' };
    }
    if (hotspotId !== state.puzzleData.fuseCoreLocation) {
      return { ok: false, error: 'Nothing useful is stored here.' };
    }
    return {
      ok: true,
      message: 'Collected Spare Fuse Core! Keep it ready for the South Fuse Panel.',
    };
  },
  validatePuzzle: (puzzleId, answer, state) => {
    const data = state.puzzleData;

    if (puzzleId === 'valve_puzzle') {
      const val = answer as { red?: boolean; amber?: boolean; cyan?: boolean } | null;
      if (
        val &&
        Boolean(val.red) === data.valveTarget.red &&
        Boolean(val.amber) === data.valveTarget.amber &&
        Boolean(val.cyan) === data.valveTarget.cyan
      ) {
        return {
          ok: true,
          rewardItem: 'valve-clearance',
          unlockHotspot: 'color-valves',
          message:
            'Steam leak sealed and pressure stabilized! The Morse Beacon on the South wall is now blinking.',
        };
      }
      return {
        ok: false,
        error: 'Pressure still unstable — recheck the Sonar Console valve rules.',
      };
    }

    if (puzzleId === 'morse_puzzle') {
      if (!state.solvedPuzzles.includes('valve_puzzle')) {
        return {
          ok: false,
          error: 'Stabilize the Ballast Valve Manifold first to power the beacon.',
        };
      }
      const input = String(answer ?? '').trim();
      const expected = (data.morseDigits as number[]).join('');
      if (input === expected) {
        return {
          ok: true,
          unlockHotspot: 'morse-beacon',
          message: `Morse decoded (${expected})! Sum mod 10 = ${data.morseSumMod10}. Fuse schematic unlocked.`,
        };
      }
      return {
        ok: false,
        error: 'Incorrect 3-digit blink sequence. Watch each pulse group carefully.',
      };
    }

    if (puzzleId === 'fuse_puzzle') {
      if (!state.solvedPuzzles.includes('morse_puzzle')) {
        return {
          ok: false,
          error: 'Decode the Morse Signal Beacon first to get the fuse sequence.',
        };
      }
      if (!state.inventory.includes('fuse-core')) {
        return {
          ok: false,
          error:
            'A cartridge is missing! Find the Spare Fuse Core tucked inside the submarine first.',
        };
      }
      const order = Array.isArray(answer) ? answer : [];
      const expected = data.fuseOrder as string[];
      if (order.length === 3 && order.every((c, idx) => String(c) === expected[idx])) {
        return {
          ok: true,
          rewardItem: 'fuse-routing',
          unlockHotspot: 'fuse-panel',
          message:
            'Power restored! Alert lights turned green and the Emergency Hatch Keypad is online.',
        };
      }
      return {
        ok: false,
        error: 'Breaker tripped — check the fuse order revealed by the Morse Beacon.',
      };
    }

    if (puzzleId === 'hatch_code') {
      if (!state.solvedPuzzles.includes('fuse_puzzle')) {
        return {
          ok: false,
          error: 'Route the High-Voltage Fuse Panel first to energize the hatch.',
        };
      }
      const code = String(answer ?? '').trim();
      if (code === data.hatchCode) {
        return {
          ok: true,
          unlockHotspot: 'hatch-keypad',
          message:
            'Hydraulic dogs disengaged! The Escape Hatch swings open — you escaped Submarine Breach!',
        };
      }
      return { ok: false, error: 'Override rejected — incorrect 4-digit hatch code.' };
    }

    return { ok: false, error: 'Unknown puzzle.' };
  },
  hints: [
    {
      puzzleId: 'valve_puzzle',
      title: '1. Balance the Ballast Valves',
      getHints: (data) => [
        'Inspect the Sonar CRT Console on the North wall for target coordinates (X, Y) and the 3 valve logic rules.',
        `With X = ${data.sonarX} and Y = ${data.sonarY}: RED (X even) = ${data.valveTarget.red ? 'OPEN' : 'CLOSED'}, AMBER (Y ≥ 5) = ${data.valveTarget.amber ? 'OPEN' : 'CLOSED'}, CYAN (X+Y odd) = ${data.valveTarget.cyan ? 'OPEN' : 'CLOSED'}.`,
        `Set valves to: RED ${data.valveTarget.red ? 'OPEN' : 'CLOSED'}, AMBER ${data.valveTarget.amber ? 'OPEN' : 'CLOSED'}, CYAN ${data.valveTarget.cyan ? 'OPEN' : 'CLOSED'}.`,
      ],
    },
    {
      puzzleId: 'morse_puzzle',
      title: '2. Decode the Live Morse Beacon',
      getHints: (data) => [
        'Once valves are stabilized, watch the blinking amber lamp on the South wall. Count flashes in each of the 3 groups (use Slow mode if helpful).',
        `The three pulse groups flash ${data.morseDigits.join(' — ')} times.`,
        `Enter ${data.morseDigits.join('')} into the Morse decoder (Sum mod 10 = ${data.morseSumMod10}).`,
      ],
    },
    {
      puzzleId: 'fuse_puzzle',
      title: '3. Find Spare Fuse Core & Route Panel',
      getHints: (data) => [
        'The Fuse Panel needs a missing Spare Fuse Core hidden in one of the submarine compartments, and its color order comes from the decoded Morse Beacon.',
        `Collect the Spare Fuse Core from the ${FUSE_CORE_LABELS[data.fuseCoreLocation] ?? 'submarine compartment'}, then check the decoded Morse screen for the sequence.`,
        `Insert the Spare Fuse Core from the ${FUSE_CORE_LABELS[data.fuseCoreLocation]} and route fuses: ${(data.fuseOrder as string[]).map((c) => c.toUpperCase()).join(' → ')}.`,
      ],
    },
    {
      puzzleId: 'hatch_code',
      title: '4. Override the Emergency Escape Hatch',
      getHints: (data) => [
        'Combine Sonar X, Sonar Y, Morse Sum mod 10, and (X + Y + MorseSum) mod 10.',
        `Digits: X = ${data.sonarX}, Y = ${data.sonarY}, Morse = ${data.morseSumMod10}, Check = (${data.sonarX} + ${data.sonarY} + ${data.morseSumMod10}) mod 10 = ${data.fuseCheck}.`,
        `Enter ${data.hatchCode} on the West wall Emergency Escape Hatch keypad.`,
      ],
    },
  ],
};
