import { useMemo, useRef, useState } from 'react';
import { Dices, Flag } from 'lucide-react';
import { RollingDie, useRollAnimation } from '../../components/shared/RollingDie';
import type { GameBoardProps } from '../../types/game';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import { BgChecker } from './Art';
import {
  getLegalMoves,
  getPipCount,
  type BackgammonMove,
  type BackgammonState,
  type BgColor,
} from './rules';

export function BackgammonBoard({
  state,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<BackgammonState, BackgammonMove>) {
  const canInteract = !disabled && outcome.status === 'ongoing' && !state.winnerId;
  const [selectedFrom, setSelectedFrom] = useState<number | 'bar' | null>(null);
  const rollKey =
    state.phase === 'move' && state.lastDice
      ? `${state.turn}:${state.lastDice[0]}-${state.lastDice[1]}`
      : null;
  const rolling = useRollAnimation(rollKey, 600);
  const rollSeedRef = useRef(0);
  const prevRollKeyRef = useRef<string | null>(rollKey);
  if (rollKey !== prevRollKeyRef.current) {
    prevRollKeyRef.current = rollKey;
    if (rollKey !== null) {
      rollSeedRef.current += 1;
    }
  }

  const legalMoves = useMemo(
    () => (canInteract && state.phase === 'move' ? getLegalMoves(state) : []),
    [canInteract, state]
  );

  // Auto-select bar if forced to enter from bar
  const activeFrom: number | 'bar' | null =
    canInteract && state.phase === 'move' && state.bar[state.turn] > 0
      ? 'bar'
      : selectedFrom;

  const destinations = useMemo(() => {
    const map = new Map<number | 'off', number>();
    if (activeFrom === null) return map;
    for (const m of legalMoves) {
      if (m.from === activeFrom) {
        const existing = map.get(m.to);
        if (existing === undefined || m.die < existing) {
          map.set(m.to, m.die);
        }
      }
    }
    return map;
  }, [legalMoves, activeFrom]);

  const movableFrom = useMemo(() => new Set(legalMoves.map((m) => m.from)), [legalMoves]);

  const handlePointClick = (idx: number) => {
    if (!canInteract || state.phase !== 'move') return;

    const dieForDest = destinations.get(idx);
    if (activeFrom !== null && dieForDest !== undefined) {
      playTapSound(560);
      triggerHaptic(18);
      setSelectedFrom(null);
      onMove({ type: 'move', from: activeFrom, to: idx, die: dieForDest });
      return;
    }

    if (movableFrom.has(idx)) {
      playTapSound(420);
      triggerHaptic(10);
      setSelectedFrom(selectedFrom === idx ? null : idx);
    } else {
      setSelectedFrom(null);
    }
  };

  const handleBearOff = () => {
    if (!canInteract || activeFrom === null) return;
    const die = destinations.get('off');
    if (die === undefined) return;
    playTapSound(740);
    triggerHaptic(26);
    setSelectedFrom(null);
    onMove({ type: 'move', from: activeFrom, to: 'off', die });
  };

  const handleRoll = () => {
    if (!canInteract || state.phase !== 'roll' || rolling) return;
    playTapSound(500);
    triggerHaptic(24);
    setSelectedFrom(null);
    onMove({ type: 'roll' });
  };

  const renderPoint = (idx: number, isTop: boolean) => {
    const val = state.points[idx];
    const count = Math.abs(val);
    const color: BgColor | null = val > 0 ? 'blue' : val < 0 ? 'red' : null;
    const isDark = idx % 2 === 0;
    const isSelected = activeFrom === idx;
    const isDest = destinations.has(idx);
    const isMovable = canInteract && state.phase === 'move' && movableFrom.has(idx) && !isSelected;

    const visible = Math.min(count, 5);

    return (
      <button
        key={idx}
        type="button"
        onClick={() => handlePointClick(idx)}
        aria-label={`Point ${idx + 1}${color ? `: ${count} ${color}` : ''}`}
        className={[
          'relative flex-1 h-28 sm:h-32 flex flex-col items-center focus:outline-none overflow-hidden',
          isTop ? 'justify-start pt-1' : 'justify-end pb-1',
          isSelected ? 'bg-amber-300/40' : isDest ? 'bg-emerald-400/25 cursor-pointer' : '',
        ].join(' ')}
      >
        {/* Triangle spike */}
        <svg
          viewBox="0 0 24 100"
          preserveAspectRatio="none"
          className={[
            'absolute inset-x-0.5 h-[84%] w-[calc(100%-4px)] pointer-events-none',
            isTop ? 'top-0' : 'bottom-0 rotate-180',
          ].join(' ')}
          aria-hidden="true"
        >
          <polygon
            points="0,0 24,0 12,100"
            fill={isDark ? '#92400E' : '#FDE68A'}
            fillOpacity={isDark ? 0.85 : 0.85}
          />
        </svg>

        {/* Point number */}
        <span
          className={[
            'absolute text-[7px] font-bold text-amber-900/50 pointer-events-none select-none',
            isTop ? 'bottom-0.5' : 'top-0.5',
          ].join(' ')}
        >
          {idx + 1}
        </span>

        {/* Checkers */}
        <div
          className={[
            'relative z-10 flex flex-col items-center -space-y-0.5',
            isTop ? '' : 'flex-col-reverse space-y-reverse',
          ].join(' ')}
        >
          {color &&
            Array.from({ length: visible }).map((_, i) => (
              <BgChecker
                key={i}
                color={color}
                selected={(isSelected || isMovable) && i === visible - 1}
                badge={i === visible - 1 ? count : undefined}
              />
            ))}
        </div>

        {/* Legal destination dot */}
        {isDest && (
          <span
            className={[
              'absolute z-20 w-4 h-4 rounded-full bg-emerald-400/90 ring-2 ring-white animate-pulse pointer-events-none',
              isTop ? 'bottom-3' : 'top-3',
            ].join(' ')}
          />
        )}

        {/* Movable indicator ring */}
        {isMovable && (
          <span
            className={[
              'absolute inset-x-0.5 h-1 rounded-full bg-indigo-500/80 pointer-events-none',
              isTop ? 'top-0' : 'bottom-0',
            ].join(' ')}
          />
        )}
      </button>
    );
  };

  // Standard Backgammon layout: Blue moves 23->0 (home = bottom-right)
  const topLeft = [12, 13, 14, 15, 16, 17];
  const topRight = [18, 19, 20, 21, 22, 23];
  const bottomLeft = [11, 10, 9, 8, 7, 6];
  const bottomRight = [5, 4, 3, 2, 1, 0];

  const canBearOffNow = canInteract && destinations.has('off');
  const bluePips = getPipCount(state, 'blue');
  const redPips = getPipCount(state, 'red');

  return (
    <div className="space-y-2.5">
      {/* Status */}
      <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-700 text-center max-w-[400px] mx-auto truncate">
        {state.statusNote}
      </div>

      {/* Board */}
      <div className="w-full max-w-[400px] mx-auto p-2 rounded-2xl bg-[#78350F] shadow-md space-y-1.5">
        {/* Top Row */}
        <div className="flex items-stretch gap-1">
          <div className="flex-1 flex bg-[#FEF3C7] rounded-md overflow-hidden">
            {topLeft.map((i) => renderPoint(i, true))}
          </div>
          {/* Bar (top = Red bar) */}
          <div className="w-7 bg-amber-950/80 rounded-md flex flex-col items-center justify-center gap-0.5 py-1">
            {state.bar.red > 0 && (
              <BgChecker color="red" selected={activeFrom === 'bar' && state.turn === 'red'} badge={state.bar.red} />
            )}
            <span className="text-[7px] font-bold text-amber-200/70">BAR</span>
          </div>
          <div className="flex-1 flex bg-[#FEF3C7] rounded-md overflow-hidden">
            {topRight.map((i) => renderPoint(i, true))}
          </div>
        </div>

        {/* Center divider with remaining pips info */}
        <div className="flex items-center justify-between px-2 py-0.5 text-[10px] font-bold text-amber-100">
          <span>Blue {bluePips} pips · Off {state.borneOff.blue}/15</span>
          <span>Red {redPips} pips · Off {state.borneOff.red}/15</span>
        </div>

        {/* Bottom Row */}
        <div className="flex items-stretch gap-1">
          <div className="flex-1 flex bg-[#FEF3C7] rounded-md overflow-hidden">
            {bottomLeft.map((i) => renderPoint(i, false))}
          </div>
          {/* Bar (bottom = Blue bar) */}
          <div className="w-7 bg-amber-950/80 rounded-md flex flex-col items-center justify-center gap-0.5 py-1">
            <span className="text-[7px] font-bold text-amber-200/70">BAR</span>
            {state.bar.blue > 0 && (
              <BgChecker color="blue" selected={activeFrom === 'bar' && state.turn === 'blue'} badge={state.bar.blue} />
            )}
          </div>
          <div className="flex-1 flex bg-[#FEF3C7] rounded-md overflow-hidden">
            {bottomRight.map((i) => renderPoint(i, false))}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="max-w-[400px] mx-auto flex items-center justify-between gap-2 rounded-2xl bg-white border border-slate-200 px-3 py-2 shadow-xs">
        <div className="flex items-center gap-1.5">
          {state.lastDice ? (
            state.lastDice[0] === state.lastDice[1] ? (
              [0, 1, 2, 3].map((k) => (
                <RollingDie
                  key={k}
                  value={state.lastDice![0]}
                  rolling={rolling}
                  variant={k >= state.remainingDice.length ? 'used' : 'default'}
                  size={28}
                  rollSeed={rollSeedRef.current + k}
                />
              ))
            ) : (
              state.lastDice.map((d, k) => {
                const used =
                  state.phase === 'roll' ||
                  (k === 0
                    ? !state.remainingDice.includes(d)
                    : state.lastDice![0] === d
                    ? state.remainingDice.filter((x) => x === d).length < 2
                    : !state.remainingDice.includes(d));
                return (
                  <RollingDie
                    key={k}
                    value={d}
                    rolling={rolling}
                    variant={used ? 'used' : 'default'}
                    size={30}
                    rollSeed={rollSeedRef.current + k}
                  />
                );
              })
            )
          ) : (
            <span className="text-xs font-semibold text-slate-400">Roll 2 dice</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {canBearOffNow && (
            <button
              type="button"
              onClick={handleBearOff}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
              Bear Off
            </button>
          )}
          <button
            type="button"
            onClick={handleRoll}
            disabled={!canInteract || state.phase !== 'roll' || rolling}
            className="px-3.5 py-2 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <Dices className="w-3.5 h-3.5" />
            {rolling ? 'Rolling...' : 'Roll'}
          </button>
        </div>
      </div>
    </div>
  );
}
