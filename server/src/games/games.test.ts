import test from 'node:test';
import assert from 'node:assert/strict';
import { ticTacToeServerGame } from './tic-tac-toe/rules.js';
import { connectFourServerGame } from './connect-four/rules.js';
import { googleFeudServerGame } from './google-feud/rules.js';
import { hexDuelsServerGame } from './hex-duels/rules.js';
import { cannonDuelsServerGame } from './cannon-duels/rules.js';
import { carromServerGame } from './carrom/rules.js';
import { chessServerGame } from './chess/rules.js';
import { getServerGame, listServerGames } from './registry.js';
import { RoomManager } from '../roomManager.js';

const p1 = { id: 'p1', name: 'SwiftFox', isGuest: true };
const p2 = { id: 'p2', name: 'BoldOwl', isGuest: true };

test('all 9 new games are registered on server and create valid initial states', () => {
  const newIds = [
    'pop-it',
    'hammer-hit',
    'memory',
    'snakes-and-ladders',
    'yatzy',
    'color-wars',
    'mancala',
    'checkers',
    'backgammon',
  ];
  const all = listServerGames();
  for (const id of newIds) {
    assert.ok(all.includes(id), `Expected server game "${id}" to be registered`);
    const mod = getServerGame(id);
    assert.ok(mod);
    const state = mod.createInitialState([p1, p2]);
    assert.ok(state);
    assert.equal(mod.evaluateOutcome(state).status, 'ongoing');
  }
});

test('tic-tac-toe detects row win and blocks moves after win', () => {
  let state = ticTacToeServerGame.createInitialState([p1, p2]);
  const moves: Array<[string, number]> = [
    ['p1', 0],
    ['p2', 3],
    ['p1', 1],
    ['p2', 4],
    ['p1', 2],
  ];

  for (const [playerId, index] of moves) {
    const res = ticTacToeServerGame.applyMove(state, playerId, { index });
    assert.equal(res.ok, true);
    if (res.ok) state = res.state;
  }

  const outcome = ticTacToeServerGame.evaluateOutcome(state);
  assert.equal(outcome.status, 'won');
  if (outcome.status === 'won') {
    assert.equal(outcome.winnerId, 'p1');
    assert.deepEqual(outcome.winningLine, [0, 1, 2]);
  }

  const afterWin = ticTacToeServerGame.applyMove(state, 'p2', { index: 5 });
  assert.equal(afterWin.ok, false);
});

test('connect-four drops discs to lowest row and detects diagonal win', () => {
  let state = connectFourServerGame.createInitialState([p1, p2]);
  // Build diagonal win for p1 at (5,0), (4,1), (3,2), (2,3)
  const sequence: Array<[string, number]> = [
    ['p1', 0], // (5,0)
    ['p2', 1], // (5,1)
    ['p1', 1], // (4,1)
    ['p2', 2], // (5,2)
    ['p1', 2], // (4,2)
    ['p2', 3], // (5,3)
    ['p1', 2], // (3,2)
    ['p2', 3], // (4,3)
    ['p1', 3], // (3,3)
    ['p2', 6], // (5,6)
    ['p1', 3], // (2,3) -> diagonal!
  ];

  for (const [playerId, col] of sequence) {
    const res = connectFourServerGame.applyMove(state, playerId, { col });
    assert.equal(res.ok, true);
    if (res.ok) state = res.state;
  }

  const outcome = connectFourServerGame.evaluateOutcome(state);
  assert.equal(outcome.status, 'won');
  if (outcome.status === 'won') {
    assert.equal(outcome.winnerId, 'p1');
    assert.equal(outcome.winningCells?.length, 4);
  }
});

test('roomManager supports create, join, reconnect via sessionId, playAgain, and backToLobby', () => {
  const manager = new RoomManager();
  const created = manager.createRoom('tic-tac-toe', p1, 'sess-1', 'sock-1');
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const code = created.room.code;
  assert.equal(code.length, 6);

  const joined = manager.joinRoom(code, p2, 'sess-2', 'sock-2');
  assert.equal(joined.ok, true);
  if (!joined.ok) return;
  assert.equal(joined.room.players.length, 2);

  const started = manager.startGame(code, 'sess-1');
  assert.equal(started.ok, true);
  if (!started.ok) return;
  assert.equal(started.room.phase, 'playing');

  // Simulate disconnect and reconnect with new socketId
  manager.handleDisconnect('sock-2');
  const reconnected = manager.reconnectRoom(code, 'sess-2', 'sock-2-new');
  assert.equal(reconnected.ok, true);
  if (!reconnected.ok) return;
  assert.equal(reconnected.room.players[1].connected, true);
  assert.equal(reconnected.room.phase, 'playing');

  const again = manager.playAgain(code, 'sess-1');
  assert.equal(again.ok, true);
  if (again.ok) {
    assert.equal(again.room.roundNumber, 2);
  }

  const back = manager.backToLobby(code, 'sess-1');
  assert.equal(back.ok, true);
  if (back.ok) {
    assert.equal(back.room.phase, 'lobby');
  }
});

test('google-feud scores top answer and handles strikes across rounds', () => {
  let state = googleFeudServerGame.createInitialState([p1, p2]);
  const topAnswer = state.currentPrompt.answers[0].text;
  const hit = googleFeudServerGame.applyMove(state, 'p1', { type: 'guess', text: topAnswer });
  assert.equal(hit.ok, true);
  if (!hit.ok) return;
  state = hit.state;
  assert.equal(state.scores.p1, 10000);
  assert.equal(state.currentPlayerId, 'p2');

  const miss = googleFeudServerGame.applyMove(state, 'p2', { type: 'guess', text: 'zzz-not-an-answer' });
  assert.equal(miss.ok, true);
  if (miss.ok) {
    assert.equal(miss.state.strikes.p2, 1);
  }
});

test('hex-duels server detects horizontal red win after pie swap', () => {
  let state = hexDuelsServerGame.createInitialState([p1, p2]);
  const r1 = hexDuelsServerGame.applyMove(state, 'p1', { type: 'place', index: 0 });
  assert.equal(r1.ok, true);
  if (!r1.ok) return;
  state = r1.state;

  // p2 swaps -> p2 is now blue, p1 is now red (Left-Right)
  const sw = hexDuelsServerGame.applyMove(state, 'p2', { type: 'swap' });
  assert.equal(sw.ok, true);
  if (!sw.ok) return;
  state = sw.state;

  for (let col = 0; col < 9; col++) {
    const m1 = hexDuelsServerGame.applyMove(state, 'p1', { type: 'place', index: 4 * 9 + col });
    assert.equal(m1.ok, true);
    if (!m1.ok) return;
    state = m1.state;
    if (col < 8) {
      const m2 = hexDuelsServerGame.applyMove(state, 'p2', { type: 'place', index: 8 * 9 + col });
      assert.equal(m2.ok, true);
      if (!m2.ok) return;
      state = m2.state;
    }
  }
  const outcome = hexDuelsServerGame.evaluateOutcome(state);
  assert.equal(outcome.status, 'won');
  if (outcome.status === 'won') {
    assert.equal(outcome.winnerId, 'p1');
  }
});

test('new turn-based games initialize and apply valid server moves', () => {
  // Cannon Duels
  const cState = cannonDuelsServerGame.createInitialState([p1, p2]);
  assert.equal(cannonDuelsServerGame.applyMove(cState, 'p1', { type: 'fire', angleDeg: 45, power: 60 }).ok, true);

  // Carrom
  const carState = carromServerGame.createInitialState([p1, p2]);
  assert.equal(
    carromServerGame.applyMove(carState, 'p1', {
      type: 'strike',
      strikerX: 100,
      angle: -Math.PI / 2,
      power: 0.8,
    }).ok,
    true
  );

  // Chess
  const chState = chessServerGame.createInitialState([p1, p2]);
  assert.equal(chessServerGame.applyMove(chState, 'p1', { from: 52, to: 36 }).ok, true);
});
