import { useEffect, useRef, useState } from 'react';
import { Dices, Star } from 'lucide-react';
import { RollingDie } from '../../components/shared/RollingDie';
import type { GameBoardProps } from '../../types/game';
import {
  getMovableTokens,
  SAFE_GLOBAL_TILES,
  toGlobalTrackIndex,
  type LudoColor,
  type LudoMove,
  type LudoState,
} from './rules';

// 52 outer track coordinates (r, c) on a 15x15 grid
const TRACK_COORDS: ReadonlyArray<[number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

const HOME_STRETCH_COORDS: Record<LudoColor, ReadonlyArray<[number, number]>> = {
  blue: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  red: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  amber: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
};

const PAWN_DOT_COLORS: Record<LudoColor, string> = {
  blue: '#4F46E5',
  green: '#10B981',
  red: '#F43F5E',
  amber: '#F59E0B',
};

function PawnToken({
  color,
  isMovable,
  isLastMoved = false,
  compact,
  onClick,
}: {
  color: LudoColor;
  isMovable: boolean;
  isLastMoved?: boolean;
  compact: boolean;
  onClick: () => void;
}) {
  const dotColor = PAWN_DOT_COLORS[color];

  return (
    <button
      type="button"
      disabled={!isMovable}
      onClick={onClick}
      aria-label={`${color} token`}
      className={[
        'relative flex items-center justify-center transition-transform focus:outline-none',
        compact ? 'w-[46%] h-[46%]' : 'w-[84%] h-[84%]',
        isMovable
          ? 'scale-110 animate-bounce cursor-pointer z-30 drop-shadow-[0_0_4px_rgba(15,23,42,0.65)]'
          : isLastMoved
          ? 'z-30 drop-shadow-[0_0_6px_rgba(245,158,11,0.95)] animate-pop-in'
          : 'cursor-default z-20',
      ].join(' ')}
    >
      {isLastMoved && !isMovable && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full ring-2 ring-amber-400 animate-ping opacity-60 pointer-events-none"
        />
      )}
      <svg viewBox="0 0 24 30" className="w-full h-full drop-shadow-sm">
        {/* White map-pin body */}
        <path
          d="M12 2C7.03 2 3 6.03 3 11c0 6.75 9 17 9 17s9-10.25 9-17c0-4.97-4.03-9-9-9Z"
          fill="#FFFFFF"
          stroke="#334155"
          strokeWidth="1.6"
        />
        {/* Colored circle near the top */}
        <circle cx="12" cy="10.5" r="4.3" fill={dotColor} />
      </svg>
    </button>
  );
}

export function LudoBoard({
  state,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<LudoState, LudoMove>) {
  const [rolling, setRolling] = useState(false);
  const [rollSeed, setRollSeed] = useState(0);
  const prevRollRef = useRef<{ dice: number | null; lastAction: string }>({
    dice: state.dice,
    lastAction: state.lastAction,
  });

  useEffect(() => {
    const prev = prevRollRef.current;
    const rolledNow =
      state.dice !== null &&
      (state.dice !== prev.dice || state.lastAction !== prev.lastAction) &&
      state.lastAction.startsWith('Rolled ');
    prevRollRef.current = { dice: state.dice, lastAction: state.lastAction };

    if (!rolledNow) return;
    setRolling(true);
    setRollSeed((n) => n + 1);
    const timer = window.setTimeout(() => setRolling(false), 600);
    return () => window.clearTimeout(timer);
  }, [state.dice, state.lastAction]);
  const canAct = !disabled && outcome.status === 'ongoing';
  const activeId = state.currentPlayerId;
  const movable =
    state.phase === 'move' && state.dice !== null
      ? getMovableTokens(state.tokens[activeId], state.dice)
      : [];

  // Map track & home-stretch cells -> tokens
  const cellTokens = new Map<string, Array<{ pid: string; color: LudoColor; idx: number }>>();
  const finishedTokens: Record<LudoColor, number> = { blue: 0, green: 0, red: 0, amber: 0 };

  for (const pid of state.players) {
    const color = state.colors[pid];
    state.tokens[pid].forEach((pos, idx) => {
      if (pos === -1) return; // Rendered in base yard
      if (pos === 56) {
        finishedTokens[color]++;
        return; // Rendered in center home triangle
      }
      let coord: [number, number] | undefined;
      if (pos <= 50) {
        const gIdx = toGlobalTrackIndex(color, pos);
        if (gIdx !== null) coord = TRACK_COORDS[gIdx];
      } else {
        coord = HOME_STRETCH_COORDS[color][pos - 51];
      }
      if (coord) {
        const key = `${coord[0]},${coord[1]}`;
        const list = cellTokens.get(key) ?? [];
        list.push({ pid, color, idx });
        cellTokens.set(key, list);
      }
    });
  }

  const renderYard = (color: LudoColor, gridArea: string) => {
    const pid = state.players.find((id) => state.colors[id] === color);
    const yardBg =
      color === 'blue'
        ? 'bg-indigo-600'
        : color === 'red'
        ? 'bg-rose-500'
        : color === 'green'
        ? 'bg-emerald-500'
        : 'bg-amber-400';

    return (
      <div
        style={{ gridArea }}
        className={`${yardBg} p-2.5 sm:p-3 border border-slate-300 flex items-center justify-center`}
      >
        <div className="w-full h-full bg-white rounded-2xl grid grid-cols-2 grid-rows-2 gap-2 p-2.5 sm:p-3 place-items-center shadow-inner">
          {[0, 1, 2, 3].map((slotIdx) => {
            const inBase =
              pid && state.tokens[pid][slotIdx] === -1;
            const isMovable =
              Boolean(inBase) &&
              canAct &&
              state.phase === 'move' &&
              pid === activeId &&
              movable.includes(slotIdx);

            return (
              <div
                key={slotIdx}
                className={[
                  'w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 flex items-center justify-center relative',
                  color === 'blue'
                    ? 'bg-indigo-100 border-indigo-600'
                    : color === 'red'
                    ? 'bg-rose-100 border-rose-500'
                    : color === 'green'
                    ? 'bg-emerald-100 border-emerald-500'
                    : 'bg-amber-100 border-amber-400',
                ].join(' ')}
              >
                {inBase && (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 -mt-2.5 flex items-center justify-center">
                    <PawnToken
                      color={color}
                      isMovable={isMovable}
                      compact={false}
                      onClick={() => onMove({ type: 'move', tokenIndex: slotIdx })}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-[380px] mx-auto space-y-3 select-none">
      {/* 15x15 Classic Ludo Board */}
      <div className="bg-white p-1.5 rounded-2xl border-2 border-slate-300 shadow-sm">
        <div
          className="relative grid aspect-square w-full overflow-hidden rounded-xl border border-slate-300"
          style={{
            gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
            gridTemplateRows: 'repeat(15, minmax(0, 1fr))',
          }}
        >
          {/* 4 Corner Yards */}
          {renderYard('blue', '1 / 1 / 7 / 7')}
          {renderYard('green', '1 / 10 / 7 / 16')}
          {renderYard('amber', '10 / 1 / 16 / 7')}
          {renderYard('red', '10 / 10 / 16 / 16')}

          {/* Center 3x3 Home Destination */}
          <div
            style={{ gridArea: '7 / 7 / 10 / 10' }}
            className="relative border border-slate-300 overflow-hidden"
          >
            <svg viewBox="0 0 100 100" className="w-full h-full block">
              {/* Top Green & Bottom Amber triangles */}
              <polygon points="0,0 100,0 50,50" fill="#10B981" stroke="#065F46" strokeWidth="1" />
              <polygon points="0,100 100,100 50,50" fill="#FBBF24" stroke="#92400E" strokeWidth="1" />
              {/* Left Blue triangle */}
              <polygon points="0,0 50,50 0,100" fill="#4F46E5" stroke="#312E81" strokeWidth="1" />
              {/* Right Red triangle */}
              <polygon points="100,0 50,50 100,100" fill="#F43F5E" stroke="#9F1239" strokeWidth="1" />
            </svg>

            {/* Finished Green tokens inside Top triangle */}
            <div className="absolute top-1 left-1/2 -translate-x-1/2 flex gap-0.5">
              {Array.from({ length: finishedTokens.green }).map((_, i) => (
                <span
                  key={`fg-${i}`}
                  className="w-2.5 h-2.5 rounded-full bg-emerald-600 border border-white shadow-xs"
                />
              ))}
            </div>

            {/* Finished Amber tokens inside Bottom triangle */}
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
              {Array.from({ length: finishedTokens.amber }).map((_, i) => (
                <span
                  key={`fa-${i}`}
                  className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-white shadow-xs"
                />
              ))}
            </div>

            {/* Finished Blue tokens inside Left triangle */}
            <div className="absolute left-1 top-1/2 -translate-y-1/2 flex flex-col gap-0.5">
              {Array.from({ length: finishedTokens.blue }).map((_, i) => (
                <span
                  key={`fb-${i}`}
                  className="w-2.5 h-2.5 rounded-full bg-indigo-700 border border-white shadow-xs"
                />
              ))}
            </div>

            {/* Finished Red tokens inside Right triangle */}
            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex flex-col gap-0.5">
              {Array.from({ length: finishedTokens.red }).map((_, i) => (
                <span
                  key={`fr-${i}`}
                  className="w-2.5 h-2.5 rounded-full bg-rose-600 border border-white shadow-xs"
                />
              ))}
            </div>
          </div>

          {/* Track & Home Stretch Cells */}
          {Array.from({ length: 15 }).map((_, r) =>
            Array.from({ length: 15 }).map((__, c) => {
              // Skip 4 yards and center 3x3
              const inTopLeft = r < 6 && c < 6;
              const inTopRight = r < 6 && c > 8;
              const inBottomLeft = r > 8 && c < 6;
              const inBottomRight = r > 8 && c > 8;
              const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
              if (inTopLeft || inTopRight || inBottomLeft || inBottomRight || inCenter) {
                return null;
              }

              const key = `${r},${c}`;
              const tokensHere = cellTokens.get(key) ?? [];
              const trackIdx = TRACK_COORDS.findIndex(([tr, tc]) => tr === r && tc === c);
              const isSafe = trackIdx !== -1 && SAFE_GLOBAL_TILES.has(trackIdx);

              let bg = 'bg-white';
              if ((r === 6 && c === 1) || (r === 7 && c >= 1 && c <= 5)) {
                bg = 'bg-indigo-500';
              } else if ((r === 8 && c === 13) || (r === 7 && c >= 9 && c <= 13)) {
                bg = 'bg-rose-500';
              } else if ((r === 1 && c === 8) || (c === 7 && r >= 1 && r <= 5)) {
                bg = 'bg-emerald-500';
              } else if ((r === 13 && c === 6) || (c === 7 && r >= 9 && r <= 13)) {
                bg = 'bg-amber-400';
              } else if (isSafe) {
                bg = 'bg-slate-200';
              }

              const isColoredStart =
                (r === 6 && c === 1) ||
                (r === 8 && c === 13) ||
                (r === 1 && c === 8) ||
                (r === 13 && c === 6);

              return (
                <div
                  key={key}
                  style={{ gridRowStart: r + 1, gridColumnStart: c + 1 }}
                  className={`relative border-[0.5px] border-slate-300 flex flex-wrap items-center justify-center ${bg}`}
                >
                  {isSafe && tokensHere.length === 0 && (
                    <Star
                      className={`w-2.5 h-2.5 ${
                        isColoredStart ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                  )}

                  {tokensHere.map((t) => {
                    const isMovable =
                      canAct &&
                      state.phase === 'move' &&
                      t.pid === activeId &&
                      movable.includes(t.idx);
                    const isLastMoved =
                      state.lastMoved?.playerId === t.pid &&
                      state.lastMoved?.tokenIndex === t.idx;

                    return (
                      <PawnToken
                        key={`${t.pid}-${t.idx}`}
                        color={t.color}
                        isMovable={isMovable}
                        isLastMoved={isLastMoved}
                        compact={tokensHere.length > 1}
                        onClick={() => onMove({ type: 'move', tokenIndex: t.idx })}
                      />
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Dice & Status Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          {state.dice !== null ? (
            <RollingDie value={state.dice} rolling={rolling} size={40} rollSeed={rollSeed} />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
              <Dices className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">
              {rolling ? 'Rolling...' : state.lastAction}
            </div>
            <div className="text-[11px] text-slate-500">
              {state.phase === 'roll' ? 'Tap Roll Dice' : 'Tap a bouncing token to move'}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!canAct || state.phase !== 'roll' || rolling}
          onClick={() => onMove({ type: 'roll' })}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-2 shrink-0 transition-colors"
        >
          <Dices className="w-4 h-4" />
          Roll Dice
        </button>
      </div>
    </div>
  );
}
