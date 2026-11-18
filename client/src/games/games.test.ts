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
