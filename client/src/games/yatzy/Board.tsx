import { useRef, useState } from 'react';
import { Dices, Home, HelpCircle, Lock, Sparkles, X } from 'lucide-react';
import { RollingDie, useRollAnimation } from '../../components/shared/RollingDie';
import type { GameBoardProps } from '../../types/game';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import {
  calculateCategoryScore,
  CATEGORY_LABELS,
  getUpperSum,
  LOWER_CATEGORIES,
  UPPER_CATEGORIES,
  type YatzyCategory,
  type YatzyColor,
  type YatzyMove,
  type YatzyState,
} from './rules';

const CATEGORY_INFO: Record<YatzyCategory, { desc: string; rule: string }> = {
  ones: { desc: 'Add up every die showing 1.', rule: 'Sum of 1s' },
  twos: { desc: 'Add up every die showing 2.', rule: 'Sum of 2s' },
  threes: { desc: 'Add up every die showing 3.', rule: 'Sum of 3s' },
  fours: { desc: 'Add up every die showing 4.', rule: 'Sum of 4s' },
  fives: { desc: 'Add up every die showing 5.', rule: 'Sum of 5s' },
  sixes: { desc: 'Add up every die showing 6.', rule: 'Sum of 6s' },
  threeKind: { desc: 'At least three dice showing the same face.', rule: 'Sum of all 5 dice' },
  fourKind: { desc: 'At least four dice showing the same face.', rule: 'Sum of all 5 dice' },
  fullHouse: { desc: 'Three of one number and two of another.', rule: 'Fixed: 25 pts' },
  smallStraight: { desc: 'A sequence of 4 consecutive dice.', rule: 'Fixed: 30 pts' },
  largeStraight: { desc: 'A sequence of 5 consecutive dice.', rule: 'Fixed: 40 pts' },
  yatzy: { desc: 'All five dice showing the same face.', rule: 'Fixed: 50 pts (+100 extras)' },
  chance: { desc: 'Any combination — no matching required.', rule: 'Sum of all 5 dice' },
};

const PLAYER_STYLES: Record<
  YatzyColor,
  {
    open: string;
    openHover: string;
    filled: string;
    text: string;
    ring: string;
    stroke: string;
    dot: string;
    activeBorder: string;
  }
> = {
  blue: {
    open: 'bg-indigo-50/90 border-indigo-200 text-indigo-700',
    openHover: 'hover:bg-indigo-100 hover:border-indigo-400',
    filled: 'bg-indigo-100 border-indigo-300 text-indigo-950',
    text: 'text-indigo-700',
    ring: 'text-indigo-600',
    stroke: '#4F46E5',
    dot: 'bg-indigo-600',
    activeBorder: 'ring-2 ring-indigo-400/50',
  },
  red: {
    open: 'bg-rose-50/90 border-rose-200 text-rose-700',
    openHover: 'hover:bg-rose-100 hover:border-rose-400',
    filled: 'bg-rose-100 border-rose-300 text-rose-950',
    text: 'text-rose-700',
    ring: 'text-rose-500',
    stroke: '#F43F5E',
    dot: 'bg-rose-500',
    activeBorder: 'ring-2 ring-rose-400/50',
  },
  emerald: {
    open: 'bg-emerald-50/90 border-emerald-200 text-emerald-700',
    openHover: 'hover:bg-emerald-100 hover:border-emerald-400',
    filled: 'bg-emerald-100 border-emerald-300 text-emerald-950',
    text: 'text-emerald-700',
    ring: 'text-emerald-500',
    stroke: '#10B981',
    dot: 'bg-emerald-500',
    activeBorder: 'ring-2 ring-emerald-400/50',
  },
  amber: {
    open: 'bg-amber-50/90 border-amber-200 text-amber-800',
    openHover: 'hover:bg-amber-100 hover:border-amber-400',
    filled: 'bg-amber-100 border-amber-300 text-amber-950',
    text: 'text-amber-700',
    ring: 'text-amber-500',
    stroke: '#F59E0B',
    dot: 'bg-amber-500',
    activeBorder: 'ring-2 ring-amber-400/50',
  },
};

function MiniDieIcon({ face }: { face: number }) {
  const pips: Record<number, Array<[number, number]>> = {
    1: [[14, 14]],
    2: [[8.5, 8.5], [19.5, 19.5]],
    3: [[8.5, 8.5], [14, 14], [19.5, 19.5]],
    4: [[8.5, 8.5], [19.5, 8.5], [8.5, 19.5], [19.5, 19.5]],
    5: [[8.5, 8.5], [19.5, 8.5], [14, 14], [8.5, 19.5], [19.5, 19.5]],
    6: [[8.5, 7.5], [19.5, 7.5], [8.5, 14], [19.5, 14], [8.5, 20.5], [19.5, 20.5]],
  };
  return (
    <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
      {(pips[face] ?? []).map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.6" fill="#1E293B" />
      ))}
    </svg>
  );
}

function StraightIcon({ size }: { size: 'sm' | 'lg' }) {
  const bars = size === 'sm' ? [4.5, 7, 9.5, 12] : [3.5, 5.5, 7.5, 9.5, 12];
  return (
    <div className="flex flex-col items-center justify-center leading-none gap-[2px]">
      <div className="flex items-end gap-[2px] h-3">
        {bars.map((h, i) => (
          <span
            key={i}
            className="w-[2.5px] rounded-t-sm bg-slate-800"
            style={{ height: `${h}px` }}
          />
        ))}
      </div>
      <span className="text-[7px] font-black tracking-tight text-slate-600 uppercase">
        {size === 'sm' ? 'SM' : 'LG'}
      </span>
    </div>
  );
}

function CategoryBadgeIcon({ category }: { category: YatzyCategory }) {
  switch (category) {
    case 'ones':
      return <MiniDieIcon face={1} />;
    case 'twos':
      return <MiniDieIcon face={2} />;
    case 'threes':
      return <MiniDieIcon face={3} />;
    case 'fours':
      return <MiniDieIcon face={4} />;
    case 'fives':
      return <MiniDieIcon face={5} />;
    case 'sixes':
      return <MiniDieIcon face={6} />;
    case 'threeKind':
      return <span className="text-xs font-black text-slate-900 tracking-tight">3×</span>;
    case 'fourKind':
      return <span className="text-xs font-black text-slate-900 tracking-tight">4×</span>;
    case 'fullHouse':
      return <Home className="w-4 h-4 text-slate-800" strokeWidth={2.4} />;
    case 'smallStraight':
      return <StraightIcon size="sm" />;
    case 'largeStraight':
      return <StraightIcon size="lg" />;
    case 'yatzy':
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" strokeWidth={2.4} />
          <span className="text-[7px] font-black tracking-tight text-amber-700">YATZY</span>
        </div>
      );
    case 'chance':
      return <HelpCircle className="w-4 h-4 text-slate-800" strokeWidth={2.4} />;
  }
}

function UpperBonusCell({
  sum,
  color,
  label,
}: {
  sum: number;
  color: YatzyColor;
  label: string;
}) {
  const style = PLAYER_STYLES[color];
  const unlocked = sum >= 63;

  return (
    <div
      className={[
        'flex-1 min-w-0 h-9 rounded-xl border-2 flex flex-col items-center justify-center leading-none tabular-nums transition-all',
        unlocked ? style.filled : `${style.open} opacity-90`,
      ].join(' ')}
      title={`${label}: ${sum}/63 toward +35 bonus`}
    >
      {unlocked ? (
        <span className="text-[10px] font-black text-emerald-700">+35</span>
      ) : (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-[10px] font-black leading-none">{sum}</span>
          <span className="w-3.5 h-[1.5px] rounded-full bg-current opacity-45 my-[1.5px]" />
          <span className="text-[9px] font-bold leading-none opacity-75">63</span>
        </div>
      )}
    </div>
  );
}

export function YatzyBoard({
  state,
  currentPlayerId,
  players,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<YatzyState, YatzyMove>) {
  const isOngoing = outcome.status === 'ongoing' && !state.winnerId && !state.isDraw;
  const canInteract = !disabled && isOngoing;
  const hasRolled = state.rollsLeft < 3;
  const [infoCategory, setInfoCategory] = useState<YatzyCategory | 'upperBonus' | null>(null);

  const rollKey = hasRolled ? `${currentPlayerId}:${state.rollsLeft}` : null;
  const rolling = useRollAnimation(rollKey, 600);
  const rollSeedRef = useRef(0);
  const prevRollKeyRef = useRef<string | null>(rollKey);
  if (rollKey !== prevRollKeyRef.current) {
    prevRollKeyRef.current = rollKey;
    if (rollKey !== null) {
      rollSeedRef.current += 1;
    }
  }

  const displayedPlayers = state.playerIds.slice(0, 4);
  const rollsUsed = 3 - state.rollsLeft;
  const activeCard = state.scorecards[currentPlayerId];
  if (!activeCard) return null;

  const handleRoll = () => {
    if (!canInteract || state.rollsLeft <= 0 || rolling) return;
    setInfoCategory(null);
    playTapSound(520);
    triggerHaptic(24);
    onMove({ type: 'roll' });
  };

  const handleToggleHold = (idx: number) => {
    if (!canInteract || !hasRolled || state.rollsLeft === 0 || rolling) return;
    playTapSound(state.held[idx] ? 380 : 620);
    triggerHaptic(12);
    onMove({ type: 'toggle_hold', index: idx });
  };

  const handleScore = (category: YatzyCategory) => {
    if (!canInteract || !hasRolled || rolling || activeCard.scores[category] !== undefined) return;
    setInfoCategory(null);
    playTapSound(720);
    triggerHaptic(22);
    onMove({ type: 'score', category });
  };

  const renderRow = (cat: YatzyCategory) => {
    const isInfoOpen = infoCategory === cat;
    const previewForActive =
      hasRolled && activeCard.scores[cat] === undefined
        ? calculateCategoryScore(state.dice, cat)
        : null;

    return (
      <div key={cat} className="flex items-center gap-1.5">
        {/* Tappable Category Badge */}
        <button
          type="button"
          onClick={() => {
            playTapSound(600);
            setInfoCategory((cur) => (cur === cat ? null : cat));
          }}
          aria-label={`Info for ${CATEGORY_LABELS[cat]}`}
          title={`Tap for ${CATEGORY_LABELS[cat]} rules`}
          className={[
            'w-9 h-9 rounded-xl border-2 bg-white flex items-center justify-center shrink-0 transition-all cursor-pointer focus:outline-none',
            isInfoOpen
              ? 'border-accent-500 ring-2 ring-accent-500/25 scale-105'
              : 'border-slate-300/90 hover:border-slate-400 active:scale-95',
          ].join(' ')}
        >
          <CategoryBadgeIcon category={cat} />
        </button>

        {/* Player Score Columns */}
        <div className="flex-1 flex items-center gap-1">
          {displayedPlayers.map((pid) => {
            const color = state.colors[pid] ?? 'blue';
            const style = PLAYER_STYLES[color];
            const card = state.scorecards[pid];
            const val = card?.scores[cat];
            const isFilled = val !== undefined;
            const isActiveCol = pid === currentPlayerId && isOngoing;
            const clickable = isActiveCol && canInteract && hasRolled && !rolling && !isFilled;
            const showPreview = isActiveCol && !isFilled && previewForActive !== null;

            return (
              <button
                key={pid}
                type="button"
                disabled={!clickable}
                onClick={() => handleScore(cat)}
                aria-label={`${CATEGORY_LABELS[cat]} for ${players.find((p) => p.id === pid)?.name ?? pid}`}
                className={[
                  'flex-1 h-9 rounded-xl border-2 flex items-center justify-center text-xs font-black tabular-nums transition-all focus:outline-none',
                  isFilled
                    ? style.filled
                    : clickable
                    ? `${style.open} ${style.openHover} cursor-pointer ${
                        previewForActive && previewForActive > 0 ? style.activeBorder : ''
                      }`
                    : `${style.open} opacity-65 cursor-default`,
                ].join(' ')}
              >
                {isFilled ? (
                  val
                ) : showPreview ? (
                  <span className={previewForActive > 0 ? 'opacity-90' : 'opacity-40'}>
                    {previewForActive}
                  </span>
                ) : (
                  ''
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const selectedInfo =
    infoCategory === 'upperBonus'
      ? {
          desc: 'Score 63 or more across the Upper section (1s through 6s) to earn a +35 point bonus.',
          rule: 'Target: 63 pts → +35 pts',
        }
      : infoCategory
      ? CATEGORY_INFO[infoCategory]
      : null;
  const selectedPreview =
    infoCategory &&
    infoCategory !== 'upperBonus' &&
    hasRolled &&
    activeCard.scores[infoCategory] === undefined
      ? calculateCategoryScore(state.dice, infoCategory)
      : null;
  const activeUpperSum = getUpperSum(activeCard);

  return (
    <div className="space-y-2.5">
      {/* Status */}
      <div className="px-3 py-1 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-700 text-center max-w-[380px] mx-auto truncate">
        {state.statusNote}
      </div>

      {/* Unified Interactive Scorecard */}
      <div className="relative w-full max-w-[380px] mx-auto rounded-3xl bg-white border-2 border-slate-200/90 shadow-sm p-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          {/* Upper Section */}
          <div className="space-y-1.5">
            {UPPER_CATEGORIES.map(renderRow)}

            {/* Row 7: Upper Bonus +35 cells matching Upper column layout & player colors */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playTapSound(600);
                  setInfoCategory((cur) => (cur === 'upperBonus' ? null : 'upperBonus'));
                }}
                aria-label="Info for Upper Bonus"
                title="Tap for Upper Bonus rules"
                className={[
                  'w-9 h-9 rounded-xl border-2 bg-white flex flex-col items-center justify-center leading-none shrink-0 transition-all cursor-pointer focus:outline-none',
                  infoCategory === 'upperBonus'
                    ? 'border-accent-500 ring-2 ring-accent-500/25 scale-105'
                    : 'border-slate-300/90 hover:border-slate-400 active:scale-95',
                ].join(' ')}
              >
                <span className="text-[10px] font-black text-emerald-600 leading-none">+35</span>
                <span className="text-[7px] font-bold text-slate-500 uppercase leading-none mt-0.5">pts</span>
              </button>

              <div className="flex-1 min-w-0 flex items-center gap-1">
                {displayedPlayers.map((pid) => {
                  const card = state.scorecards[pid];
                  const name = players.find((p) => p.id === pid)?.name ?? 'Player';
                  return (
                    <UpperBonusCell
                      key={pid}
                      sum={card ? getUpperSum(card) : 0}
                      color={state.colors[pid] ?? 'blue'}
                      label={name}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Lower Section */}
          <div className="space-y-1.5">
            {LOWER_CATEGORIES.map(renderRow)}
          </div>
        </div>

        {/* Category Info Popover */}
        {infoCategory && selectedInfo && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-slate-900/15 backdrop-blur-[1px] p-4"
            onClick={() => setInfoCategory(null)}
          >
            <div
              className="w-full max-w-[260px] rounded-2xl bg-white border border-slate-200 shadow-xl p-3.5 space-y-1.5 animate-pop-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center leading-none shrink-0">
                    {infoCategory === 'upperBonus' ? (
                      <>
                        <span className="text-[10px] font-black text-emerald-600 leading-none">+35</span>
                        <span className="text-[7px] font-bold text-slate-500 uppercase leading-none mt-0.5">pts</span>
                      </>
                    ) : (
                      <CategoryBadgeIcon category={infoCategory} />
                    )}
                  </div>
                  <div className="text-sm font-black text-slate-900">
                    {infoCategory === 'upperBonus' ? 'Upper Bonus' : CATEGORY_LABELS[infoCategory]}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInfoCategory(null)}
                  aria-label="Close category info"
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-snug">{selectedInfo.desc}</p>
              <div className="flex items-center justify-between pt-1 text-[11px] font-bold">
                <span className="text-slate-500">{selectedInfo.rule}</span>
                {infoCategory === 'upperBonus' ? (
                  <span className="text-emerald-600 tabular-nums">
                    {activeUpperSum >= 63 ? 'Unlocked: +35 pts' : `Current: ${activeUpperSum}/63`}
                  </span>
                ) : (
                  selectedPreview !== null && (
                    <span className="text-emerald-600 tabular-nums">
                      Current: +{selectedPreview}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5 Dice Slots */}
      <div className="w-full max-w-[380px] mx-auto flex items-center justify-between gap-1.5 px-1">
        {state.dice.map((val, idx) => {
          const held = state.held[idx];
          const holdable = canInteract && hasRolled && state.rollsLeft > 0 && !rolling;

          if (!hasRolled) {
            return (
              <div
                key={idx}
                className="w-14 h-14 sm:w-[58px] sm:h-[58px] rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-300"
                aria-hidden="true"
              >
                <span className="text-lg font-black">✦</span>
              </div>
            );
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={!holdable}
              onClick={() => handleToggleHold(idx)}
              aria-label={`Die ${idx + 1}: ${val}${held ? ' held' : ''}`}
              className={[
                'relative flex flex-col items-center justify-center w-14 h-14 sm:w-[58px] sm:h-[58px] rounded-2xl transition-all focus:outline-none',
                holdable ? 'cursor-pointer hover:-translate-y-0.5 active:scale-95' : 'cursor-default',
                held ? '-translate-y-1' : '',
              ].join(' ')}
            >
              <RollingDie
                value={val}
                rolling={rolling && !held}
                variant={held ? 'held' : 'default'}
                size={52}
                rollSeed={rollSeedRef.current + idx}
              />
              {held && (
                <span className="absolute -bottom-2 px-1.5 py-[1px] rounded-full bg-amber-500 text-white inline-flex items-center gap-0.5 text-[7.5px] font-black shadow-xs">
                  <Lock className="w-2 h-2" />
                  HOLD
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Prominent Roll Button with 1-2-3 Roll Counter Badges */}
      <div className="w-full max-w-[380px] mx-auto pt-0.5">
        <button
          type="button"
          onClick={handleRoll}
          disabled={!canInteract || state.rollsLeft <= 0 || rolling}
          className="w-full py-2.5 px-4 rounded-2xl bg-accent-600 hover:bg-accent-700 disabled:opacity-45 text-white text-sm font-black inline-flex items-center justify-center gap-2.5 shadow-sm transition-colors"
        >
          <Dices className="w-4 h-4" />
          <span className="tracking-wide uppercase">
            {rolling ? 'Rolling...' : state.rollsLeft === 0 ? 'Pick a score above' : 'Roll'}
          </span>
          <span className="inline-flex items-center gap-1 ml-1">
            {[1, 2, 3].map((num) => {
              const spent = num <= rollsUsed;
              return (
                <span
                  key={num}
                  className={[
                    'w-5 h-5 rounded-md border text-[10px] font-black inline-flex items-center justify-center tabular-nums transition-all',
                    spent
                      ? 'bg-white/20 border-white/30 text-white/60 line-through'
                      : 'bg-white text-accent-700 border-white shadow-xs',
                  ].join(' ')}
                >
                  {num}
                </span>
              );
            })}
          </span>
        </button>
        <div className="text-center text-[10.5px] font-medium text-slate-500 mt-1.5">
          Tap any category icon for rules · Tap dice to hold between rolls.
        </div>
      </div>
    </div>
  );
}
