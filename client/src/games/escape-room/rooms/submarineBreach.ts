import type { RoomConfig } from '../types';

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

export const submarineBreachRoom: RoomConfig = {
  id: 'submarine-breach',
  title: 'Submarine Breach',
  subtitle: 'Hull pressure is rising! Stabilize the valves, decode the Morse beacon, and override the hatch.',
  difficulty: 'Medium',
  estimatedTime: '8–12 min',
  themeColor: '#0ea5e9',
  finalPuzzleId: 'hatch_code',
  hotspots: [
    {
      id: 'sonar-screen',
      label: 'Sonar Screen',
      wall: 'N',
      x: 175,
      y: 55,
      width: 250,
      height: 175,
      widget: 'info',
    },
    {
      id: 'color-valves',
      label: 'Color Valve Pipes',
      wall: 'E',
      x: 150,
      y: 65,
      width: 300,
      height: 175,
      widget: 'valves',
      puzzleId: 'valve_puzzle',
    },
    {
      id: 'morse-beacon',
      label: 'Morse Beacon',
      wall: 'S',
      x: 75,
      y: 65,
      width: 185,
      height: 155,
      widget: 'morse',
      puzzleId: 'morse_puzzle',
    },
    {
      id: 'fuse-panel',
      label: 'Fuse Panel',
      wall: 'S',
      x: 320,
      y: 65,
      width: 205,
      height: 170,
      widget: 'fuses',
      puzzleId: 'fuse_puzzle',
    },
    {
      id: 'hatch-keypad',
      label: 'Emergency Hatch Keypad',
      wall: 'W',
      x: 165,
      y: 65,
      width: 270,
      height: 195,
      widget: 'keypad-4',
      puzzleId: 'hatch_code',
    },
    {
      id: 'periscope',
      label: 'Periscope',
      wall: 'N',
      x: 55,
      y: 45,
      width: 75,
      height: 190,
      widget: 'info',
    },
    {
      id: 'pressure-gauge',
      label: 'Hull Pressure Gauge',
      wall: 'E',
      x: 45,
      y: 85,
      width: 80,
      height: 80,
      widget: 'info',
    },
    {
      id: 'toolbox',
      label: 'Steel Toolbox',
      wall: 'E',
      x: 470,
      y: 195,
      width: 95,
      height: 75,
      widget: 'info',
    },
    {
      id: 'hull-vent',
      label: 'Air Vent',
      wall: 'W',
      x: 465,
      y: 85,
      width: 85,
      height: 85,
      widget: 'info',
    },
  ],
  items: {
    'valve-clearance': {
      id: 'valve-clearance',
      name: 'Pressure Stabilized',
      description: 'Valve pressure balanced. Morse Beacon power restored.',
      icon: 'sonar-log',
    },
    'fuse-routing': {
      id: 'fuse-routing',
      name: 'Hatch Power Online',
      description: 'Fuses routed. Emergency Hatch Keypad is active.',
      icon: 'fuse-core',
    },
  },
  generatePuzzleData: (seed: number) => {
    const rand = mulberry32(seed);
    const sonarX = Math.floor(rand() * 8) + 1; // 1..8
    const sonarY = Math.floor(rand() * 8) + 1; // 1..8

    const valveTarget = {
      red: rand() > 0.5,
      amber: rand() > 0.5,
      cyan: rand() > 0.5,
    };
    // Ensure at least one valve is open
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
          message: 'Hull pressure stabilized! Morse Beacon is now transmitting.',
        };
      }
      return { ok: false, error: 'Valve pressure mismatch. Check the Sonar pressure rules.' };
    }

    if (puzzleId === 'morse_puzzle') {
      const input = String(answer ?? '').trim();
      const expected = data.morseDigits.join('');
      if (input === expected) {
        return {
          ok: true,
          message: `Morse decoded (${expected})! Sum mod 10 = ${data.morseSumMod10}.`,
        };
      }
      return { ok: false, error: 'Incorrect 3-digit Morse sequence.' };
    }

    if (puzzleId === 'fuse_puzzle') {
      const order = Array.isArray(answer) ? answer : [];
      const expected = data.fuseOrder as string[];
      if (order.length === 3 && order.every((c, idx) => c === expected[idx])) {
        return {
          ok: true,
          rewardItem: 'fuse-routing',
          message: 'Fuses routed! Emergency Hatch Keypad is now powered.',
        };
      }
      return { ok: false, error: 'Fuse routing order is incorrect.' };
    }

    if (puzzleId === 'hatch_code') {
      const code = String(answer ?? '').trim();
      if (code === data.hatchCode) {
        return {
          ok: true,
          message: 'Hatch override accepted! You escaped the Submarine Breach!',
        };
      }
      return { ok: false, error: 'Incorrect 4-digit Hatch override code.' };
    }

    return { ok: false, error: 'Unknown puzzle.' };
  },
  hints: [
    {
      puzzleId: 'valve_puzzle',
      title: 'Color Valve Pipes',
      getHints: (data) => [
        'Inspect the Sonar Screen to see the required pressure state for each valve.',
        `Set Red=${data.valveTarget.red ? 'OPEN' : 'CLOSED'}, Amber=${data.valveTarget.amber ? 'OPEN' : 'CLOSED'}, Cyan=${data.valveTarget.cyan ? 'OPEN' : 'CLOSED'}.`,
        `Exact valve configuration: Red ${data.valveTarget.red ? 'ON' : 'OFF'}, Amber ${data.valveTarget.amber ? 'ON' : 'OFF'}, Cyan ${data.valveTarget.cyan ? 'ON' : 'OFF'}.`,
      ],
    },
    {
      puzzleId: 'morse_puzzle',
      title: 'Morse Beacon',
      getHints: (data) => [
        'Count the short blinks (dots) in each of the 3 groups on the Morse Beacon.',
        `The 3 blink counts are ${data.morseDigits.join(' - ')}.`,
        `Enter ${data.morseDigits.join('')} into the Morse decoder.`,
      ],
    },
    {
      puzzleId: 'fuse_puzzle',
      title: 'Fuse Panel Routing',
      getHints: (data) => [
        'Match the 3 fuse slots to the target color sequence shown on the panel.',
        `The required order from left to right starts with ${data.fuseOrder[0].toUpperCase()}.`,
        `Exact fuse order: ${data.fuseOrder.map((c: string) => c.toUpperCase()).join(' → ')}.`,
      ],
    },
    {
      puzzleId: 'hatch_code',
      title: 'Emergency Hatch Override',
      getHints: (data) => [
        'Combine Sonar X, Sonar Y, Morse Sum mod 10, and (X + Y + MorseSum) mod 10.',
        `Digits: X=${data.sonarX}, Y=${data.sonarY}, Morse=${data.morseSumMod10}, Check=${data.fuseCheck}.`,
        `The exact 4-digit Hatch override code is ${data.hatchCode}.`,
      ],
    },
  ],
};
