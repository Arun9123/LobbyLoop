import type { GameBoardProps } from '../../types/game';
import { MarkO, MarkX } from './Art';
import type { TicTacToeMove, TicTacToeState } from './rules';

const CELL_CENTERS: ReadonlyArray<[number, number]> = [
  [46.5, 46.5],
  [150, 46.5],
  [253.5, 46.5],
  [46.5, 150],
  [150, 150],
  [253.5, 150],
  [46.5, 253.5],
  [150, 253.5],
  [253.5, 253.5],
];

export function TicTacToeBoard({
  state,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<TicTacToeState, TicTacToeMove>) {
  const winningLine = outcome.status === 'won' ? outcome.winningLine ?? [] : [];
  const hasWinner = outcome.status === 'won' && winningLine.length === 3;
  const startCoord = hasWinner ? CELL_CENTERS[winningLine[0]] : null;
  const endCoord = hasWinner ? CELL_CENTERS[winningLine[2]] : null;
  const winStrokeColor =
    outcome.status === 'won' && state.marks[outcome.winnerId] === 'O'
      ? '#F43F5E'
      : '#4F46E5';

  return (
    <div className="relative w-full max-w-[340px] mx-auto aspect-square select-none">
      <div className="grid grid-cols-3 grid-rows-3 gap-2.5 w-full h-full p-3 bg-white rounded-3xl shadow-sm border border-slate-200/80">
        {state.board.map((cellOwner, index) => {
          const mark = cellOwner ? state.marks[cellOwner] : null;
          const isWinningCell = winningLine.includes(index);
          const isLastMove = state.lastMoveIndex === index;
          const canClick = !disabled && outcome.status === 'ongoing' && cellOwner === null;

          return (
            <button
              key={index}
              type="button"
              disabled={!canClick}
              onClick={() => onMove({ index })}
              aria-label={`Cell ${index + 1}${mark ? `, ${mark}` : ''}`}
              className={[
                'relative flex items-center justify-center rounded-2xl transition-all duration-150',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                isWinningCell
                  ? 'bg-indigo-50 ring-2 ring-indigo-400/80'
                  : cellOwner
                  ? 'bg-slate-50/90'
                  : canClick
                  ? 'bg-slate-50 hover:bg-indigo-50/60 active:scale-[0.96] cursor-pointer'
                  : 'bg-slate-50/70 cursor-default',
                isLastMove && !isWinningCell
                  ? mark === 'O'
                    ? 'ring-2 ring-rose-300 bg-rose-50/40'
                    : 'ring-2 ring-indigo-300 bg-indigo-50/40'
                  : '',
              ].join(' ')}
            >
              {mark === 'X' && (
                <span className="text-indigo-600 animate-pop-in">
                  <MarkX className="w-11 h-11 sm:w-12 sm:h-12" />
                </span>
              )}
              {mark === 'O' && (
                <span className="text-rose-500 animate-pop-in">
                  <MarkO className="w-11 h-11 sm:w-12 sm:h-12" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {hasWinner && startCoord && endCoord && (
        <svg
          viewBox="0 0 300 300"
          className="pointer-events-none absolute inset-0 w-full h-full p-3"
          aria-hidden="true"
        >
          <line
            x1={startCoord[0]}
            y1={startCoord[1]}
            x2={endCoord[0]}
            y2={endCoord[1]}
            stroke={winStrokeColor}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray="7 7"
            className="opacity-90"
          />
        </svg>
      )}
    </div>
  );
}
