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

export const midnightStudyRoom: RoomConfig = {
  id: 'midnight-study',
  title: 'The Midnight Study',
  subtitle: 'A quiet Victorian study hides a 4-digit floor safe behind UV ink and ciphers.',
  difficulty: 'Easy',
  estimatedTime: '5–8 min',
  themeColor: '#6366f1',
  finalPuzzleId: 'safe_code',
  hotspots: [
    {
      id: 'wall-clock',
      label: 'Wall Clock',
      wall: 'N',
      x: 110,
      y: 48,
      width: 110,
      height: 110,
      widget: 'info',
    },
    {
      id: 'painting',
      label: 'Framed Painting',
      wall: 'N',
      x: 280,
      y: 48,
      width: 210,
      height: 130,
      widget: 'item-target',
      requiredItem: 'uv-flashlight',
      puzzleId: 'uv_painting',
    },
    {
      id: 'bookshelf',
      label: 'Bookshelf',
      wall: 'E',
      x: 190,
      y: 38,
      width: 220,
      height: 220,
      widget: 'info',
    },
    {
      id: 'uv-table',
      label: 'Side Table (UV Light)',
      wall: 'S',
      x: 80,
      y: 165,
      width: 140,
      height: 120,
      widget: 'collect',
    },
    {
      id: 'desk-drawer',
      label: 'Desk Drawer',
      wall: 'S',
      x: 290,
      y: 155,
      width: 210,
      height: 130,
      widget: 'collect',
    },
    {
      id: 'floor-safe',
      label: 'Floor Safe',
      wall: 'W',
      x: 210,
      y: 135,
      width: 180,
      height: 130,
      widget: 'keypad-4',
      puzzleId: 'safe_code',
    },
    {
      id: 'armchair',
      label: 'Leather Armchair',
      wall: 'E',
      x: 430,
      y: 155,
      width: 110,
      height: 110,
      widget: 'collect',
    },
    {
      id: 'globe',
      label: 'Antique Globe',
      wall: 'E',
      x: 55,
      y: 145,
      width: 85,
      height: 115,
      widget: 'collect',
    },
    {
      id: 'lamp',
      label: 'Brass Floor Lamp',
      wall: 'W',
      x: 70,
      y: 75,
      width: 70,
      height: 185,
      widget: 'collect',
    },
    {
      id: 'fireplace',
      label: 'Stone Fireplace',
      wall: 'W',
      x: 420,
      y: 115,
      width: 135,
      height: 145,
      widget: 'collect',
    },
  ],
  items: {
    'uv-flashlight': {
      id: 'uv-flashlight',
      name: 'UV Flashlight',
      description: 'Reveals hidden ultraviolet ink on surfaces.',
      icon: 'uv-light',
    },
    'cipher-note': {
      id: 'cipher-note',
      name: 'Cipher Note',
      description: 'Formula: [Clock Hour] [Crimson Books] [UV Roman] [(Sum) mod 10]',
      icon: 'cipher-note',
    },
  },
  generatePuzzleData: (seed: number) => {
    const rand = mulberry32(seed);
    const clockHour = Math.floor(rand() * 9) + 1; // 1..9
    const crimsonBooks = Math.floor(rand() * 7) + 2; // 2..8
    const romanValue = Math.floor(rand() * 9) + 1; // 1..9
    const checkDigit = (clockHour + crimsonBooks + romanValue) % 10;
    const safeCode = `${clockHour}${crimsonBooks}${romanValue}${checkDigit}`;

    const uvSpots = ['uv-table', 'armchair', 'globe', 'lamp'];
    const uvLocation = uvSpots[Math.floor(rand() * uvSpots.length)];
    const cipherSpots = ['desk-drawer', 'fireplace'];
    const cipherLocation = cipherSpots[Math.floor(rand() * cipherSpots.length)];

    return {
      clockHour,
      crimsonBooks,
      totalBooks: 12,
      romanValue,
      romanNumeral: ROMAN_MAP[romanValue],
      checkDigit,
      safeCode,
      uvLocation,
      cipherLocation,
    };
  },
  validatePuzzle: (puzzleId, answer, state) => {
    if (puzzleId === 'safe_code') {
      const code = String(answer ?? '').trim();
      if (code === state.puzzleData.safeCode) {
        return {
          ok: true,
          message: 'Click! The floor safe swings open — you escaped The Midnight Study!',
        };
      }
      return { ok: false, error: 'Incorrect 4-digit safe code.' };
    }
    return { ok: false, error: 'Unknown puzzle.' };
  },
  hints: [
    {
      puzzleId: 'uv_painting',
      title: 'Reveal the Painting Clue',
      getHints: (data) => [
        'Look around the room for a tool on the side table that reveals hidden ink.',
        'Collect the UV Flashlight from the Side Table, select it in your inventory, and tap the Framed Painting.',
        `Shining the UV Flashlight on the painting reveals the Roman numeral ${data.romanNumeral} (${data.romanValue}).`,
      ],
    },
    {
      puzzleId: 'safe_code',
      title: 'Floor Safe 4-Digit Code',
      getHints: (data) => [
        'Check the Desk Drawer for the Cipher Note, then gather numbers from the Clock, Bookshelf, and Painting.',
        `Combine: Clock Hour (${data.clockHour}), Crimson Books (${data.crimsonBooks}), Painting Roman (${data.romanValue}), and (Sum) mod 10.`,
        `The exact 4-digit Floor Safe code is ${data.safeCode}.`,
      ],
    },
  ],
};
