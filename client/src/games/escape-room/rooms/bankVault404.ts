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

export const bankVault404Room: RoomConfig = {
  id: 'bank-vault-404',
  title: 'Bank Vault 404',
  subtitle: 'Bypass the laser mirror grid, locate the hidden vault blueprint, and crack the steel vault wheel.',
  difficulty: 'Medium',
  estimatedTime: '8–12 min',
  themeColor: '#0f766e',
  finalPuzzleId: 'vault_code',
  hotspots: [
    {
      id: 'cctv-monitor',
      label: 'CCTV Monitor',
      wall: 'N',
      x: 65,
      y: 90,
      width: 125,
      height: 90,
      widget: 'info',
    },
    {
      id: 'security-desk',
      label: 'Security Desk',
      wall: 'N',
      x: 45,
      y: 185,
      width: 165,
      height: 60,
      widget: 'collect',
    },
    {
      id: 'laser-grid',
      label: 'Laser Mirror Grid',
      wall: 'N',
      x: 330,
      y: 55,
      width: 210,
      height: 175,
      widget: 'laser-grid',
      puzzleId: 'laser_grid',
    },
    {
      id: 'deposit-box',
      label: 'Safety Deposit Boxes',
      wall: 'E',
      x: 65,
      y: 50,
      width: 240,
      height: 185,
      widget: 'info',
    },
    {
      id: 'blueprint',
      label: 'Drafting Table',
      wall: 'E',
      x: 360,
      y: 145,
      width: 180,
      height: 100,
      widget: 'collect',
    },
    {
      id: 'guard-locker',
      label: 'Guard Locker',
      wall: 'S',
      x: 65,
      y: 60,
      width: 110,
      height: 180,
      widget: 'collect',
    },
    {
      id: 'alarm-panel',
      label: 'Alarm Panel',
      wall: 'S',
      x: 245,
      y: 90,
      width: 105,
      height: 90,
      widget: 'info',
    },
    {
      id: 'filing-cabinet',
      label: 'Filing Cabinet',
      wall: 'S',
      x: 415,
      y: 100,
      width: 120,
      height: 140,
      widget: 'collect',
    },
    {
      id: 'vault-wheel',
      label: 'Vault Wheel & Keypad',
      wall: 'W',
      x: 145,
      y: 38,
      width: 310,
      height: 202,
      widget: 'keypad-4',
      puzzleId: 'vault_code',
    },
  ],
  items: {
    'vault-blueprint': {
      id: 'vault-blueprint',
      name: 'Vault Blueprint',
      description: 'Shows the Laser Mirror angles and Vault Combination formula.',
      icon: 'vault-blueprint',
    },
  },
  generatePuzzleData: (seed: number) => {
    const rand = mulberry32(seed);
    const camSector = Math.floor(rand() * 8) + 1; // 1..8
    const boxDigit = Math.floor(rand() * 8) + 1; // 1..8
    const targetMirrors = [
      Math.floor(rand() * 3) + 1, // 1..3 (45°, 90°, 135°)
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
  },
  validatePuzzle: (puzzleId, answer, state) => {
    const data = state.puzzleData;
    if (puzzleId === 'laser_grid') {
      const mirrors = Array.isArray(answer) ? answer : [];
      const expected = data.targetMirrors as number[];
      if (mirrors.length === 3 && mirrors.every((m, idx) => Number(m) === expected[idx])) {
        return {
          ok: true,
          message: `Lasers disarmed! Mirror sum mod 10 = ${data.laserSumMod10}.`,
        };
      }
      return { ok: false, error: 'Laser beam misaligned. Check the Vault Blueprint.' };
    }

    if (puzzleId === 'vault_code') {
      const code = String(answer ?? '').trim();
      if (code === data.vaultCode) {
        return {
          ok: true,
          message: 'Clunk! The massive steel vault wheel spins open — you escaped Bank Vault 404!',
        };
      }
      return { ok: false, error: 'Incorrect 4-digit vault combination.' };
    }

    return { ok: false, error: 'Unknown puzzle.' };
  },
  hints: [
    {
      puzzleId: 'laser_grid',
      title: 'Laser Mirror Grid',
      getHints: (data) => [
        'Search the Security Desk, Drafting Table, Guard Locker, and Filing Cabinet to find the Vault Blueprint.',
        `The Vault Blueprint lists the 3 mirror positions (1=45°, 2=90°, 3=135°).`,
        `Exact mirror positions: ${(data.targetMirrors as number[]).join(' - ')}.`,
      ],
    },
    {
      puzzleId: 'vault_code',
      title: 'Vault Wheel 4-Digit Code',
      getHints: (data) => [
        'Combine CCTV Sector, Safety Deposit Box #, Laser Mirror Sum mod 10, and (Sum) mod 10.',
        `Digits: CCTV=${data.camSector}, Box=${data.boxDigit}, Laser=${data.laserSumMod10}, Check=${data.checkDigit}.`,
        `The exact 4-digit Vault code is ${data.vaultCode}.`,
      ],
    },
  ],
};
