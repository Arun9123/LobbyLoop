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

export const spaceStationAirlockRoom: RoomConfig = {
  id: 'space-station-airlock',
  title: 'Space Station Airlock',
  subtitle: 'Find the Crew Keycard, calibrate O2 gauges, route power fuses, and override the airlock.',
  difficulty: 'Hard',
  estimatedTime: '10–15 min',
  themeColor: '#7c3aed',
  finalPuzzleId: 'airlock_code',
  hotspots: [
    {
      id: 'star-map',
      label: 'Star Map Viewport',
      wall: 'N',
      x: 45,
      y: 45,
      width: 260,
      height: 165,
      widget: 'info',
    },
    {
      id: 'crew-log',
      label: 'Crew Log Terminal',
      wall: 'N',
      x: 355,
      y: 115,
      width: 185,
      height: 127,
      widget: 'item-target',
      requiredItem: 'crew-keycard',
      puzzleId: 'crew_log',
    },
    {
      id: 'oxygen-gauges',
      label: 'Oxygen Gauges',
      wall: 'E',
      x: 55,
      y: 65,
      width: 250,
      height: 155,
      widget: 'o2-gauges',
      puzzleId: 'o2_gauges',
    },
    {
      id: 'cryo-pod',
      label: 'Cryo Pod',
      wall: 'E',
      x: 365,
      y: 50,
      width: 160,
      height: 192,
      widget: 'collect',
    },
    {
      id: 'power-fuses',
      label: 'Power Fuses Rack',
      wall: 'S',
      x: 55,
      y: 70,
      width: 175,
      height: 155,
      widget: 'fuses',
      puzzleId: 'station_fuses',
    },
    {
      id: 'solar-monitor',
      label: 'Solar Array Monitor',
      wall: 'S',
      x: 265,
      y: 95,
      width: 130,
      height: 95,
      widget: 'collect',
    },
    {
      id: 'tool-locker',
      label: 'Tool Locker',
      wall: 'S',
      x: 430,
      y: 65,
      width: 115,
      height: 177,
      widget: 'collect',
    },
    {
      id: 'airlock-panel',
      label: 'Airlock Override Panel',
      wall: 'W',
      x: 145,
      y: 38,
      width: 310,
      height: 204,
      widget: 'keypad-4',
      puzzleId: 'airlock_code',
    },
  ],
  items: {
    'crew-keycard': {
      id: 'crew-keycard',
      name: 'Crew Keycard',
      description: 'Unlocks the Crew Log Terminal on the North wall.',
      icon: 'crew-keycard',
    },
  },
  generatePuzzleData: (seed: number) => {
    const rand = mulberry32(seed);
    const starSector = Math.floor(rand() * 8) + 1; // 1..8
    const o2Target = [
      Math.floor(rand() * 3) + 1, // 1..3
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
  },
  validatePuzzle: (puzzleId, answer, state) => {
    const data = state.puzzleData;
    if (puzzleId === 'o2_gauges') {
      if (!state.solvedPuzzles.includes('crew_log')) {
        return { ok: false, error: 'Unlock the Crew Log Terminal first to see O2 targets.' };
      }
      const vals = Array.isArray(answer) ? answer : [];
      const expected = data.o2Target as number[];
      if (vals.length === 3 && vals.every((v, idx) => Number(v) === expected[idx])) {
        return {
          ok: true,
          message: `O2 calibrated! Sum mod 10 = ${data.o2SumMod10}. Power Fuses ready.`,
        };
      }
      return { ok: false, error: 'O2 pressure mismatch. Check the Crew Log Terminal.' };
    }

    if (puzzleId === 'station_fuses') {
      if (!state.solvedPuzzles.includes('o2_gauges')) {
        return { ok: false, error: 'Calibrate Oxygen Gauges first before routing fuses.' };
      }
      const order = Array.isArray(answer) ? answer : [];
      const expected = data.fuseOrder as string[];
      if (order.length === 3 && order.every((c, idx) => c === expected[idx])) {
        return {
          ok: true,
          message: `Fuses routed! Airlock Panel is now powered (Fuse digit: ${data.fuseDigit}).`,
        };
      }
      return { ok: false, error: 'Fuse sequence incorrect. Check the Star Map.' };
    }

    if (puzzleId === 'airlock_code') {
      if (!state.solvedPuzzles.includes('station_fuses')) {
        return { ok: false, error: 'Airlock Panel has no power! Route the Power Fuses first.' };
      }
      const code = String(answer ?? '').trim();
      if (code === data.airlockCode) {
        return {
          ok: true,
          message: 'Airlock cycle complete! You escaped the Space Station!',
        };
      }
      return { ok: false, error: 'Incorrect 4-digit Airlock override code.' };
    }

    return { ok: false, error: 'Unknown puzzle.' };
  },
  hints: [
    {
      puzzleId: 'crew_log',
      title: 'Unlock Crew Log Terminal',
      getHints: () => [
        'Search the Cryo Pod, Solar Monitor, and Tool Locker for the Crew Keycard.',
        'Select the Crew Keycard in your inventory and tap the Crew Log Terminal.',
        'Using the Crew Keycard unlocks the O2 Gauge targets.',
      ],
    },
    {
      puzzleId: 'o2_gauges',
      title: 'Oxygen Gauges',
      getHints: (data) => [
        'Unlock the Crew Log Terminal to read the 3 O2 tank levels.',
        `Set the 3 tanks to ${(data.o2Target as number[]).join(' - ')}.`,
        `Exact O2 levels: ${(data.o2Target as number[]).join(', ')}.`,
      ],
    },
    {
      puzzleId: 'station_fuses',
      title: 'Power Fuses Rack',
      getHints: (data) => [
        'Check the Star Map Viewport for the constellation color order.',
        `The first fuse color is ${(data.fuseOrder[0] as string).toUpperCase()}.`,
        `Exact fuse order: ${(data.fuseOrder as string[]).map((c) => c.toUpperCase()).join(' → ')}.`,
      ],
    },
    {
      puzzleId: 'airlock_code',
      title: 'Airlock Override Code',
      getHints: (data) => [
        'Combine [Star Sector] [O2 Sum mod 10] [Fuse Digit] [(Sum) mod 10].',
        `Digits: Sector=${data.starSector}, O2=${data.o2SumMod10}, Fuse=${data.fuseDigit}, Check=${data.checkDigit}.`,
        `The exact 4-digit Airlock code is ${data.airlockCode}.`,
      ],
    },
  ],
};
