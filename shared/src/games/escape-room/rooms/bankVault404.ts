import type { RoomConfig } from '../types.ts';
import { mulberry32, pick, randInt } from '../utils/prng.ts';

const BLUEPRINT_SPOT_LABELS: Record<string, string> = {
  blueprint: 'Architect Drafting Table (East wall)',
  'security-desk': 'Security Desk (North wall)',
  'guard-locker': 'Guard Locker (South wall)',
  'filing-cabinet': 'Steel Filing Cabinet (South wall)',
};

const ANGLE_LABELS: Record<number, string> = {
  1: '45°',
  2: '90°',
  3: '135°',
};

export const bankVault404Room: RoomConfig = {
  id: 'bank-vault-404',
  title: 'Bank Vault 404',
  subtitle:
    'Locate the hidden vault blueprint, realign the optical laser grid, bypass the alarm lockdown, and spin open the titanium vault door.',
  difficulty: 'Medium',
  estimatedTime: '8–12 min',
  themeColor: '#0f766e',
  accentHex: '#14b8a6',
  puzzleSteps: ['laser_grid', 'alarm_bypass', 'vault_code'],
  finalPuzzleId: 'vault_code',
  hotspots: [
    // NORTH WALL (0..600)
    {
      id: 'cctv-monitor',
      label: 'CCTV Security Monitor',
      wall: 'N',
      x: 56,
      y: 78,
      width: 144,
      height: 102,
      widget: 'info',
    },
    {
      id: 'security-desk',
      label: 'Security Desk',
      wall: 'N',
      x: 36,
      y: 184,
      width: 184,
      height: 76,
      widget: 'collect',
    },
    {
      id: 'laser-grid',
      label: 'Laser Mirror Grid',
      wall: 'N',
      x: 304,
      y: 48,
      width: 244,
      height: 194,
      widget: 'laser-grid',
      puzzleId: 'laser_grid',
    },

    // EAST WALL (600..1200)
    {
      id: 'deposit-box',
      label: 'Safety Deposit Boxes',
      wall: 'E',
      x: 44,
      y: 46,
      width: 266,
      height: 200,
      widget: 'collect',
      requiresSolved: ['laser_grid'],
      lockedMessage:
        'An active crimson laser curtain seals the safety deposit wall. Disarm the Laser Mirror Grid on the North wall first.',
    },
    {
      id: 'blueprint',
      label: 'Architect Drafting Table',
      wall: 'E',
      x: 348,
      y: 128,
      width: 204,
      height: 132,
      widget: 'collect',
    },

    // SOUTH WALL (1200..1800)
    {
      id: 'guard-locker',
      label: 'Guard Locker',
      wall: 'S',
      x: 46,
      y: 52,
      width: 132,
      height: 204,
      widget: 'collect',
    },
    {
      id: 'alarm-panel',
      label: 'Lockdown Alarm Panel',
      wall: 'S',
      x: 224,
      y: 78,
      width: 146,
      height: 124,
      widget: 'item-target',
      requiredItem: 'vault-keycard',
      puzzleId: 'alarm_bypass',
      requiresSolved: ['laser_grid'],
      lockedMessage:
        'Alarm console is in laser-trip lockdown. Disarm the North Laser Mirror Grid first.',
      itemPrompt: {
        lockedText:
          'Lockdown override requires a magnetic Vault Keycard. Check the ajar Safety Deposit Box once the laser curtain drops.',
        actionLabel: 'Swipe Vault Override Keycard',
      },
    },
    {
      id: 'filing-cabinet',
      label: 'Steel Filing Cabinet',
      wall: 'S',
      x: 416,
      y: 88,
      width: 136,
      height: 168,
      widget: 'collect',
    },

    // WEST WALL (1800..2400)
    {
      id: 'bullion-cart',
      label: 'Gold Bullion Cart',
      wall: 'W',
      x: 32,
      y: 134,
      width: 112,
      height: 126,
      widget: 'decoy',
      flavorText:
        'Twelve stamped 24-karat gold bars sit sealed under bulletproof polycarbonate—far too heavy to budge.',
    },
    {
      id: 'vault-wheel',
      label: 'Titanium Vault Wheel',
      wall: 'W',
      x: 176,
      y: 36,
      width: 368,
      height: 218,
      widget: 'vault-wheel',
      puzzleId: 'vault_code',
      requiresSolved: ['alarm_bypass'],
      lockedMessage:
        'Hydraulic deadbolts are locked down by the South Alarm Panel. Swipe the Vault Override Keycard there first.',
    },
  ],
  items: {
    'vault-blueprint': {
      id: 'vault-blueprint',
      name: 'Vault Blueprint',
      description:
        'Architectural optical schematic listing the 3 exact Laser Mirror angles.',
      icon: 'vault-blueprint',
    },
    'vault-keycard': {
      id: 'vault-keycard',
      name: 'Vault Override Keycard',
      description:
        'Recovered from the ajar Safety Deposit Box. Swipes at the South Alarm Panel to release vault deadbolts.',
      icon: 'vault-keycard',
    },
  },
  generatePuzzleData: (seed: number) => {
    const rng = mulberry32(seed);
    const camSector = randInt(rng, 1, 8);
    const boxDigit = randInt(rng, 1, 8);
    const targetMirrors = [randInt(rng, 1, 3), randInt(rng, 1, 3), randInt(rng, 1, 3)];
    const laserSumMod10 = (targetMirrors[0] + targetMirrors[1] + targetMirrors[2]) % 10;
    const checkDigit = (camSector + boxDigit + laserSumMod10) % 10;
    const vaultCode = `${camSector}${boxDigit}${laserSumMod10}${checkDigit}`;

    const blueprintSpots = [
      'blueprint',
      'security-desk',
      'guard-locker',
      'filing-cabinet',
    ] as const;
    const blueprintLocation = pick(rng, blueprintSpots);

    return {
      camSector,
      boxDigit,
      targetMirrors,
      laserSumMod10,
      checkDigit,
      vaultCode,
      blueprintLocation,
    };
  },
  validateCollect: (itemId, hotspotId, state) => {
    if (itemId === 'vault-blueprint') {
      if (hotspotId !== state.puzzleData.blueprintLocation) {
        return { ok: false, error: 'No blueprint is hidden here.' };
      }
      return {
        ok: true,
        message:
          'Collected Vault Blueprint! Check the mirror angle markings for the North Laser Grid.',
      };
    }

    if (itemId === 'vault-keycard') {
      if (hotspotId !== 'deposit-box') {
        return { ok: false, error: 'Nothing to collect here.' };
      }
      if (!state.solvedPuzzles.includes('laser_grid')) {
        return {
          ok: false,
          error: 'Disarm the Laser Mirror Grid before reaching into the deposit boxes.',
        };
      }
      return {
        ok: true,
        message: `Retrieved Vault Override Keycard from Safety Deposit Box #${state.puzzleData.boxDigit}!`,
      };
    }

    return { ok: false, error: 'Unknown item.' };
  },
  validateUseItem: (itemId, targetHotspotId, state) => {
    if (itemId === 'vault-keycard' && targetHotspotId === 'alarm-panel') {
      if (!state.solvedPuzzles.includes('laser_grid')) {
        return {
          ok: false,
          error: 'Disarm the Laser Mirror Grid before bypassing the alarm panel.',
        };
      }
      return {
        ok: true,
        solvePuzzleId: 'alarm_bypass',
        unlockHotspot: 'alarm-panel',
        message:
          'Lockdown bypassed! Vault deadbolts released and combination formula displayed on the Alarm Panel.',
      };
    }

    return { ok: false, error: 'That item does not work here.' };
  },
  validatePuzzle: (puzzleId, answer, state) => {
    const data = state.puzzleData;

    if (puzzleId === 'laser_grid') {
      const mirrors = Array.isArray(answer) ? answer : [];
      const expected = data.targetMirrors as number[];
      if (mirrors.length === 3 && mirrors.every((m, idx) => Number(m) === expected[idx])) {
        return {
          ok: true,
          unlockHotspot: 'laser-grid',
          message: `Lasers disarmed! Mirror sum mod 10 = ${data.laserSumMod10}. Safety Deposit Boxes unlocked!`,
        };
      }
      return {
        ok: false,
        error: 'Optical beam tripped the fault sensor — check the Vault Blueprint angles.',
      };
    }

    if (puzzleId === 'vault_code') {
      if (!state.solvedPuzzles.includes('alarm_bypass')) {
        return {
          ok: false,
          error: 'Bypass the South Lockdown Alarm Panel with the Vault Keycard first.',
        };
      }
      const code = String(answer ?? '').trim();
      if (code === data.vaultCode) {
        return {
          ok: true,
          unlockHotspot: 'vault-wheel',
          message:
            'Clunk! The massive titanium vault wheel spins open — you escaped Bank Vault 404!',
        };
      }
      return {
        ok: false,
        error: 'Deadbolts held firm — incorrect 4-digit vault combination.',
      };
    }

    return { ok: false, error: 'Unknown puzzle.' };
  },
  hints: [
    {
      puzzleId: 'laser_grid',
      title: '1. Find Blueprint & Disarm Laser Grid',
      getHints: (data) => [
        'Search the Security Desk, Drafting Table, Guard Locker, and Filing Cabinet for the rolled cyan Vault Blueprint.',
        `The Vault Blueprint is at the ${BLUEPRINT_SPOT_LABELS[data.blueprintLocation] ?? 'vault furniture'}. Match its 3 mirror angles on the North Laser Grid.`,
        `Set the 3 mirrors to ${(data.targetMirrors as number[]).map((m) => `${m} (${ANGLE_LABELS[m]})`).join(' — ')} (Sum mod 10 = ${data.laserSumMod10}).`,
      ],
    },
    {
      puzzleId: 'alarm_bypass',
      title: '2. Bypass the Lockdown Alarm Panel',
      getHints: (data) => [
        'Once the lasers drop, inspect the East Safety Deposit Boxes to reach the slightly ajar box shown on CAM-04.',
        `Collect the Vault Override Keycard from Safety Deposit Box #${data.boxDigit}, then swipe it at the Lockdown Alarm Panel on the South wall.`,
        `Grab the keycard from Box #${data.boxDigit} and use it on the South Alarm Panel to unlock the Titanium Vault Wheel.`,
      ],
    },
    {
      puzzleId: 'vault_code',
      title: '3. Crack the Titanium Vault Wheel',
      getHints: (data) => [
        'Formula on the Alarm Panel: [CCTV Sector] [Deposit Box #] [Laser Sum mod 10] [(Sum) mod 10].',
        `Digits: CCTV Sector = ${data.camSector}, Deposit Box = #${data.boxDigit}, Laser Sum mod 10 = ${data.laserSumMod10}, Check = (${data.camSector} + ${data.boxDigit} + ${data.laserSumMod10}) mod 10 = ${data.checkDigit}.`,
        `Spin the Titanium Vault Wheel to ${data.vaultCode}.`,
      ],
    },
  ],
};
