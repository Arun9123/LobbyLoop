import type { RoomConfig } from '../types.ts';
import { mulberry32, pick, randInt, shuffle } from '../utils/prng.ts';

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

const UV_SPOT_LABELS: Record<string, string> = {
  'uv-table': 'Mahogany Side Table (South wall)',
  armchair: 'Leather Wingback Armchair (East wall)',
  globe: 'Antique Brass Globe (East wall)',
  lamp: 'Brass Floor Lamp (West wall)',
};

export type TriggerBookColor = 'crimson' | 'emerald' | 'gold' | 'navy';

const TRIGGER_BOOK_COLORS: readonly TriggerBookColor[] = [
  'crimson',
  'emerald',
  'gold',
  'navy',
];

export const midnightStudyRoom: RoomConfig = {
  id: 'midnight-study',
  title: 'The Midnight Study',
  subtitle:
    'Unravel hidden UV ink, a secret sliding bookcase, and a brass rotary floor safe in a rain-swept Victorian study.',
  difficulty: 'Easy',
  estimatedTime: '6–10 min',
  themeColor: '#b45309',
  accentHex: '#f59e0b',
  puzzleSteps: ['uv_painting', 'bookshelf_secret', 'desk_unlock', 'safe_code'],
  finalPuzzleId: 'safe_code',
  hotspots: [
    // NORTH WALL (0..600)
    {
      id: 'rain-window',
      label: 'Arched Rain Window',
      wall: 'N',
      x: 24,
      y: 34,
      width: 108,
      height: 162,
      widget: 'decoy',
      flavorText:
        'Rain streaks the leaded panes. Moonlight glints off locked iron gates far below.',
    },
    {
      id: 'wall-clock',
      label: 'Regulator Wall Clock',
      wall: 'N',
      x: 152,
      y: 46,
      width: 100,
      height: 132,
      widget: 'info',
    },
    {
      id: 'painting',
      label: 'Framed Oil Painting',
      wall: 'N',
      x: 282,
      y: 40,
      width: 214,
      height: 142,
      widget: 'item-target',
      requiredItem: 'uv-flashlight',
      puzzleId: 'uv_painting',
      itemPrompt: {
        lockedText:
          'Under dim candlelight the alpine manor looks ordinary, though glossy varnish strokes catch the glare. Something in the room could reveal hidden ink.',
        actionLabel: 'Sweep UV Flashlight Across Canvas',
      },
    },

    // EAST WALL (600..1200)
    {
      id: 'globe',
      label: 'Antique Brass Globe',
      wall: 'E',
      x: 36,
      y: 132,
      width: 96,
      height: 132,
      widget: 'collect',
    },
    {
      id: 'bookshelf',
      label: 'Mahogany Bookcase',
      wall: 'E',
      x: 166,
      y: 30,
      width: 248,
      height: 232,
      widget: 'bookshelf-pull',
      puzzleId: 'bookshelf_secret',
    },
    {
      id: 'armchair',
      label: 'Leather Wingback Chair',
      wall: 'E',
      x: 438,
      y: 136,
      width: 130,
      height: 132,
      widget: 'collect',
    },

    // SOUTH WALL (1200..1800)
    {
      id: 'uv-table',
      label: 'Mahogany Side Table',
      wall: 'S',
      x: 44,
      y: 150,
      width: 130,
      height: 122,
      widget: 'collect',
    },
    {
      id: 'desk-drawer',
      label: 'Locked Writing Desk',
      wall: 'S',
      x: 204,
      y: 126,
      width: 224,
      height: 144,
      widget: 'item-target',
      requiredItem: 'brass-key',
      puzzleId: 'desk_unlock',
      requiresSolved: ['bookshelf_secret'],
      lockedMessage:
        'The mahogany center drawer is firmly locked with an ornate brass keyhole.',
      itemPrompt: {
        lockedText:
          'The center drawer is bolted shut with an antique brass keyhole. You will need to find its matching key.',
        actionLabel: 'Unlock Drawer with Ornate Brass Key',
      },
    },
    {
      id: 'gramophone',
      label: 'Brass Gramophone',
      wall: 'S',
      x: 454,
      y: 124,
      width: 116,
      height: 146,
      widget: 'decoy',
      flavorText:
        'A dusty vinyl nocturne rests beneath the brass needle. The crank spins freely with no hidden compartments.',
    },

    // WEST WALL (1800..2400)
    {
      id: 'lamp',
      label: 'Brass Floor Lamp',
      wall: 'W',
      x: 34,
      y: 68,
      width: 86,
      height: 198,
      widget: 'collect',
    },
    {
      id: 'floor-safe',
      label: 'Brass Rotary Safe',
      wall: 'W',
      x: 158,
      y: 128,
      width: 176,
      height: 138,
      widget: 'rotary-safe',
      puzzleId: 'safe_code',
      requiresSolved: ['desk_unlock'],
      lockedMessage:
        'The rotary dial turns, but without the Cipher Note from the locked writing desk you would only be guessing.',
    },
    {
      id: 'fireplace',
      label: 'Stone Fireplace',
      wall: 'W',
      x: 374,
      y: 90,
      width: 192,
      height: 176,
      widget: 'info',
    },
  ],
  items: {
    'uv-flashlight': {
      id: 'uv-flashlight',
      name: 'UV Flashlight',
      description:
        'Emits 365nm ultraviolet light that reveals invisible fluorescent ink.',
      icon: 'uv-light',
    },
    'brass-key': {
      id: 'brass-key',
      name: 'Ornate Brass Key',
      description:
        'Found behind the sliding bookcase. Fits a Victorian desk lock.',
      icon: 'brass-key',
    },
    'cipher-note': {
      id: 'cipher-note',
      name: 'Cipher Note',
      description:
        'Safe Formula: [Clock Hour] [Crimson Books] [UV Roman] [(Sum + Hearth Stars) mod 10]',
      icon: 'cipher-note',
    },
  },
  generatePuzzleData: (seed: number) => {
    const rng = mulberry32(seed);
    const clockHour = randInt(rng, 1, 9);
    const crimsonBooks = randInt(rng, 2, 8);
    const totalBooks = 12;
    const romanValue = randInt(rng, 1, 9);
    const hearthStars = randInt(rng, 1, 3);
    const checkDigit = (clockHour + crimsonBooks + romanValue + hearthStars) % 10;
    const safeCode = `${clockHour}${crimsonBooks}${romanValue}${checkDigit}`;

    const uvSpots = ['uv-table', 'armchair', 'globe', 'lamp'] as const;
    const uvLocation = pick(rng, uvSpots);
    const bookOrder = shuffle(rng, TRIGGER_BOOK_COLORS).slice(0, 3);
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
  },
  validateCollect: (itemId, hotspotId, state) => {
    if (itemId !== 'uv-flashlight') {
      return { ok: false, error: 'That item cannot be picked up directly.' };
    }
    if (hotspotId !== state.puzzleData.uvLocation) {
      return { ok: false, error: 'Nothing useful is hidden here.' };
    }
    return {
      ok: true,
      message: 'Collected UV Flashlight! Try sweeping it across suspect surfaces.',
    };
  },
  validateUseItem: (itemId, targetHotspotId, state) => {
    if (itemId === 'uv-flashlight' && targetHotspotId === 'painting') {
      return {
        ok: true,
        solvePuzzleId: 'uv_painting',
        unlockHotspot: 'painting',
        message: `UV light revealed Roman numeral ${state.puzzleData.romanNumeral} and a 3-book sequence on the painting!`,
      };
    }

    if (itemId === 'brass-key' && targetHotspotId === 'desk-drawer') {
      if (!state.solvedPuzzles.includes('bookshelf_secret')) {
        return {
          ok: false,
          error: 'Solve the hidden bookcase mechanism first.',
        };
      }
      return {
        ok: true,
        solvePuzzleId: 'desk_unlock',
        unlockHotspot: 'desk-drawer',
        rewardItem: 'cipher-note',
        message:
          'Unlocked the writing desk! Collected the Cipher Note with the safe formula.',
      };
    }

    return { ok: false, error: 'That item does not work here.' };
  },
  validatePuzzle: (puzzleId, answer, state) => {
    if (puzzleId === 'bookshelf_secret') {
      if (!state.solvedPuzzles.includes('uv_painting')) {
        return {
          ok: false,
          error:
            'You need a clue to know which volumes to pull. Inspect the framed painting under UV light first.',
        };
      }
      const order = Array.isArray(answer) ? answer : [];
      const expected = state.puzzleData.bookOrder as string[];
      if (
        order.length === 3 &&
        order.every((color, idx) => String(color) === expected[idx])
      ) {
        return {
          ok: true,
          rewardItem: 'brass-key',
          unlockHotspot: 'bookshelf',
          message:
            'Click! The mahogany bookcase slides ajar, revealing an Ornate Brass Key.',
        };
      }
      return {
        ok: false,
        error: 'The hidden brass latch jams—wrong book pull sequence.',
      };
    }

    if (puzzleId === 'safe_code') {
      if (!state.solvedPuzzles.includes('desk_unlock')) {
        return {
          ok: false,
          error:
            'Unlock the writing desk drawer first to obtain the safe Cipher Note.',
        };
      }
      const code = String(answer ?? '').trim();
      if (code === state.puzzleData.safeCode) {
        return {
          ok: true,
          unlockHotspot: 'floor-safe',
          message:
            'Clunk! The heavy brass floor safe swings open — you escaped The Midnight Study!',
        };
      }
      return {
        ok: false,
        error: 'The brass tumblers click back—incorrect 4-digit combination.',
      };
    }

    return { ok: false, error: 'Unknown puzzle.' };
  },
  hints: [
    {
      puzzleId: 'uv_painting',
      title: '1. Reveal the Hidden UV Ink',
      getHints: (data) => [
        'Search around the room for a glinting UV Flashlight tucked near the furniture.',
        `Check the ${UV_SPOT_LABELS[data.uvLocation] ?? 'study furniture'} for the UV Flashlight, then sweep it over the Framed Oil Painting on the North wall.`,
        `The UV Flashlight is at the ${UV_SPOT_LABELS[data.uvLocation]}. Shining it on the painting reveals Roman numeral ${data.romanNumeral} (${data.romanValue}) and book order ${(data.bookOrder as string[]).map((c) => c.toUpperCase()).join(' → ')}.`,
      ],
    },
    {
      puzzleId: 'bookshelf_secret',
      title: '2. Open the Secret Bookcase',
      getHints: (data) => [
        'The UV painting showed three colored book symbols along its lower frame.',
        'Open the Mahogany Bookcase on the East wall and pull the three embossed trigger volumes in the exact order shown under UV light.',
        `Pull the trigger volumes in order: ${(data.bookOrder as string[]).map((c) => c.toUpperCase()).join(' → ')} to claim the Ornate Brass Key.`,
      ],
    },
    {
      puzzleId: 'desk_unlock',
      title: '3. Unlock the Writing Desk',
      getHints: () => [
        'That Ornate Brass Key from the secret bookcase matches a lock on the South wall.',
        'Select the Ornate Brass Key in your inventory and use it on the Locked Writing Desk (South wall).',
        'Unlocking the desk grants the Cipher Note: [Clock Hour] [Crimson Books] [UV Roman] [(Sum + Hearth Stars) mod 10].',
      ],
    },
    {
      puzzleId: 'safe_code',
      title: '4. Crack the Brass Rotary Safe',
      getHints: (data) => [
        'Gather numbers from all 4 walls: Regulator Clock (N), Crimson Books (E), UV Painting Roman Numeral (N), and inlaid brass stars on the Fireplace mantle (W).',
        `Digits: Clock = ${data.clockHour}, Crimson Books = ${data.crimsonBooks}, UV Roman = ${data.romanValue}, Hearth Stars = ${data.hearthStars}. Check digit = (${data.clockHour} + ${data.crimsonBooks} + ${data.romanValue} + ${data.hearthStars}) mod 10 = ${data.checkDigit}.`,
        `Set the Brass Rotary Safe combination to ${data.safeCode}.`,
      ],
    },
  ],
};
