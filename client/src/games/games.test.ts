import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMove as applyTttMove,
  createInitialState as createTttState,
} from './tic-tac-toe/rules.ts';
import { getBotMove as getTttBotMove } from './tic-tac-toe/bot.ts';
import {
  applyMove as applyC4Move,
  createInitialState as createC4State,
} from './connect-four/rules.ts';
import { getBotMove as getC4BotMove } from './connect-four/bot.ts';
import {
  applyMove as applyNutsMove,
  computePlateRestingPose,
  createInitialState as createNutsState,
} from './nuts-and-bolts/rules.ts';
import {
  applyMove as applyMazeMove,
  createInitialState as createMazeState,
  WALL_BOTTOM,
  WALL_LEFT,
  WALL_RIGHT,
  WALL_TOP,
} from './maze/rules.ts';
import {
  applyMove as applySortMove,
  createInitialState as createSortState,
  TUBE_CAPACITY,
} from './color-sort/rules.ts';
import {
  applyMove as apply2048Move,
  createInitialState as create2048State,
} from './2048/rules.ts';
import {
  applyMove as applyWordCrossMove,
  createInitialState as createWordCrossState,
  evaluateOutcome as evaluateWordCrossOutcome,
} from './word-cross/rules.ts';
import {
  applyMove as applyHexMove,
  createInitialState as createHexState,
  evaluateOutcome as evaluateHexOutcome,
  HEX_SIZE,
} from './hex-duels/rules.ts';
import { getBotMove as getHexBotMove } from './hex-duels/bot.ts';

const human = { id: 'human', name: 'SwiftFox', isGuest: true };
const bot = { id: 'bot', name: 'LobbyBot', isGuest: true };

test('tic-tac-toe hard bot blocks immediate win threat', () => {
  let state = createTttState([human, bot]);
  const r1 = applyTttMove(state, 'human', { index: 0 });
  assert.equal(r1.ok, true);
  if (r1.ok) state = r1.state;

  const r2 = applyTttMove(state, 'bot', { index: 4 });
  assert.equal(r2.ok, true);
  if (r2.ok) state = r2.state;

  const r3 = applyTttMove(state, 'human', { index: 1 });
  assert.equal(r3.ok, true);
  if (r3.ok) state = r3.state;

  const move = getTttBotMove(state, 'bot', 'hard');
  assert.equal(move.index, 2);
});

test('connect-four hard bot takes immediate vertical win', () => {
  let state = createC4State([human, bot]);
  const seq: Array<[string, number]> = [
    ['human', 0],
    ['bot', 3],
    ['human', 1],
    ['bot', 3],
    ['human', 0],
    ['bot', 3],
    ['human', 5],
  ];
  for (const [pid, col] of seq) {
    const res = applyC4Move(state, pid, { col });
    assert.equal(res.ok, true);
    if (res.ok) state = res.state;
  }

  const move = getC4BotMove(state, 'bot', 'hard');
  assert.equal(move.col, 3);
});

test('nuts-and-bolts allows moving accessible bolt and undo', () => {
  const state = createNutsState([human], 'easy', 42);
  const b = state.boards.human;
  const openHole = b.bolts.findIndex((v) => v === 0);
  const boltHole = b.bolts.findIndex((v) => v === 1);
  assert.ok(openHole >= 0 && boltHole >= 0);

  // Find any legal move
  let movedState = state;
  let didMove = false;
  for (let f = 0; f < 16 && !didMove; f++) {
    for (let t = 0; t < 16 && !didMove; t++) {
      const res = applyNutsMove(state, 'human', { type: 'move_bolt', fromHole: f, toHole: t });
      if (res.ok) {
        movedState = res.state;
        didMove = true;
      }
    }
  }
  assert.equal(didMove, true);
  assert.equal(movedState.boards.human.moves, 1);

  const undone = applyNutsMove(movedState, 'human', { type: 'undo' });
  assert.equal(undone.ok, true);
});

test('nuts-and-bolts blocks swinging bar when a physical bolt sits in its path', () => {
  const plate = {
    id: 'p0',
    color: 'amber' as const,
    layer: 0,
    boltHoles: [0, 2],
    coveredHoles: [1],
    shapePath: [0, 2],
    dropped: false,
  };
  // Bolt at 0 (pivot) + bolt at 4 (directly below 0) -> blocks bar from swinging 90° down
  const boltsBlocked = [
    1, 0, 0, 0,
    1, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ];
  const blockedPose = computePlateRestingPose(plate, boltsBlocked);
  assert.ok(blockedPose.targetAngle > 0 && blockedPose.targetAngle < Math.PI / 2 - 0.1);

  // Once blocking bolt at 4 is removed, bar swings full 90° downward
  const boltsClear = [
    1, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ];
  const freePose = computePlateRestingPose(plate, boltsClear);
  assert.ok(Math.abs(freePose.targetAngle - Math.PI / 2) < 0.02);
});

test('maze generates connected path from start to goal', () => {
  const state = createMazeState([human], 'easy', 99);
  const size = state.size;
  assert.equal(size, 11);

  // BFS to verify goal is reachable from start
  const visited = new Set<number>([state.start]);
  const queue = [state.start];
  let reached = false;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === state.goal) {
      reached = true;
      break;
    }
    const w = state.walls[cur];
    const r = Math.floor(cur / size);
    const c = cur % size;
    const nexts: number[] = [];
    if (!(w & WALL_TOP) && r > 0) nexts.push((r - 1) * size + c);
    if (!(w & WALL_RIGHT) && c < size - 1) nexts.push(r * size + c + 1);
    if (!(w & WALL_BOTTOM) && r < size - 1) nexts.push((r + 1) * size + c);
    if (!(w & WALL_LEFT) && c > 0) nexts.push(r * size + c - 1);
    for (const n of nexts) {
      if (!visited.has(n)) {
        visited.add(n);
        queue.push(n);
      }
    }
  }
  assert.equal(reached, true);

  // Also test step move legality
  const firstStep = !(state.walls[0] & WALL_RIGHT) ? 'R' : 'D';
  const moved = applyMazeMove(state, 'human', { type: 'step', dir: firstStep });
  assert.equal(moved.ok, true);
});

test('color-sort initializes 6 colors across 8 tubes and supports extra tube', () => {
  const state = createSortState([human], undefined, 123);
  const b = state.boards.human;
  assert.equal(b.tubes.length, 8);
  assert.equal(b.tubes.filter((t) => t.length === TUBE_CAPACITY).length, 6);
  assert.equal(b.tubes.filter((t) => t.length === 0).length, 2);

  const added = applySortMove(state, 'human', { type: 'add_tube' });
  assert.equal(added.ok, true);
  if (added.ok) {
    assert.equal(added.state.boards.human.tubes.length, 9);
  }
});

test('2048 slides tiles and detects victory on 2048 merge in race', () => {
  const state = create2048State([human, bot], undefined, 7);
  state.boards.human.grid = [
    1024, 1024, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ];
  const res = apply2048Move(state, 'human', { type: 'slide', dir: 'L' });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.state.boards.human.grid[0], 2048);
    assert.equal(res.state.winnerId, 'human');
  }
});

test('word-cross completes puzzle when all words are submitted', () => {
  let state = createWordCrossState([human], 'easy', 3);
  for (const wp of state.puzzle.words) {
    const res = applyWordCrossMove(state, 'human', { type: 'submit_word', word: wp.word });
    assert.equal(res.ok, true);
    if (res.ok) state = res.state;
  }
  const outcome = evaluateWordCrossOutcome(state);
  assert.equal(outcome.status, 'won');
});

test('hex-duels detects vertical blue win and supports pie swap', () => {
  const s0 = createHexState([human, bot]);
  const r1 = applyHexMove(s0, 'human', { type: 'place', index: 4 * HEX_SIZE + 4 });
  assert.equal(r1.ok, true);
  if (!r1.ok) return;

  const swapped = applyHexMove(r1.state, 'bot', { type: 'swap' });
  assert.equal(swapped.ok, true);
  if (swapped.ok) {
    assert.equal(swapped.state.colors.bot, 'blue');
    assert.equal(swapped.state.colors.human, 'red');
  }

  // Test vertical connection win on column 0
  let s = createHexState([human, bot]);
  for (let row = 0; row < HEX_SIZE; row++) {
    const p1Res = applyHexMove(s, 'human', { type: 'place', index: row * HEX_SIZE });
    assert.equal(p1Res.ok, true);
    if (!p1Res.ok) return;
    s = p1Res.state;
    if (row < HEX_SIZE - 1) {
      const p2Res = applyHexMove(s, 'bot', { type: 'place', index: row * HEX_SIZE + 5 });
      assert.equal(p2Res.ok, true);
      if (!p2Res.ok) return;
      s = p2Res.state;
    }
  }
  const outcome = evaluateHexOutcome(s);
  assert.equal(outcome.status, 'won');
  if (outcome.status === 'won') {
    assert.equal(outcome.winnerId, 'human');
    assert.equal(outcome.winningLine?.length, HEX_SIZE);
  }

  // Bot returns a valid move
  const botMove = getHexBotMove(r1.state, 'bot', 'hard');
  assert.ok(botMove.type === 'swap' || botMove.type === 'place');
});
