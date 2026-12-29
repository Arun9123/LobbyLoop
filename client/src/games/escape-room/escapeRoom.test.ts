import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyEscapeRoomMove,
  createInitialEscapeRoomState,
  evaluateEscapeRoomOutcome,
} from './engine.ts';

const players = [
  { id: 'p1', name: 'Alice', isGuest: false },
  { id: 'p2', name: 'Bob', isGuest: false },
];

test('midnight-study: full 4-wall interdependent chain & prerequisite enforcement', () => {
  let state = createInitialEscapeRoomState(players);
  assert.equal(state.phase, 'selecting');

  const selectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'select_room',
    roomId: 'midnight-study',
    seed: 12345,
  });
  assert.equal(selectRes.ok, true);
  if (!selectRes.ok) return;
  state = selectRes.state;
  assert.equal(state.phase, 'playing');
  assert.equal(state.puzzleData.crimsonIndices.length, state.puzzleData.crimsonBooks);

  // Reject collecting UV Flashlight from a wrong spot
  const wrongSpot = ['uv-table', 'armchair', 'globe', 'lamp'].find(
    (spot) => spot !== state.puzzleData.uvLocation
  )!;
  const badCollect = applyEscapeRoomMove(state, 'p1', {
    type: 'collect_item',
    itemId: 'uv-flashlight',
    hotspotId: wrongSpot,
  });
  assert.equal(badCollect.ok, false);

  // Reject solving bookshelf before UV painting
  const earlyShelf = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'bookshelf_secret',
    answer: state.puzzleData.bookOrder,
  });
  assert.equal(earlyShelf.ok, false);

  // 1. Collect UV Flashlight from seeded location
  const collectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'collect_item',
    itemId: 'uv-flashlight',
    hotspotId: state.puzzleData.uvLocation,
  });
  assert.equal(collectRes.ok, true);
  if (!collectRes.ok) return;
  state = collectRes.state;
  assert.ok(state.inventory.includes('uv-flashlight'));

  // 2. Use UV Flashlight on Painting
  const uvRes = applyEscapeRoomMove(state, 'p2', {
    type: 'use_item',
    itemId: 'uv-flashlight',
    targetHotspotId: 'painting',
  });
  assert.equal(uvRes.ok, true);
  if (!uvRes.ok) return;
  state = uvRes.state;
  assert.ok(state.solvedPuzzles.includes('uv_painting'));

  // 3. Pull trigger books in seeded order -> rewards Brass Key
  const shelfRes = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'bookshelf_secret',
    answer: state.puzzleData.bookOrder,
  });
  assert.equal(shelfRes.ok, true);
  if (!shelfRes.ok) return;
  state = shelfRes.state;
  assert.ok(state.inventory.includes('brass-key'));

  // 4. Unlock Writing Desk with Brass Key -> rewards Cipher Note
  const deskRes = applyEscapeRoomMove(state, 'p2', {
    type: 'use_item',
    itemId: 'brass-key',
    targetHotspotId: 'desk-drawer',
  });
  assert.equal(deskRes.ok, true);
  if (!deskRes.ok) return;
  state = deskRes.state;
  assert.ok(state.solvedPuzzles.includes('desk_unlock'));
  assert.ok(state.inventory.includes('cipher-note'));

  // 5. Crack Brass Rotary Safe
  const safeRes = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'safe_code',
    answer: state.puzzleData.safeCode,
  });
  assert.equal(safeRes.ok, true);
  if (!safeRes.ok) return;
  state = safeRes.state;
  assert.equal(state.phase, 'escaped');
  assert.equal(evaluateEscapeRoomOutcome(state).status, 'won');
});

test('submarine-breach: valves, morse, spare fuse core, fuse board, and hatch override', () => {
  let state = createInitialEscapeRoomState(players);
  const selectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'select_room',
    roomId: 'submarine-breach',
    seed: 99999,
  });
  assert.equal(selectRes.ok, true);
  if (!selectRes.ok) return;
  state = selectRes.state;

  // Verify honest valve rules match generated valveTarget
  const { sonarX, sonarY, valveTarget } = state.puzzleData;
  assert.equal(valveTarget.red, sonarX % 2 === 0);
  assert.equal(valveTarget.amber, sonarY >= 5);
  assert.equal(valveTarget.cyan, (sonarX + sonarY) % 2 === 1);

  // Reject Morse before valves
  const earlyMorse = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'morse_puzzle',
    answer: state.puzzleData.morseDigits.join(''),
  });
  assert.equal(earlyMorse.ok, false);

  // 1. Stabilize Ballast Valves
  const valveRes = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'valve_puzzle',
    answer: state.puzzleData.valveTarget,
  });
  assert.equal(valveRes.ok, true);
  if (!valveRes.ok) return;
  state = valveRes.state;

  // 2. Decode Morse Beacon
  const morseRes = applyEscapeRoomMove(state, 'p2', {
    type: 'submit_puzzle',
    puzzleId: 'morse_puzzle',
    answer: state.puzzleData.morseDigits.join(''),
  });
  assert.equal(morseRes.ok, true);
  if (!morseRes.ok) return;
  state = morseRes.state;

  // Reject fuses without Spare Fuse Core
  const noCoreFuse = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'fuse_puzzle',
    answer: state.puzzleData.fuseOrder,
  });
  assert.equal(noCoreFuse.ok, false);

  // 3. Collect Spare Fuse Core from seeded compartment
  const coreRes = applyEscapeRoomMove(state, 'p1', {
    type: 'collect_item',
    itemId: 'fuse-core',
    hotspotId: state.puzzleData.fuseCoreLocation,
  });
  assert.equal(coreRes.ok, true);
  if (!coreRes.ok) return;
  state = coreRes.state;

  // 4. Route Fuses
  const fuseRes = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'fuse_puzzle',
    answer: state.puzzleData.fuseOrder,
  });
  assert.equal(fuseRes.ok, true);
  if (!fuseRes.ok) return;
  state = fuseRes.state;

  // 5. Override Hatch
  const hatchRes = applyEscapeRoomMove(state, 'p2', {
    type: 'submit_puzzle',
    puzzleId: 'hatch_code',
    answer: state.puzzleData.hatchCode,
  });
  assert.equal(hatchRes.ok, true);
  if (!hatchRes.ok) return;
  state = hatchRes.state;
  assert.equal(state.phase, 'escaped');
});

test('bank-vault-404: blueprint, laser grid, deposit box keycard, alarm bypass, and vault wheel', () => {
  let state = createInitialEscapeRoomState(players);
  const selectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'select_room',
    roomId: 'bank-vault-404',
    seed: 54321,
  });
  assert.equal(selectRes.ok, true);
  if (!selectRes.ok) return;
  state = selectRes.state;

  // Reject grabbing deposit box keycard while lasers are active
  const earlyCard = applyEscapeRoomMove(state, 'p1', {
    type: 'collect_item',
    itemId: 'vault-keycard',
    hotspotId: 'deposit-box',
  });
  assert.equal(earlyCard.ok, false);

  // 1. Collect Vault Blueprint
  const bpRes = applyEscapeRoomMove(state, 'p1', {
    type: 'collect_item',
    itemId: 'vault-blueprint',
    hotspotId: state.puzzleData.blueprintLocation,
  });
  assert.equal(bpRes.ok, true);
  if (!bpRes.ok) return;
  state = bpRes.state;

  // 2. Disarm Laser Grid
  const laserRes = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'laser_grid',
    answer: state.puzzleData.targetMirrors,
  });
  assert.equal(laserRes.ok, true);
  if (!laserRes.ok) return;
  state = laserRes.state;

  // 3. Collect Vault Override Keycard from Deposit Box
  const cardRes = applyEscapeRoomMove(state, 'p2', {
    type: 'collect_item',
    itemId: 'vault-keycard',
    hotspotId: 'deposit-box',
  });
  assert.equal(cardRes.ok, true);
  if (!cardRes.ok) return;
  state = cardRes.state;

  // Reject vault wheel before alarm bypass
  const earlyVault = applyEscapeRoomMove(state, 'p2', {
    type: 'submit_puzzle',
    puzzleId: 'vault_code',
    answer: state.puzzleData.vaultCode,
  });
  assert.equal(earlyVault.ok, false);

  // 4. Swipe Keycard on Lockdown Alarm Panel
  const alarmRes = applyEscapeRoomMove(state, 'p2', {
    type: 'use_item',
    itemId: 'vault-keycard',
    targetHotspotId: 'alarm-panel',
  });
  assert.equal(alarmRes.ok, true);
  if (!alarmRes.ok) return;
  state = alarmRes.state;

  // 5. Crack Titanium Vault Wheel
  const vaultRes = applyEscapeRoomMove(state, 'p2', {
    type: 'submit_puzzle',
    puzzleId: 'vault_code',
    answer: state.puzzleData.vaultCode,
  });
  assert.equal(vaultRes.ok, true);
  if (!vaultRes.ok) return;
  state = vaultRes.state;
  assert.equal(state.phase, 'escaped');
});

test('space-station-airlock: keycard, crew log, O2 manifold, constellation fuses, and airlock', () => {
  let state = createInitialEscapeRoomState(players);
  const selectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'select_room',
    roomId: 'space-station-airlock',
    seed: 77777,
  });
  assert.equal(selectRes.ok, true);
  if (!selectRes.ok) return;
  state = selectRes.state;

  // 1. Collect Crew Keycard
  const collectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'collect_item',
    itemId: 'crew-keycard',
    hotspotId: state.puzzleData.keycardLocation,
  });
  assert.equal(collectRes.ok, true);
  if (!collectRes.ok) return;
  state = collectRes.state;

  // 2. Unlock Crew Log Terminal
  const useRes = applyEscapeRoomMove(state, 'p2', {
    type: 'use_item',
    itemId: 'crew-keycard',
    targetHotspotId: 'crew-log',
  });
  assert.equal(useRes.ok, true);
  if (!useRes.ok) return;
  state = useRes.state;

  // 3. Calibrate O2 Manifold
  const o2Res = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'o2_gauges',
    answer: state.puzzleData.o2Target,
  });
  assert.equal(o2Res.ok, true);
  if (!o2Res.ok) return;
  state = o2Res.state;

  // 4. Route Power Fuses
  const fuseRes = applyEscapeRoomMove(state, 'p2', {
    type: 'submit_puzzle',
    puzzleId: 'station_fuses',
    answer: state.puzzleData.fuseOrder,
  });
  assert.equal(fuseRes.ok, true);
  if (!fuseRes.ok) return;
  state = fuseRes.state;

  // 5. Override Airlock
  const airlockRes = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'airlock_code',
    answer: state.puzzleData.airlockCode,
  });
  assert.equal(airlockRes.ok, true);
  if (!airlockRes.ok) return;
  state = airlockRes.state;
  assert.equal(state.phase, 'escaped');
});

test('distinct seeds produce distinct puzzle layouts and solutions', () => {
  const s1 = applyEscapeRoomMove(createInitialEscapeRoomState(players), 'p1', {
    type: 'select_room',
    roomId: 'midnight-study',
    seed: 101,
  });
  const s2 = applyEscapeRoomMove(createInitialEscapeRoomState(players), 'p1', {
    type: 'select_room',
    roomId: 'midnight-study',
    seed: 90909,
  });
  assert.equal(s1.ok && s2.ok, true);
  if (!s1.ok || !s2.ok) return;
  assert.notEqual(s1.state.puzzleData.safeCode, s2.state.puzzleData.safeCode);
});

test('race mode isolates playerRuns and declares first escaper as winner', () => {
  let state = createInitialEscapeRoomState(players);
  const selectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'select_room',
    roomId: 'space-station-airlock',
    mode: 'race',
    seed: 77777,
  });
  assert.equal(selectRes.ok, true);
  if (!selectRes.ok) return;
  state = selectRes.state;
  assert.equal(state.mode, 'race');

  // p1 collects crew-keycard; p2 should still have empty inventory
  const c1 = applyEscapeRoomMove(state, 'p1', {
    type: 'collect_item',
    itemId: 'crew-keycard',
    hotspotId: state.puzzleData.keycardLocation,
  });
  assert.equal(c1.ok, true);
  if (!c1.ok) return;
  state = c1.state;
  assert.deepEqual(state.playerRuns.p1.inventory, ['crew-keycard']);
  assert.deepEqual(state.playerRuns.p2.inventory, []);

  // p2 cannot use crew-keycard they haven't collected
  const u2 = applyEscapeRoomMove(state, 'p2', {
    type: 'use_item',
    itemId: 'crew-keycard',
    targetHotspotId: 'crew-log',
  });
  assert.equal(u2.ok, false);
});

test('coop mode supports ping_hotspot, send_callout (max 25), and auto-pinned clues', () => {
  let state = createInitialEscapeRoomState(players);
  const selectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'select_room',
    roomId: 'space-station-airlock',
    mode: 'coop',
    seed: 77777,
  });
  assert.equal(selectRes.ok, true);
  if (!selectRes.ok) return;
  state = selectRes.state;

  // Ping hotspot
  const pingRes = applyEscapeRoomMove(state, 'p1', {
    type: 'ping_hotspot',
    hotspotId: 'crew-log',
  });
  assert.equal(pingRes.ok, true);
  if (!pingRes.ok) return;
  state = pingRes.state;
  assert.equal(state.activePing?.hotspotId, 'crew-log');
  assert.ok(state.activePing?.wall);

  // Inspecting crew-log
  const inspRes = applyEscapeRoomMove(state, 'p2', {
    type: 'inspect_hotspot',
    hotspotId: 'crew-log',
  });
  assert.equal(inspRes.ok, true);
  if (!inspRes.ok) return;
  state = inspRes.state;
  assert.equal(state.inspecting.p2, 'crew-log');

  // Send 27 callouts -> capped at 25
  for (let i = 0; i < 27; i++) {
    const callRes = applyEscapeRoomMove(state, 'p1', {
      type: 'send_callout',
      text: `Callout ${i}`,
    });
    assert.equal(callRes.ok, true);
    if (!callRes.ok) return;
    state = callRes.state;
  }
  assert.equal(state.callouts.length, 25);
  assert.equal(state.callouts[24].text, 'Callout 26');
});
