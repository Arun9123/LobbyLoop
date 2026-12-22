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

test('midnight-study: full randomized flow from selection to escape', () => {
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

  // Collect UV Flashlight
  const collectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'collect_item',
    itemId: 'uv-flashlight',
    hotspotId: 'uv-table',
  });
  assert.equal(collectRes.ok, true);
  if (!collectRes.ok) return;
  state = collectRes.state;
  assert.ok(state.inventory.includes('uv-flashlight'));

  // Use UV Flashlight on Painting
  const useRes = applyEscapeRoomMove(state, 'p2', {
    type: 'use_item',
    itemId: 'uv-flashlight',
    targetHotspotId: 'painting',
  });
  assert.equal(useRes.ok, true);
  if (!useRes.ok) return;
  state = useRes.state;
  assert.ok(state.solvedPuzzles.includes('uv_painting'));

  // Submit Safe Code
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

test('submarine-breach: valves, morse, fuses, and hatch override', () => {
  let state = createInitialEscapeRoomState(players);
  const selectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'select_room',
    roomId: 'submarine-breach',
    seed: 99999,
  });
  assert.equal(selectRes.ok, true);
  if (!selectRes.ok) return;
  state = selectRes.state;

  const valveRes = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'valve_puzzle',
    answer: state.puzzleData.valveTarget,
  });
  assert.equal(valveRes.ok, true);
  if (!valveRes.ok) return;
  state = valveRes.state;

  const morseRes = applyEscapeRoomMove(state, 'p2', {
    type: 'submit_puzzle',
    puzzleId: 'morse_puzzle',
    answer: state.puzzleData.morseDigits.join(''),
  });
  assert.equal(morseRes.ok, true);
  if (!morseRes.ok) return;
  state = morseRes.state;

  const fuseRes = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'fuse_puzzle',
    answer: state.puzzleData.fuseOrder,
  });
  assert.equal(fuseRes.ok, true);
  if (!fuseRes.ok) return;
  state = fuseRes.state;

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

test('bank-vault-404: laser grid and vault wheel combination', () => {
  let state = createInitialEscapeRoomState(players);
  const selectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'select_room',
    roomId: 'bank-vault-404',
    seed: 54321,
  });
  assert.equal(selectRes.ok, true);
  if (!selectRes.ok) return;
  state = selectRes.state;

  const laserRes = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'laser_grid',
    answer: state.puzzleData.targetMirrors,
  });
  assert.equal(laserRes.ok, true);
  if (!laserRes.ok) return;
  state = laserRes.state;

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

test('space-station-airlock: interdependent chain from keycard to airlock', () => {
  let state = createInitialEscapeRoomState(players);
  const selectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'select_room',
    roomId: 'space-station-airlock',
    seed: 77777,
  });
  assert.equal(selectRes.ok, true);
  if (!selectRes.ok) return;
  state = selectRes.state;

  const collectRes = applyEscapeRoomMove(state, 'p1', {
    type: 'collect_item',
    itemId: 'crew-keycard',
    hotspotId: state.puzzleData.keycardLocation,
  });
  assert.equal(collectRes.ok, true);
  if (!collectRes.ok) return;
  state = collectRes.state;

  const useRes = applyEscapeRoomMove(state, 'p2', {
    type: 'use_item',
    itemId: 'crew-keycard',
    targetHotspotId: 'crew-log',
  });
  assert.equal(useRes.ok, true);
  if (!useRes.ok) return;
  state = useRes.state;

  const o2Res = applyEscapeRoomMove(state, 'p1', {
    type: 'submit_puzzle',
    puzzleId: 'o2_gauges',
    answer: state.puzzleData.o2Target,
  });
  assert.equal(o2Res.ok, true);
  if (!o2Res.ok) return;
  state = o2Res.state;

  const fuseRes = applyEscapeRoomMove(state, 'p2', {
    type: 'submit_puzzle',
    puzzleId: 'station_fuses',
    answer: state.puzzleData.fuseOrder,
  });
  assert.equal(fuseRes.ok, true);
  if (!fuseRes.ok) return;
  state = fuseRes.state;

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
