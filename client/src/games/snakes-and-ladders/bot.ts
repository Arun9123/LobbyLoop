import type { Difficulty } from '../../types/room';
import type { SnakesAndLaddersMove, SnakesAndLaddersState } from './rules.ts';

export function getBotMove(
  _state: SnakesAndLaddersState,
  _botPlayerId: string,
  _difficulty: Difficulty
): SnakesAndLaddersMove {
  return { type: 'roll' };
}
