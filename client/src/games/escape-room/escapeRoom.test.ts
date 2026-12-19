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
