import { useEffect, useRef, useState } from 'react';
import type { GameBoardProps } from '../../types/game.ts';
import {
  BASELINE_MAX_X,
  BASELINE_MIN_X,
  CARROM_POCKET_R,
  CARROM_POCKETS,
  CARROM_SIZE,
  COIN_R,
  findClosestValidStrikerX,
  getBaselineY,
  isValidStrikerX,
  PLAY_MAX,
  PLAY_MIN,
  simulateCarromShot,
  STRIKER_R,
  type CarromCoin,
  type CarromMove,
  type CarromState,
} from './rules.ts';

const MAX_PULL_DIST = 56;
const MIN_PULL_DIST = 8;

type GestureMode = 'idle' | 'charging';

function getBarColor(filledBars: number): string {
  if (filledBars <= 3) return '#10B981'; // Green (low)
  if (filledBars <= 7) return '#F59E0B'; // Amber/Yellow (medium)
  return '#EF4444'; // Red (high)
}

export function CarromBoard({
  state,
  viewerPlayerId,
  players,
  outcome,
  disabled,
  onMove,
  onVisualBusyChange,
  onVisualSettled,
}: GameBoardProps<CarromState, CarromMove>) {
  const onVisualSettledRef = useRef(onVisualSettled);
  onVisualSettledRef.current = onVisualSettled;
  const svgRef = useRef<SVGSVGElement>(null);
  const isVsBot = players.some((p) => p.id === 'bot');
  const isPassAndPlay = players[1]?.id === 'local-p2';

  const canInteract = !disabled && outcome.status === 'ongoing' && !state.winnerId;
  const isBotTurn =
    !state.winnerId && outcome.status === 'ongoing' && state.currentPlayerId === 'bot';

  const baselineY = getBaselineY(state, state.currentPlayerId);
  const [rawStrikerX, setRawStrikerX] = useState(100);
  const [settledSeq, setSettledSeq] = useState(state.shotSeq);
  const [animFrame, setAnimFrame] = useState<{
    coins: CarromCoin[];
    striker: { x: number; y: number; pocketed: boolean };
  } | null>(null);

  const [gesture, setGesture] = useState<GestureMode>('idle');
  const [dragPt, setDragPt] = useState<{ x: number; y: number } | null>(null);

  const [botAimPreview, setBotAimPreview] = useState<{
    strikerX: number;
    angle: number;
    power: number;
  } | null>(null);

  const isAnimating = state.shotSeq > settledSeq && Boolean(state.lastShot);

  useEffect(() => {
    onVisualBusyChange?.(isAnimating);
  }, [isAnimating, onVisualBusyChange]);

  useEffect(() => {
    return () => {
      onVisualBusyChange?.(false);
    };
  }, [onVisualBusyChange]);
  // Hold Pass & Play rotation on the shooter's side until the entire shot animation completes
  const boardTurnId = isAnimating && state.lastShot ? state.lastShot.playerId : state.currentPlayerId;

  // Solo vs Bot: rotate if Bot broke first so Human is ALWAYS at the bottom in every round.
  // Pass & Play: always rotate so the active shooter is at the bottom right above the slider.
  // Online Room: rotate if local viewer is Player 2 so each phone sees their own baseline at bottom.
  const rotateBoard = isVsBot
    ? state.playerIds[0] === 'bot'
    : isPassAndPlay
    ? boardTurnId === state.playerIds[1]
    : viewerPlayerId === state.playerIds[1];

  const [visualRotationDeg, setVisualRotationDeg] = useState<number>(rotateBoard ? 180 : 0);
  const visualRotationRef = useRef(visualRotationDeg);
  visualRotationRef.current = visualRotationDeg;
  const isRotating = Math.abs(visualRotationDeg - (rotateBoard ? 180 : 0)) > 0.5;

  useEffect(() => {
    const target = rotateBoard ? 180 : 0;
    const start = visualRotationRef.current;
    if (Math.abs(start - target) < 0.5) {
      setVisualRotationDeg(target);
      return;
    }
    let t0: number | null = null;
    let raf = 0;
    const dur = 450;
    const tick = (ts: number) => {
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / dur);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setVisualRotationDeg(start + (target - start) * ease);
      if (p < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        setVisualRotationDeg(target);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [rotateBoard]);
  // Allow free pixel-to-pixel slider movement along the baseline track; resolve overlap cleanly when striking
  const sliderX = Math.max(BASELINE_MIN_X, Math.min(BASELINE_MAX_X, rawStrikerX));
  const strikerSpotValid = isValidStrikerX(state.coins, sliderX, baselineY);
  const launchStrikerX = strikerSpotValid
    ? sliderX
    : findClosestValidStrikerX(state.coins, sliderX, baselineY);

  useEffect(() => {
    if (state.shotSeq < settledSeq) {
      setSettledSeq(state.shotSeq);
      setAnimFrame(null);
    }
  }, [state.shotSeq, settledSeq]);

  useEffect(() => {
    setRawStrikerX(findClosestValidStrikerX(state.coins, 100, baselineY));
    setGesture('idle');
    setDragPt(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentPlayerId, state.shotSeq]);

  useEffect(() => {
    const shot = state.lastShot;
    if (!shot || state.shotSeq <= settledSeq) return;

    const sim = simulateCarromShot(
      shot.startCoins,
      shot.strikerX,
      shot.strikerY,
      shot.angle,
      shot.power,
      true
    );
    if (sim.frames.length <= 1) {
      setSettledSeq(state.shotSeq);
      setAnimFrame(null);
      onVisualSettledRef.current?.();
      return;
    }

    const totalMs = Math.max(180, Math.min(2200, sim.frames.length * 14));
    let startTs: number | null = null;
    let raf = 0;

    const tick = (ts: number) => {
      if (startTs === null) startTs = ts;
      const progress = Math.min(1, (ts - startTs) / totalMs);
      const idx = Math.min(sim.frames.length - 1, Math.floor(progress * (sim.frames.length - 1)));
      setAnimFrame(sim.frames[idx]);
      if (progress < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        setAnimFrame(null);
        setSettledSeq(state.shotSeq);
        onVisualSettledRef.current?.();
      }
    };

    raf = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(raf);
    };
  }, [state.shotSeq, state.lastShot, settledSeq]);

  useEffect(() => {
    if (!isBotTurn || isAnimating) {
      setBotAimPreview(null);
      return;
    }
    const botY = getBaselineY(state, 'bot');
    const blackCoins = state.coins.filter((c) => c.color === 'black' && !c.pocketed);
    const target = blackCoins[0] ?? { x: 100, y: 100 };
    const startX = findClosestValidStrikerX(state.coins, 100, botY);
    const goalX = findClosestValidStrikerX(
      state.coins,
      Math.max(BASELINE_MIN_X, Math.min(BASELINE_MAX_X, target.x + (target.x < 100 ? 18 : -18))),
      botY
    );
    const targetAngle = Math.atan2(target.y - botY, target.x - goalX);

    let startTs: number | null = null;
    let raf = 0;

    const tick = (ts: number) => {
      if (startTs === null) startTs = ts;
      const elapsed = ts - startTs;
      const slideT = Math.min(1, elapsed / 850);
      const easeSlide = 1 - Math.pow(1 - slideT, 3);
      const sx = findClosestValidStrikerX(
        state.coins,
        startX + (goalX - startX) * easeSlide,
        botY
      );

      const aimT = Math.max(0, Math.min(1, (elapsed - 650) / 1100));
      const sweepOffset = Math.sin(aimT * Math.PI * 1.6) * (1 - aimT) * 0.45;
      const angle = targetAngle + sweepOffset;
      const chargeT = Math.max(0, Math.min(1, (elapsed - 1100) / 850));
      const power = chargeT > 0 ? 0.22 + chargeT * 0.56 : 0;

      setBotAimPreview({ strikerX: sx, angle, power });
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(raf);
      setBotAimPreview(null);
    };
  }, [isBotTurn, isAnimating, state]);

  const toBoardCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const vx = ((clientX - rect.left) / rect.width) * CARROM_SIZE;
    const vy = ((clientY - rect.top) / rect.height) * CARROM_SIZE;
    return rotateBoard ? { x: CARROM_SIZE - vx, y: CARROM_SIZE - vy } : { x: vx, y: vy };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!canInteract || isAnimating || isRotating) return;
    const pt = toBoardCoords(e.clientX, e.clientY);
    if (!pt) return;

    const distToStriker = Math.hypot(pt.x - sliderX, pt.y - baselineY);
    const onBaselineRail =
      Math.abs(pt.y - baselineY) <= 19 &&
      pt.x >= BASELINE_MIN_X - 8 &&
      pt.x <= BASELINE_MAX_X + 8;

    if (distToStriker <= STRIKER_R * 2.8 || onBaselineRail) {
      if (!strikerSpotValid) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setGesture('charging');
      setDragPt(pt);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!canInteract || isAnimating) return;
    const pt = toBoardCoords(e.clientX, e.clientY);
    if (!pt) return;

    if (gesture === 'charging') {
      setDragPt(pt);
    }
  };

  const finishPointer = () => {
    if (gesture === 'charging' && dragPt && canInteract && !isAnimating) {
      const dx = launchStrikerX - dragPt.x;
      const dy = baselineY - dragPt.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= MIN_PULL_DIST) {
        const power = Math.max(
          0.15,
          Math.min(1, 0.15 + ((dist - MIN_PULL_DIST) / (MAX_PULL_DIST - MIN_PULL_DIST)) * 0.85)
        );
        const angle = Math.atan2(dy, dx);
        onMove({ type: 'strike', strikerX: launchStrikerX, angle, power });
      }
    }
    setGesture('idle');
    setDragPt(null);
  };

  const displayedCoins =
    animFrame?.coins ?? (isAnimating && state.lastShot ? state.lastShot.startCoins : state.coins);
  const displayedStriker = animFrame
    ? animFrame.striker
    : isAnimating && state.lastShot
    ? { x: state.lastShot.strikerX, y: state.lastShot.strikerY, pocketed: false }
    : botAimPreview
    ? { x: botAimPreview.strikerX, y: baselineY, pocketed: false }
    : { x: sliderX, y: baselineY, pocketed: false };

  const activePull =
    gesture === 'charging' && dragPt
      ? (() => {
          const dx = launchStrikerX - dragPt.x;
          const dy = baselineY - dragPt.y;
          const dist = Math.hypot(dx, dy);
          if (dist < MIN_PULL_DIST) {
            return { angle: -Math.PI / 2, power: 0, tailX: dragPt.x, tailY: dragPt.y, active: false };
          }
          const power = Math.max(
            0.15,
            Math.min(1, 0.15 + ((dist - MIN_PULL_DIST) / (MAX_PULL_DIST - MIN_PULL_DIST)) * 0.85)
          );
          const clampedDist = Math.min(MAX_PULL_DIST, dist);
          const angle = Math.atan2(dy, dx);
          return {
            angle,
            power,
            tailX: launchStrikerX - Math.cos(angle) * clampedDist,
            tailY: baselineY - Math.sin(angle) * clampedDist,
            active: true,
          };
        })()
      : null;

  const renderDirectionArrow = (
    sx: number,
    sy: number,
    angle: number,
    power: number,
    tailX?: number,
    tailY?: number
  ) => {
    const launchLen = 36 + power * 54;
    const fx = sx + Math.cos(angle) * launchLen;
    const fy = sy + Math.sin(angle) * launchLen;
    const wing = 4.2;
    const backAngle = angle + Math.PI;
    const w1x = fx + Math.cos(backAngle + 0.45) * wing;
    const w1y = fy + Math.sin(backAngle + 0.45) * wing;
    const w2x = fx + Math.cos(backAngle - 0.45) * wing;
    const w2y = fy + Math.sin(backAngle - 0.45) * wing;

    return (
      <g className="pointer-events-none">
        {tailX !== undefined && tailY !== undefined && (
          <>
            <line
              x1={tailX}
              y1={tailY}
              x2={sx}
              y2={sy}
              stroke="#64748B"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle cx={tailX} cy={tailY} r="2.8" fill="#FFFFFF" stroke="#64748B" strokeWidth="1" />
          </>
        )}

        <line
          x1={sx}
          y1={sy}
          x2={fx}
          y2={fy}
          stroke="#1E293B"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <polyline
          points={`${w1x.toFixed(1)},${w1y.toFixed(1)} ${fx.toFixed(1)},${fy.toFixed(1)} ${w2x.toFixed(1)},${w2y.toFixed(1)}`}
          fill="none"
          stroke="#1E293B"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  };

  // Screen-space coordinates for vertical stepped volume bar so it ALWAYS fills upward bottom-to-top
  const meterInfo = activePull?.active
    ? { bx: launchStrikerX, by: baselineY, power: activePull.power }
    : botAimPreview && botAimPreview.power > 0
    ? { bx: botAimPreview.strikerX, by: baselineY, power: botAimPreview.power }
    : null;

  const displaySliderValue = rotateBoard
    ? BASELINE_MIN_X + BASELINE_MAX_X - sliderX
    : sliderX;

  return (
    <div className="space-y-2">
      {/* Status bar */}
      <div className="flex items-center justify-center max-w-[360px] mx-auto px-3 py-1.5 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-700">
        <span className="truncate text-center">
          {isBotTurn
            ? 'Bot is lining up its shot...'
            : !strikerSpotValid && canInteract && !isAnimating
            ? 'Use the slider to move striker off coin'
            : gesture === 'charging'
            ? activePull?.active
              ? 'Move closer to reduce strength · release to strike'
              : 'Pull back to aim & set power (release here to cancel)'
            : state.statusNote}
        </span>
      </div>

      {/* Interactive Carrom Board SVG */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${CARROM_SIZE} ${CARROM_SIZE}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        className="w-full max-w-[360px] max-h-[58dvh] mx-auto aspect-square select-none touch-none rounded-2xl shadow-sm"
        role="img"
        aria-label="Carrom board"
      >
        <g transform={visualRotationDeg !== 0 ? `rotate(${visualRotationDeg.toFixed(1)} 100 100)` : undefined}>
          <rect x="0" y="0" width={CARROM_SIZE} height={CARROM_SIZE} rx="16" fill="#78350F" stroke="#451A03" strokeWidth="2" />
          <rect
            x={14}
            y={14}
            width={CARROM_SIZE - 28}
            height={CARROM_SIZE - 28}
            rx="8"
            fill="#FEF3C7"
            stroke="#FDE68A"
            strokeWidth="1.2"
          />

          {CARROM_POCKETS.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={CARROM_POCKET_R} fill="#0F172A" />
          ))}

          {/* Active player baseline slider rail highlight */}
          {canInteract && !isAnimating && (
            <rect
              x={BASELINE_MIN_X - 2}
              y={baselineY - 4.5}
              width={BASELINE_MAX_X - BASELINE_MIN_X + 4}
              height="9"
              rx="4.5"
              fill="#F59E0B"
              fillOpacity="0.18"
            />
          )}

          {/* Classic staggered double-line Carrom baselines */}
          {[34, 166].map((by, idx) => (
            <g key={idx}>
              <line
                x1={BASELINE_MIN_X}
                y1={by - 3.2}
                x2={BASELINE_MAX_X}
                y2={by - 3.2}
                stroke="#B45309"
                strokeWidth="1"
              />
              <line
                x1={BASELINE_MIN_X}
                y1={by + 3.2}
                x2={BASELINE_MAX_X}
                y2={by + 3.2}
                stroke="#B45309"
                strokeWidth="1.4"
              />
              <circle cx={BASELINE_MIN_X} cy={by} r="3.4" fill="#DC2626" />
              <circle cx={BASELINE_MAX_X} cy={by} r="3.4" fill="#DC2626" />
            </g>
          ))}

          <circle cx="100" cy="100" r="22" stroke="#DC2626" strokeOpacity="0.4" strokeWidth="1.3" fill="none" />
          <circle cx="100" cy="100" r="7" fill="#DC2626" fillOpacity="0.14" />

          {[
            [PLAY_MIN + 18, PLAY_MIN + 18, 66, 66],
            [PLAY_MAX - 18, PLAY_MIN + 18, 134, 66],
            [PLAY_MIN + 18, PLAY_MAX - 18, 66, 134],
            [PLAY_MAX - 18, PLAY_MAX - 18, 134, 134],
          ].map(([x1, y1, x2, y2], idx) => (
            <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#B45309" strokeOpacity="0.22" strokeWidth="1" />
          ))}

          {displayedCoins.map((c) => {
            if (c.pocketed) return null;
            const fill = c.color === 'queen' ? '#E11D48' : c.color === 'white' ? '#FFFFFF' : '#1E293B';
            const stroke = c.color === 'queen' ? '#9F1239' : c.color === 'white' ? '#94A3B8' : '#475569';
            return (
              <g key={c.id}>
                <circle cx={c.x} cy={c.y} r={COIN_R} fill={fill} stroke={stroke} strokeWidth="1" />
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={COIN_R * 0.48}
                  fill="none"
                  stroke={c.color === 'black' ? '#64748B' : stroke}
                  strokeOpacity="0.5"
                  strokeWidth="0.7"
                />
              </g>
            );
          })}

          {activePull && activePull.active &&
            renderDirectionArrow(
              launchStrikerX,
              baselineY,
              activePull.angle,
              activePull.power,
              activePull.tailX,
              activePull.tailY
            )}
          {botAimPreview && botAimPreview.power > 0 &&
            renderDirectionArrow(
              botAimPreview.strikerX,
              baselineY,
              botAimPreview.angle,
              botAimPreview.power
            )}

          {!displayedStriker.pocketed && (
            <g className={canInteract && !isAnimating ? 'cursor-grab active:cursor-grabbing' : ''}>
              <circle
                cx={displayedStriker.x}
                cy={displayedStriker.y}
                r={STRIKER_R}
                fill="#4F46E5"
                stroke={!strikerSpotValid && canInteract && !isAnimating ? '#EF4444' : '#C7D2FE'}
                strokeWidth={!strikerSpotValid && canInteract && !isAnimating ? '2' : '1.6'}
              />
              <circle cx={displayedStriker.x} cy={displayedStriker.y} r="2.2" fill="#FFFFFF" />
            </g>
          )}
        </g>

        {/* Screen-space vertical stepped volume bar (always upright bottom-to-top) */}
        {meterInfo && (() => {
          const sx = rotateBoard ? CARROM_SIZE - meterInfo.bx : meterInfo.bx;
          const sy = rotateBoard ? CARROM_SIZE - meterInfo.by : meterInfo.by;
          const filledBars = Math.max(1, Math.min(10, Math.round(meterInfo.power * 10)));
          const activeBarColor = getBarColor(filledBars);
          const barX = sx > 100 ? sx - 24 : sx + 16;
          const barBottomY = sy > 100 ? sy - 4 : sy + 40;
          return (
            <g className="pointer-events-none">
              {Array.from({ length: 10 }, (_, idx) => {
                const lit = idx < filledBars;
                const yPos = barBottomY - (idx + 1) * 3.8;
                return (
                  <rect
                    key={idx}
                    x={barX}
                    y={yPos}
                    width="8"
                    height="2.4"
                    rx="0.8"
                    fill={lit ? activeBarColor : '#94A3B8'}
                    fillOpacity={lit ? 0.95 : 0.35}
                  />
                );
              })}
            </g>
          );
        })()}
      </svg>

      {/* Permanent single bottom striker position slider (zero layout shift) */}
      <div className="max-w-[300px] mx-auto pt-1 space-y-1">
        <div
          className={[
            'relative h-8 rounded-full bg-amber-100 border-2 border-amber-700/60 shadow-inner flex items-center px-3',
            canInteract && !isAnimating && !isRotating ? 'opacity-100' : 'opacity-45',
          ].join(' ')}
        >
          {/* Baseline guide line */}
          <div className="absolute inset-x-4 h-[2px] bg-amber-700/35 rounded-full pointer-events-none" />
          <span className="absolute left-3 w-2 h-2 rounded-full bg-rose-500/80 pointer-events-none" />
          <span className="absolute right-3 w-2 h-2 rounded-full bg-rose-500/80 pointer-events-none" />

          <input
            type="range"
            min={BASELINE_MIN_X}
            max={BASELINE_MAX_X}
            step={0.5}
            value={displaySliderValue}
            disabled={!canInteract || isAnimating || isRotating}
            onChange={(e) => {
              const v = Number(e.target.value);
              const nextX = rotateBoard ? BASELINE_MIN_X + BASELINE_MAX_X - v : v;
              setRawStrikerX(Math.max(BASELINE_MIN_X, Math.min(BASELINE_MAX_X, nextX)));
            }}
            aria-label="Striker position slider"
            className="relative z-10 w-full h-full appearance-none bg-transparent cursor-pointer disabled:cursor-default [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-indigo-600 [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-indigo-600 [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:shadow-md"
          />
        </div>
        <p className="text-[11px] text-center text-slate-500">
          {outcome.status !== 'ongoing' || state.winnerId
            ? isAnimating
              ? 'Finishing shot...'
              : 'Match finished'
            : canInteract && !isAnimating
            ? 'Slide below to position · Pull striker back to aim & shoot'
            : isBotTurn
            ? 'Opponent is taking their shot'
            : isAnimating
            ? 'Shot in progress...'
            : 'Waiting for opponent\'s shot...'}
        </p>
      </div>
    </div>
  );
}
