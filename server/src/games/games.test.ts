import test from 'node:test';
import assert from 'node:assert/strict';
import { ticTacToeServerGame } from './tic-tac-toe/rules.js';
import { connectFourServerGame } from './connect-four/rules.js';
import { googleFeudServerGame } from './google-feud/rules.js';
import { hexDuelsServerGame } from './hex-duels/rules.js';
import { cannonDuelsServerGame } from './cannon-duels/rules.js';
import { carromServerGame } from './carrom/rules.js';
import { chessServerGame } from './chess/rules.js';
import { battleshipServerGame } from './battleship/rules.js';
import { memoryServerGame } from './memory/rules.js';
import { getServerGame, listServerGames } from './registry.js';
import { RoomManager } from '../roomManager.js';
import { PresenceManager } from '../presenceManager.js';

const p1 = { id: 'p1', name: 'SwiftFox', isGuest: true };
const p2 = { id: 'p2', name: 'BoldOwl', isGuest: true };

test('all 9 new games are registered on server and create valid initial states', () => {
  const newIds = [
    'pop-it',
    'whack-a-mole',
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

test('roomManager supports create, join, ready, reconnect, rematch voting, and guards', () => {
  const manager = new RoomManager();
  const created = manager.createRoom('tic-tac-toe', p1, 'sess-1', 'sock-1', { authUserId: 'user-1' });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const code = created.room.code;
  assert.equal(code.length, 6);

  const p2Auth = { id: 'p2', name: 'BoldOwl', isGuest: false };
  const joined = manager.joinRoom(code, p2Auth, 'sess-2', 'sock-2', 'user-2');
  assert.equal(joined.ok, true);
  if (!joined.ok) return;
  assert.equal(joined.room.players.length, 2);
  assert.equal(joined.room.players[1].ready, false);

  // Cannot start until non-host is ready
  const blockedStart = manager.startGame(code, 'sess-1');
  assert.equal(blockedStart.ok, false);

  const readied = manager.toggleReady(code, 'sess-2');
  assert.equal(readied.ok, true);
  if (readied.ok) assert.equal(readied.room.players[1].ready, true);

  const started = manager.startGame(code, 'sess-1');
  assert.equal(started.ok, true);
  if (!started.ok) return;
  assert.equal(started.room.phase, 'playing');

  // Non-host cannot yank everyone back to lobby mid-game
  const nonHostBack = manager.backToLobby(code, 'sess-2');
  assert.equal(nonHostBack.ok, false);

  // Cannot trigger rematch mid-game
  const midRematch = manager.playAgain(code, 'sess-1');
  assert.equal(midRematch.ok, false);

  // Simulate disconnect and cross-session reconnect via authenticated userId
  manager.handleDisconnect('sock-2');
  const reconnected = manager.reconnectRoom(code, 'sess-2-other-tab', 'sock-2-new', undefined, 'user-2');
  assert.equal(reconnected.ok, true);
  if (!reconnected.ok) return;
  assert.equal(reconnected.room.players[1].connected, true);
  assert.equal(reconnected.room.phase, 'playing');

  // Play to a p1 win so rematch voting unlocks
  for (const [sess, index] of [
    ['sess-1', 0],
    ['sess-2-other-tab', 3],
    ['sess-1', 1],
    ['sess-2-other-tab', 4],
    ['sess-1', 2],
  ] as const) {
    const mv = manager.makeMove(code, sess, { index });
    assert.equal(mv.ok, true);
  }

  const p1SeatId = created.room.viewerId!;
  const p2SeatId = joined.room.viewerId!;
  assert.ok(p1SeatId && p2SeatId && p1SeatId !== p2SeatId);

  // Mutual rematch voting
  const vote1 = manager.playAgain(code, 'sess-1');
  assert.equal(vote1.ok, true);
  if (vote1.ok) {
    assert.equal(vote1.started, false);
    assert.deepEqual(vote1.room.rematchVotes, [p1SeatId]);
  }

  const vote2 = manager.playAgain(code, 'sess-2-other-tab');
  assert.equal(vote2.ok, true);
  if (vote2.ok) {
    assert.equal(vote2.started, true);
    assert.equal(vote2.room.roundNumber, 2);
  }

  const back = manager.backToLobby(code, 'sess-1');
  assert.equal(back.ok, true);
  if (back.ok) {
    assert.equal(back.room.phase, 'lobby');
  }

  // Host disconnect auto-transfer in lobby
  manager.handleDisconnect('sock-1');
  const transfer = manager.tryAutoTransferHost(code);
  assert.equal(transfer.transferred, true);
  assert.equal(transfer.newHostName, 'BoldOwl');
  const recipients = manager.getRoomRecipients(code);
  assert.equal(recipients[0].state.hostId, p2SeatId);
});

test('roomManager blocks start/rematch while disconnected and transfers host in finished phase', () => {
  const manager = new RoomManager();
  const created = manager.createRoom('tic-tac-toe', p1, 'sess-1', 'sock-1');
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const code = created.room.code;
  const joined = manager.joinRoom(code, p2, 'sess-2', 'sock-2');
  assert.equal(joined.ok, true);
  if (!joined.ok) return;

  // Cannot start while p2 is disconnected
  manager.toggleReady(code, 'sess-2');
  manager.handleDisconnect('sock-2');
  const blockedStart = manager.startGame(code, 'sess-1');
  assert.equal(blockedStart.ok, false);

  // Reconnect and play to finished
  manager.reconnectRoom(code, 'sess-2', 'sock-2b');
  assert.equal(manager.startGame(code, 'sess-1').ok, true);
  for (const [sess, idx] of [
    ['sess-1', 0],
    ['sess-2', 3],
    ['sess-1', 1],
    ['sess-2', 4],
    ['sess-1', 2],
  ] as const) {
    assert.equal(manager.makeMove(code, sess, { index: idx }).ok, true);
  }

  // Host disconnects on results screen -> hostTransferDeadline set & auto-transfers
  const affected = manager.handleDisconnect('sock-1');
  assert.equal(affected[0].hostDisconnected, true);
  const transfer = manager.tryAutoTransferHost(code);
  assert.equal(transfer.transferred, true);
  assert.equal(transfer.newHostName, 'BoldOwl');

  // Cannot rematch while p1 is still disconnected
  const blockedRematch = manager.playAgain(code, 'sess-2');
  assert.equal(blockedRematch.ok, false);
});

test('double disconnect keeps remaining player host transfer deadline valid', () => {
  const manager = new RoomManager();
  const created = manager.createRoom('ludo', p1, 'sess-1', 'sock-1');
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const code = created.room.code;
  const j2 = manager.joinRoom(code, p2, 'sess-2', 'sock-2');
  assert.equal(j2.ok, true);
  if (!j2.ok) return;
  const p2SeatId = j2.room.viewerId!;
  manager.toggleReady(code, 'sess-2');
  assert.equal(manager.startGame(code, 'sess-1').ok, true);

  // Both players drop
  manager.handleDisconnect('sock-1');
  manager.handleDisconnect('sock-2');
  const snapBefore = manager.getRoomSnapshot(code)!;
  assert.equal(snapBefore.players.every((p) => !p.connected), true);

  // Timeout removes p1 -> p2 is promoted as offline host, no bogus deadline since nobody else is connected
  const out = manager.handlePlayerDisconnectTimeout(code, created.room.viewerId!);
  assert.ok(out && !out.roomDeleted);
  const snapAfter = manager.getRoomSnapshot(code)!;
  assert.equal(snapAfter.hostId, p2SeatId);
  assert.equal(snapAfter.hostDisconnectDeadline, null);
});

test('Phase 3 disconnectPolicy handles 2P technical victory, 3P Ludo elimination, and 3P->2P->1P technical victory', () => {
  const manager = new RoomManager();

  // 1. Leaving at any point in a 2P room (even after 1 move) awards silent Technical Victory (no rewards)
  const early = manager.createRoom('tic-tac-toe', p1, 'sess-e1', 'sock-e1');
  assert.equal(early.ok, true);
  if (!early.ok) return;
  const eCode = early.room.code;
  manager.joinRoom(eCode, p2, 'sess-e2', 'sock-e2');
  manager.toggleReady(eCode, 'sess-e2');
  manager.startGame(eCode, 'sess-e1');
  manager.makeMove(eCode, 'sess-e1', { index: 0 });
  const earlyLeave = manager.leaveRoom(eCode, 'sess-e2');
  assert.equal(earlyLeave.matchEndedByLeave, false);
  assert.equal(earlyLeave.matchFinishedByLeave, undefined);
  assert.equal(earlyLeave.policyNote, undefined);
  assert.equal(earlyLeave.room?.phase, 'finished');
  assert.equal(earlyLeave.room?.technicalVictory, true);
  assert.equal(earlyLeave.room?.directOpponentLeft, true);
  assert.equal(earlyLeave.room?.outcome?.status, 'won');
  assert.equal(earlyLeave.room?.players[0].score, 0);
  if (earlyLeave.room?.outcome?.status === 'won') {
    assert.equal(earlyLeave.room.outcome.winnerId, early.room.viewerId);
  }
  assert.equal(manager.playAgain(eCode, 'sess-e1').ok, false);

  // 2. 3P Ludo: 1st leaver removes from turn order (2 remain playing); 2nd leaver gives Technical Victory
  const ludo = manager.createRoom('ludo', p1, 'sess-l1', 'sock-l1');
  assert.equal(ludo.ok, true);
  if (!ludo.ok) return;
  const lCode = ludo.room.code;
  const lj2 = manager.joinRoom(lCode, p2, 'sess-l2', 'sock-l2');
  const lj3 = manager.joinRoom(lCode, { id: 'p3', name: 'CalmHare', isGuest: true }, 'sess-l3', 'sock-l3');
  assert.equal(lj2.ok && lj3.ok, true);
  if (!lj2.ok || !lj3.ok) return;
  manager.toggleReady(lCode, 'sess-l2');
  manager.toggleReady(lCode, 'sess-l3');
  manager.startGame(lCode, 'sess-l1');
  const lLeave = manager.leaveRoom(lCode, 'sess-l1');
  assert.equal(lLeave.room?.phase, 'playing');
  const lState = lLeave.room?.gameState as { players: string[]; currentPlayerId: string };
  assert.equal(lState.players.length, 2);
  assert.equal(lState.players.includes(ludo.room.viewerId!), false);
  assert.equal(lState.players.includes(lState.currentPlayerId), true);

  const lLeave2 = manager.leaveRoom(lCode, 'sess-l2');
  assert.equal(lLeave2.room?.phase, 'finished');
  assert.equal(lLeave2.room?.technicalVictory, true);
  assert.equal(lLeave2.matchFinishedByLeave, undefined);
  assert.equal(lLeave2.policyNote, undefined);
  if (lLeave2.room?.outcome?.status === 'won') {
    assert.equal(lLeave2.room.outcome.winnerId, lj3.room.viewerId);
  }
});

test('continue-policy race games remove leavers and resolve finished/locked boards', () => {
  const manager = new RoomManager();

  // Whack-A-Mole: p1 finishes while p2 leaves -> p1 wins instead of softlocking
  const wamMod = getServerGame('whack-a-mole')!;
  let wamState = wamMod.createInitialState([p1, p2]);
  const wFin = wamMod.applyMove(wamState, 'p1', { type: 'finish' });
  assert.equal(wFin.ok, true);
  if (!wFin.ok) return;
  wamState = wFin.state;
  assert.equal(wamMod.evaluateOutcome(wamState).status, 'ongoing');
  const wamAfter = wamMod.removePlayer!(wamState, 'p2');
  const wamOut = wamMod.evaluateOutcome(wamAfter);
  assert.equal(wamOut.status, 'won');
  if (wamOut.status === 'won') {
    assert.equal(wamOut.winnerId, 'p1');
  }

  // 2048: p1 is locked out, p2 leaves -> p1 wins instead of softlocking
  const g2Mod = getServerGame('2048')!;
  const g2State = g2Mod.createInitialState([p1, p2]);
  g2State.boards.p1.gameOver = true;
  g2State.boards.p1.score = 128;
  const g2After = g2Mod.removePlayer!(g2State, 'p2');
  const g2Out = g2Mod.evaluateOutcome(g2After);
  assert.equal(g2Out.status, 'won');
  if (g2Out.status === 'won') {
    assert.equal(g2Out.winnerId, 'p1');
  }

  // RoomManager leaveRoom cleans up departed player from 3P 2048 state/statuses while 2 remain
  const g2 = manager.createRoom('2048', p1, 'sess-g1', 'sock-g1');
  assert.equal(g2.ok, true);
  if (!g2.ok) return;
  const gCode = g2.room.code;
  const gj2 = manager.joinRoom(gCode, p2, 'sess-g2', 'sock-g2');
  const gj3 = manager.joinRoom(gCode, { id: 'p3', name: 'CalmHare', isGuest: true }, 'sess-g3', 'sock-g3');
  assert.equal(gj2.ok && gj3.ok, true);
  if (!gj2.ok || !gj3.ok) return;
  manager.toggleReady(gCode, 'sess-g2');
  manager.toggleReady(gCode, 'sess-g3');
  manager.startGame(gCode, 'sess-g1');
  const gLeave = manager.leaveRoom(gCode, 'sess-g1');
  assert.equal(gLeave.room?.phase, 'playing');
  const gState = gLeave.room?.gameState as {
    playerIds: string[];
    boards: Record<string, unknown>;
    playerStatuses: Record<string, unknown>;
  };
  assert.deepEqual(gState.playerIds, [gj2.room.viewerId, gj3.room.viewerId]);
  assert.equal(gState.boards[g2.room.viewerId!], undefined);
  assert.equal(gState.playerStatuses[g2.room.viewerId!], undefined);

  // When 2nd player leaves (1 left), remaining player gets Technical Victory
  const gLeave2 = manager.leaveRoom(gCode, 'sess-g2');
  assert.equal(gLeave2.room?.phase, 'finished');
  assert.equal(gLeave2.room?.technicalVictory, true);
  assert.equal(gLeave2.room?.directOpponentLeft, true);
});

test('yatzy and google-feud re-check end conditions on player elimination', () => {
  // Yatzy: remaining player already has complete scorecard -> resolves winner immediately
  const yMod = getServerGame('yatzy')!;
  const yState = yMod.createInitialState([p1, p2, { id: 'p3', name: 'CalmHare', isGuest: true }]);
  const allCats = [
    'ones', 'twos', 'threes', 'fours', 'fives', 'sixes',
    'threeKind', 'fourKind', 'fullHouse', 'smallStraight', 'largeStraight', 'yatzy', 'chance',
  ];
  for (const cat of allCats) {
    yState.scorecards.p1.scores[cat] = 10;
    yState.scorecards.p2.scores[cat] = 5;
  }
  const yAfter = yMod.removePlayer!(yState, 'p3');
  const yOut = yMod.evaluateOutcome(yAfter);
  assert.equal(yOut.status, 'won');
  if (yOut.status === 'won') assert.equal(yOut.winnerId, 'p1');

  // Google Feud: remaining players all have 3 strikes on final round -> finishes & declares leader
  const gfState = googleFeudServerGame.createInitialState([p1, p2, { id: 'p3', name: 'CalmHare', isGuest: true }]);
  gfState.roundNumber = 3;
  gfState.scores.p1 = 5000;
  gfState.scores.p2 = 2000;
  gfState.strikes.p1 = 3;
  gfState.strikes.p2 = 3;
  gfState.currentPlayerId = 'p3';
  const gfAfter = googleFeudServerGame.removePlayer!(gfState, 'p3');
  const gfOut = googleFeudServerGame.evaluateOutcome(gfAfter);
  assert.equal(gfOut.status, 'won');
  if (gfOut.status === 'won') assert.equal(gfOut.winnerId, 'p1');

  // Google Feud: 3-strike player cannot submit a guess directly
  const blocked = googleFeudServerGame.applyMove(
    { ...gfState, currentPlayerId: 'p1', phase: 'guessing' },
    'p1',
    { type: 'guess', text: 'anything' }
  );
  assert.equal(blocked.ok, false);
});

test('PresenceManager and RoomManager detect active games/rooms across sockets for an account', () => {
  const pm = new PresenceManager();
  pm.registerSocket('u1', 'sock-a');
  pm.registerSocket('u1', 'sock-b');
  assert.equal(pm.isUserInGameOnOtherSocket('u1', 'sock-b'), false);

  pm.setSocketInGame('sock-a', true, 'chess');
  assert.equal(pm.isUserInGameOnOtherSocket('u1', 'sock-a'), false);
  assert.equal(pm.isUserInGameOnOtherSocket('u1', 'sock-b'), true);
  assert.equal(pm.getUserInGameInfo('u1', 'sock-b')?.gameId, 'chess');

  const rm = new RoomManager();
  const created = rm.createRoom('ludo', { id: 'u1', name: 'Alex', isGuest: false }, 'sess-a', 'sock-a', {
    authUserId: 'u1',
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const found = rm.findRoomByAuthUserId('u1');
  assert.ok(found);
  assert.equal(found.code, created.room.code);
  assert.equal(found.phase, 'lobby');
  assert.equal(found.socketId, 'sock-a');
  assert.equal(rm.findRoomByAuthUserId('u-other'), null);
});

test('roomManager increments matchSeq across backToLobby and assigns unique seatIds for 3 tabs', () => {
  const manager = new RoomManager();
  const created = manager.createRoom('ludo', p1, 'sess_aaaa', 'sock-1');
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const code = created.room.code;

  const j2 = manager.joinRoom(code, p1, 'sess_bbbb', 'sock-2');
  const j3 = manager.joinRoom(code, p1, 'sess_cccc', 'sock-3');
  assert.equal(j2.ok, true);
  assert.equal(j3.ok, true);
  if (!j2.ok || !j3.ok) return;

  const ids = new Set([created.room.viewerId, j2.room.viewerId, j3.room.viewerId]);
  assert.equal(ids.size, 3);

  // Use a 2P tic-tac-toe room to verify matchSeq increments after backToLobby
  const ttt = manager.createRoom('tic-tac-toe', p1, 'sess-1', 'sock-t1');
  assert.equal(ttt.ok, true);
  if (!ttt.ok) return;
  const tCode = ttt.room.code;
  manager.joinRoom(tCode, p2, 'sess-2', 'sock-t2');
  manager.toggleReady(tCode, 'sess-2');
  manager.startGame(tCode, 'sess-1');
  let lastSeq = 0;
  for (const [sess, idx] of [
    ['sess-1', 0],
    ['sess-2', 3],
    ['sess-1', 1],
    ['sess-2', 4],
    ['sess-1', 2],
  ] as const) {
    const mv = manager.makeMove(tCode, sess, { index: idx });
    assert.equal(mv.ok, true);
    if (mv.ok && mv.justFinished) lastSeq = mv.matchSeq ?? 0;
  }
  assert.equal(lastSeq, 1);
  assert.equal(manager.markMatchRecorded(tCode, lastSeq), true);
  assert.equal(manager.markMatchRecorded(tCode, lastSeq), false);

  manager.backToLobby(tCode, 'sess-1');
  manager.toggleReady(tCode, 'sess-2');
  manager.startGame(tCode, 'sess-1');
  let secondSeq = 0;
  for (const [sess, idx] of [
    ['sess-1', 0],
    ['sess-2', 3],
    ['sess-1', 1],
    ['sess-2', 4],
    ['sess-1', 2],
  ] as const) {
    const mv = manager.makeMove(tCode, sess, { index: idx });
    assert.equal(mv.ok, true);
    if (mv.ok && mv.justFinished) secondSeq = mv.matchSeq ?? 0;
  }
  assert.equal(secondSeq, 2);
  assert.equal(manager.markMatchRecorded(tCode, secondSeq), true);
});

test('direct match mid-game leave awards silent technical victory immediately and blocks backToLobby', () => {
  const manager = new RoomManager();
  const created = manager.createRoom('tic-tac-toe', p1, 'sess-d1', 'sock-d1', { isDirect: true });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const code = created.room.code;
  const joined = manager.joinRoom(code, p2, 'sess-d2', 'sock-d2');
  assert.equal(joined.ok, true);
  if (!joined.ok) return;
  manager.startGame(code, 'sess-d1', { skipReadyCheck: true });

  // Direct rooms have no lobby
  assert.equal(manager.backToLobby(code, 'sess-d1').ok, false);

  // Even before 2 moves, leaving awards silent Technical Victory (no stats/rewards, no rematch)
  const left = manager.leaveRoom(code, 'sess-d2');
  assert.equal(left.roomDeleted, false);
  assert.equal(left.directFinishedLeft, true);
  assert.equal(left.matchFinishedByLeave, undefined);
  assert.equal(left.policyNote, undefined);
  assert.equal(left.room?.phase, 'finished');
  assert.equal(left.room?.technicalVictory, true);
  assert.equal(left.room?.directOpponentLeft, true);
  assert.equal(left.room?.players[0].score, 0);
  assert.equal(left.room?.outcome?.status, 'won');
  if (left.room?.outcome?.status === 'won') {
    assert.equal(left.room.outcome.winnerId, created.room.viewerId);
  }
  assert.equal(manager.playAgain(code, 'sess-d1').ok, false);
});

test('direct match finished leave keeps opponent on scoreboard', () => {
  const manager = new RoomManager();
  const created = manager.createRoom('tic-tac-toe', p1, 'sess-1', 'sock-1', { isDirect: true });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const code = created.room.code;
  manager.joinRoom(code, p2, 'sess-2', 'sock-2');
  manager.startGame(code, 'sess-1', { skipReadyCheck: true });

  for (const [sess, index] of [
    ['sess-1', 0],
    ['sess-2', 3],
    ['sess-1', 1],
    ['sess-2', 4],
    ['sess-1', 2],
  ] as const) {
    manager.makeMove(code, sess, { index });
  }

  const left = manager.leaveRoom(code, 'sess-1');
  assert.equal(left.roomDeleted, false);
  assert.equal(left.directFinishedLeft, true);
  assert.equal(left.room?.directOpponentLeft, true);
  assert.equal(left.directEndedByName, undefined);
});

test('hidden-info games redact secret state per player', () => {
  // Memory redacts unflipped cards
  const mState = memoryServerGame.createInitialState([p1, p2]);
  const mProj = memoryServerGame.projectStateForPlayer!(mState, 'p1') as { deck: number[] };
  assert.ok(mProj.deck.every((c) => c === -1));

  // Google Feud redacts unguessed answers
  const gState = googleFeudServerGame.createInitialState([p1, p2]);
  const gProj = googleFeudServerGame.projectStateForPlayer!(gState, 'p1') as {
    currentPrompt: { answers: Array<{ text: string; aliases?: string[] }> };
  };
  assert.equal(gProj.currentPrompt.answers.length, 10);
  assert.ok(gProj.currentPrompt.answers.every((a) => a.text === '' && !a.aliases));

  // Battleship hides un-sunk enemy ships while keeping shipsRemaining count
  const bState = battleshipServerGame.createInitialState([p1, p2]);
  const fleet = [
    { id: 'carrier' as const, r: 0, c: 0, horizontal: true },
    { id: 'battleship' as const, r: 1, c: 0, horizontal: true },
    { id: 'cruiser' as const, r: 2, c: 0, horizontal: true },
    { id: 'submarine' as const, r: 3, c: 0, horizontal: true },
    { id: 'destroyer' as const, r: 4, c: 0, horizontal: true },
  ];
  const r1 = battleshipServerGame.applyMove(bState, 'p1', { type: 'place_fleet', ships: fleet });
  assert.equal(r1.ok, true);
  if (!r1.ok) return;
  const r2 = battleshipServerGame.applyMove(r1.state, 'p2', { type: 'place_fleet', ships: fleet });
  assert.equal(r2.ok, true);
  if (!r2.ok) return;

  const bProj = battleshipServerGame.projectStateForPlayer!(r2.state, 'p1') as {
    boards: Record<string, { ships: unknown[] }>;
    shipsRemaining: Record<string, number>;
  };
  assert.equal(bProj.boards.p1.ships.length, 5);
  assert.equal(bProj.boards.p2.ships.length, 0);
  assert.equal(bProj.shipsRemaining.p2, 5);
});

test('google-feud prompt bank has 150 unique prompts with non-colliding plausibleMisses', async () => {
  const { FEUD_PROMPTS } = await import('../../../shared/dist/games/google-feud/prompts.js');
  const { matchAnswer, createInitialState } = await import('../../../shared/dist/games/google-feud/rules.js');

  assert.equal(FEUD_PROMPTS.length, 150);
  const seenIds = new Set<string>();
  const collisions: string[] = [];

  for (const prompt of FEUD_PROMPTS) {
    assert.ok(!seenIds.has(prompt.id), `Duplicate prompt id: ${prompt.id}`);
    seenIds.add(prompt.id);
    assert.equal(prompt.answers.length, 10, `Prompt ${prompt.id} must have 10 answers`);
    assert.ok(prompt.plausibleMisses && prompt.plausibleMisses.length >= 4, `Prompt ${prompt.id} missing plausibleMisses`);

    for (const miss of prompt.plausibleMisses) {
      if (matchAnswer(prompt, miss, new Set())) {
        collisions.push(`${prompt.id}: "${miss}"`);
      }
    }
  }
  assert.deepEqual(collisions, [], `plausibleMisses collided with answers: ${collisions.join(', ')}`);

  // Recent prompt avoidance
  const recent = FEUD_PROMPTS.slice(0, 145).map((p) => p.id);
  const state = createInitialState([p1, p2], undefined, 42, recent);
  for (const pid of state.promptIds) {
    assert.ok(!recent.includes(pid), `Expected recent prompt ${pid} to be avoided`);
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
