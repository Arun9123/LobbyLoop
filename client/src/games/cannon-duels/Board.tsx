import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Fuel } from 'lucide-react';
import type { GameBoardProps } from '../../types/game.ts';
import {
  BATTLE_H,
  BATTLE_W,
  BLAST_R,
  FUEL_PER_PX,
  getTankBounds,
  getTerrainY,
  TOTAL_FUEL,
  type CannonDuelsState,
  type CannonMove,
} from './rules.ts';

const MAX_SKY_DRAG = 112;
const MIN_SKY_DRAG = 12;

function getBarColor(filledBars: number): string {
  if (filledBars <= 3) return '#10B981'; // Green (low)
  if (filledBars <= 7) return '#F59E0B'; // Amber/Yellow (medium)
  return '#EF4444'; // Red (high)
}

export function CannonDuelsBoard({
  state,
  currentPlayerId,
  viewerPlayerId,
  outcome,
  disabled,
  onMove,
  onVisualSettled,
}: GameBoardProps<CannonDuelsState, CannonMove>) {
  const onVisualSettledRef = useRef(onVisualSettled);
  onVisualSettledRef.current = onVisualSettled;
  const svgRef = useRef<SVGSVGElement>(null);
  const canInteract = !disabled && outcome.status === 'ongoing' && !state.winnerId && !state.isDraw;
  const isBotTurn =
    !state.winnerId && !state.isDraw && outcome.status === 'ongoing' && state.currentPlayerId === 'bot';

  const controlledId =
    viewerPlayerId && state.tanks[viewerPlayerId]
      ? viewerPlayerId
      : currentPlayerId && state.tanks[currentPlayerId]
      ? currentPlayerId
      : state.currentPlayerId;
  const myTank = state.tanks[controlledId] ?? state.tanks[state.playerIds[0]];

  // Live driving position while holding Left / Right pedal
  const [driveDir, setDriveDir] = useState<-1 | 1 | null>(null);
  const [liveDriveX, setLiveDriveX] = useState<number | null>(null);
  const liveDriveXRef = useRef<number | null>(null);

  // Smooth animated tank X positions when state.tanks[pid].x changes
  const [visualTankX, setVisualTankX] = useState<Record<string, number>>({
    [state.playerIds[0]]: state.tanks[state.playerIds[0]].x,
    [state.playerIds[1]]: state.tanks[state.playerIds[1]].x,
  });
  const visualTankXRef = useRef(visualTankX);
  visualTankXRef.current = visualTankX;

  // Immediate open-sky drag aiming (no hold freeze, full 5°..85° range)
  const [isAiming, setIsAiming] = useState(false);
  const [dragPt, setDragPt] = useState<{ x: number; y: number } | null>(null);

  // Bot live angle + power sweep preview during its ~2s turn
  const [botPreview, setBotPreview] = useState<{ angleDeg: number; power: number } | null>(null);

  // Projectile flight + crater impact animation
  const [settledSeq, setSettledSeq] = useState(state.shotSeq);
  const [animProjectile, setAnimProjectile] = useState<{
    x: number;
    y: number;
    impact?: { x: number; y: number };
  } | null>(null);

  useEffect(() => {
    if (state.shotSeq < settledSeq) {
      setSettledSeq(state.shotSeq);
      setAnimProjectile(null);
    }
  }, [state.shotSeq, settledSeq]);

  const p0X = state.tanks[state.playerIds[0]].x;
  const p1X = state.tanks[state.playerIds[1]].x;
  useEffect(() => {
    const start0 = visualTankXRef.current[state.playerIds[0]] ?? p0X;
    const start1 = visualTankXRef.current[state.playerIds[1]] ?? p1X;
    if (Math.abs(start0 - p0X) < 0.2 && Math.abs(start1 - p1X) < 0.2) {
      setVisualTankX({ [state.playerIds[0]]: p0X, [state.playerIds[1]]: p1X });
      return;
    }

    let t0: number | null = null;
    let raf = 0;
    const dur = 520;
    const tick = (ts: number) => {
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      setVisualTankX({
        [state.playerIds[0]]: start0 + (p0X - start0) * ease,
        [state.playerIds[1]]: start1 + (p1X - start1) * ease,
      });
      if (p < 1) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [p0X, p1X, state.playerIds]);

  useEffect(() => {
    if (driveDir === null || !canInteract) return;
    const { minX, maxX } = getTankBounds(state.playerIds, controlledId);
    const startX = liveDriveXRef.current ?? myTank.x;
    let curX = startX;
    let lastTs: number | null = null;
    let raf = 0;

    const tick = (ts: number) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const usedFuel = Math.abs(curX - myTank.x) * FUEL_PER_PX;
      const remFuel = Math.max(0, myTank.fuelLeft - usedFuel);
      if (remFuel > 0.2) {
        const step = driveDir * 44 * dt;
        const maxStep = remFuel / FUEL_PER_PX;
        const clampedStep =
          Math.abs(step) > maxStep ? Math.sign(step) * maxStep : step;
        curX = Math.max(minX, Math.min(maxX, curX + clampedStep));
        liveDriveXRef.current = curX;
        setLiveDriveX(curX);
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [driveDir, canInteract, controlledId, myTank.x, myTank.fuelLeft, state.playerIds]);

  useEffect(() => {
    const shot = state.lastShot;
    if (!shot || state.shotSeq <= settledSeq) return;

    const pts: Array<{ x: number; y: number }> = [];
    let x = shot.startX;
    let y = shot.startY;
    const vx = shot.vx;
    let vy = shot.vy;
    for (let i = 0; i < 320; i++) {
      vy += 0.21;
      x += vx;
      y += vy;
      pts.push({ x, y });
      if (Math.hypot(x - shot.impactX, y - shot.impactY) < Math.hypot(vx, vy) + 1.5) break;
      if (x < -12 || x > BATTLE_W + 12 || y > BATTLE_H + 12) break;
    }
    pts.push({ x: shot.impactX, y: shot.impactY });

    const flightMs = Math.max(160, Math.min(1400, pts.length * 12));
    let startTs: number | null = null;
    let raf = 0;
    let timeout = 0;

    const tick = (ts: number) => {
      if (startTs === null) startTs = ts;
      const progress = Math.min(1, (ts - startTs) / flightMs);
      if (progress < 1) {
        const idx = Math.min(pts.length - 1, Math.floor(progress * (pts.length - 1)));
        setAnimProjectile({ x: pts[idx].x, y: pts[idx].y });
        raf = window.requestAnimationFrame(tick);
      } else {
        setAnimProjectile({
          x: shot.impactX,
          y: shot.impactY,
          impact: { x: shot.impactX, y: shot.impactY },
        });
        timeout = window.setTimeout(() => {
          setAnimProjectile(null);
          setSettledSeq(state.shotSeq);
          onVisualSettledRef.current?.();
        }, 360);
      }
    };

    raf = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timeout);
    };
  }, [state.shotSeq, state.lastShot, settledSeq]);

  useEffect(() => {
    if (!isBotTurn || animProjectile) {
      setBotPreview(null);
      return;
    }
    const baseAngle = state.tanks['bot']?.angleDeg ?? 45;
    const basePower = state.tanks['bot']?.power ?? 62;
    let t0: number | null = null;
    let raf = 0;
    const tick = (ts: number) => {
      if (t0 === null) t0 = ts;
      const s = (ts - t0) / 1000;
      const angleDeg = Math.max(15, Math.min(78, Math.round(baseAngle + Math.sin(s * 3.1) * 16)));
      const power = Math.max(25, Math.min(92, Math.round(basePower + Math.cos(s * 2.5) * 18)));
      setBotPreview({ angleDeg, power });
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(raf);
      setBotPreview(null);
    };
  }, [isBotTurn, animProjectile, state.tanks]);

  const stopDriving = () => {
    const dest = liveDriveXRef.current;
    setDriveDir(null);
    liveDriveXRef.current = null;
    setLiveDriveX(null);
    if (dest !== null && Math.abs(dest - myTank.x) >= 0.4) {
      onMove({ type: 'move', toX: Math.round(dest * 10) / 10 });
    }
  };

  const toSvg = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * BATTLE_W,
      y: ((clientY - rect.top) / rect.height) * BATTLE_H,
    };
  };

  const displayedFuel =
    liveDriveX !== null
      ? Math.max(0, myTank.fuelLeft - Math.abs(liveDriveX - myTank.x) * FUEL_PER_PX)
      : myTank.fuelLeft;

  const myVisualX = liveDriveX ?? visualTankX[controlledId] ?? myTank.x;
  const myVisualY = getTerrainY(state.terrain, myVisualX) - 5;

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!canInteract || animProjectile) return;
    const pt = toSvg(e.clientX, e.clientY);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsAiming(true);
    setDragPt(pt);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isAiming || !canInteract || animProjectile) return;
    const pt = toSvg(e.clientX, e.clientY);
    if (!pt) return;
    setDragPt(pt);
  };

  // Conventional open-sky forward aim: drag anywhere forward & upward from tank (full 5°..85°)
  const computeForwardSkyAim = (px: number, py: number) => {
    const facing = controlledId === state.playerIds[0] ? 1 : -1;
    const dx = (px - myVisualX) * facing;
    const dy = myVisualY - py;
    const dist = Math.hypot(px - myVisualX, py - myVisualY);
    if (dist < MIN_SKY_DRAG) return null;

    const power = Math.round(
      Math.max(15, Math.min(100, 15 + ((dist - MIN_SKY_DRAG) / (MAX_SKY_DRAG - MIN_SKY_DRAG)) * 85))
    );
    const clampedForwardX = Math.max(4, dx);
    const clampedUpY = Math.max(3, dy);
    const rawDeg = (Math.atan2(clampedUpY, clampedForwardX) * 180) / Math.PI;
    const angleDeg = Math.round(Math.max(5, Math.min(85, rawDeg)));
    return {
      angleDeg,
      power,
      handleX: px,
      handleY: py,
    };
  };

  const finishSvgPointer = () => {
    if (isAiming && dragPt && canInteract && !animProjectile) {
      const aim = computeForwardSkyAim(dragPt.x, dragPt.y);
      if (aim) {
        onMove({ type: 'fire', angleDeg: aim.angleDeg, power: aim.power });
      }
    }
    setIsAiming(false);
    setDragPt(null);
  };

  const activeAim = isAiming && dragPt ? computeForwardSkyAim(dragPt.x, dragPt.y) : null;

  const terrainLine = state.terrain.map((y, x) => `${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`).join(' ');
  const terrainFill = `${terrainLine} L${BATTLE_W} ${BATTLE_H} L0 ${BATTLE_H} Z`;
  const p1Id = state.playerIds[0];
  const p2Id = state.playerIds[1];

  const renderAimOverlay = (
    tx: number,
    ty: number,
    facing: 1 | -1,
    angleDeg: number,
    power: number,
    handleX?: number,
    handleY?: number
  ) => {
    const rad = (angleDeg * Math.PI) / 180;
    const launchLen = 28 + (power / 100) * 34;
    const fx = tx + facing * Math.cos(rad) * launchLen;
    const fy = ty - Math.sin(rad) * launchLen;
    const launchAngle = Math.atan2(fy - ty, fx - tx);
    const wing = 4.2;
    const backAngle = launchAngle + Math.PI;
    const w1x = fx + Math.cos(backAngle + 0.45) * wing;
    const w1y = fy + Math.sin(backAngle + 0.45) * wing;
    const w2x = fx + Math.cos(backAngle - 0.45) * wing;
    const w2y = fy + Math.sin(backAngle - 0.45) * wing;

    // Ballistic preview dots scaled cleanly by live power & angle
    const speed = 2.6 + (power / 100) * 6.4;
    let dx = tx + facing * Math.cos(rad) * 11;
    let dy = ty - Math.sin(rad) * 11;
    const vx = facing * Math.cos(rad) * speed;
    let vy = -Math.sin(rad) * speed;
    const dots: Array<{ x: number; y: number }> = [];
    for (let i = 1; i <= 10; i++) {
      vy += 0.21 * 2;
      dx += vx * 2;
      dy += vy * 2;
      if (i % 2 === 1) dots.push({ x: dx, y: dy });
    }

    const filledBars = Math.max(1, Math.min(10, Math.round((power / 100) * 10)));
    const activeBarColor = getBarColor(filledBars);
    const barX = facing === 1 ? 14 : BATTLE_W - 24;
    const barBottomY = 58;

    return (
      <g className="pointer-events-none">
        {handleX !== undefined && handleY !== undefined && (
          <circle cx={handleX} cy={handleY} r="3.2" fill="#FFFFFF" stroke="#64748B" strokeWidth="1" />
        )}

        {/* Thin long directional arrow */}
        <line
          x1={tx}
          y1={ty}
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

        {/* Dynamic sight dots */}
        {dots.map((d, i) => (
          <circle
            key={i}
            cx={d.x}
            cy={d.y}
            r="1.6"
            fill="#F97316"
            fillOpacity={0.88 - i * 0.14}
          />
        ))}

        {/* Gradual Green -> Yellow -> Red vertical volume bar */}
        <g>
          {Array.from({ length: 10 }, (_, idx) => {
            const lit = idx < filledBars;
            const yPos = barBottomY - (idx + 1) * 4;
            return (
              <rect
                key={idx}
                x={barX}
                y={yPos}
                width="10"
                height="2.5"
                rx="0.8"
                fill={lit ? activeBarColor : '#94A3B8'}
                fillOpacity={lit ? 0.95 : 0.35}
              />
            );
          })}
        </g>
      </g>
    );
  };

  return (
    <div className="space-y-2.5">
      {/* Status bar */}
      <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-700 truncate text-center">
        {isBotTurn
          ? 'Bot is adjusting position and aiming...'
          : isAiming
          ? activeAim
            ? 'Move closer to tank to reduce power · release to fire'
            : 'Drag out into the sky to aim & power (release here to cancel)'
          : state.statusNote}
      </div>

      {/* Battlefield SVG */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${BATTLE_W} ${BATTLE_H}`}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={finishSvgPointer}
        onPointerCancel={finishSvgPointer}
        className="w-full h-auto max-h-[54dvh] select-none touch-none rounded-2xl shadow-sm"
        role="img"
        aria-label="Cannon Duels battlefield"
      >
        <rect width={BATTLE_W} height={BATTLE_H} rx="14" fill="#E0F2FE" />
        <circle cx="52" cy="28" r="10" fill="#FFFFFF" fillOpacity="0.85" />
        <circle cx="64" cy="28" r="8" fill="#FFFFFF" fillOpacity="0.85" />
        <circle cx="210" cy="34" r="9" fill="#FFFFFF" fillOpacity="0.8" />

        <path d={terrainFill} fill="#78350F" />
        <path d={terrainLine} stroke="#16A34A" strokeWidth="5.5" strokeLinecap="round" fill="none" />

        {/* Tanks */}
        {[p1Id, p2Id].map((pid) => {
          const t = state.tanks[pid];
          const isP1 = pid === p1Id;
          const facing: 1 | -1 = isP1 ? 1 : -1;
          const tx = pid === controlledId && liveDriveX !== null ? liveDriveX : visualTankX[pid] ?? t.x;
          const ty = getTerrainY(state.terrain, tx);

          const shownAngle =
            pid === controlledId && activeAim
              ? activeAim.angleDeg
              : pid === 'bot' && botPreview
              ? botPreview.angleDeg
              : t.angleDeg;

          const rad = (shownAngle * Math.PI) / 180;
          const bodyColor = isP1 ? '#4F46E5' : '#F43F5E';
          const darkColor = isP1 ? '#312E81' : '#9F1239';

          return (
            <g key={pid} transform={`translate(${tx}, ${ty - 2})`} opacity={t.hp > 0 ? 1 : 0.35}>
              <line
                x1="0"
                y1="-3"
                x2={facing * Math.cos(rad) * 12}
                y2={-3 - Math.sin(rad) * 12}
                stroke={darkColor}
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <rect x="-9" y="-3.5" width="18" height="6.5" rx="3" fill={bodyColor} />
              <circle cx="0" cy="-3.5" r="4.2" fill={darkColor} />
            </g>
          );
        })}

        {/* Active player forward sky-drag aim overlay */}
        {activeAim &&
          renderAimOverlay(
            myVisualX,
            myVisualY,
            controlledId === p1Id ? 1 : -1,
            activeAim.angleDeg,
            activeAim.power,
            activeAim.handleX,
            activeAim.handleY
          )}

        {/* Bot live adjusting overlay */}
        {botPreview && (() => {
          const botX = visualTankX['bot'] ?? state.tanks['bot']?.x ?? 220;
          const botY = getTerrainY(state.terrain, botX) - 5;
          return renderAimOverlay(
            botX,
            botY,
            state.playerIds[0] === 'bot' ? 1 : -1,
            botPreview.angleDeg,
            botPreview.power
          );
        })()}

        {/* Active / Impact Shell Animation */}
        {animProjectile && (
          <g>
            {animProjectile.impact ? (
              <>
                <circle
                  cx={animProjectile.impact.x}
                  cy={animProjectile.impact.y}
                  r={BLAST_R}
                  fill="#FB923C"
                  fillOpacity="0.32"
                  stroke="#EF4444"
                  strokeWidth="1.5"
                  strokeDasharray="3 2"
                />
                <circle cx={animProjectile.impact.x} cy={animProjectile.impact.y} r="6" fill="#F97316" />
              </>
            ) : (
              <>
                <circle cx={animProjectile.x} cy={animProjectile.y} r="3.4" fill="#F97316" />
                <circle cx={animProjectile.x} cy={animProjectile.y} r="1.4" fill="#FDE047" />
              </>
            )}
          </g>
        )}
      </svg>

      {/* Hold-to-drive Fuel strip */}
      <div className="bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={!canInteract || Boolean(animProjectile) || displayedFuel <= 0.2}
          onPointerDown={() => setDriveDir(-1)}
          onPointerUp={stopDriving}
          onPointerLeave={() => {
            if (driveDir === -1) stopDriving();
          }}
          onPointerCancel={() => {
            if (driveDir === -1) stopDriving();
          }}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 disabled:opacity-40 text-slate-800 select-none touch-none"
          aria-label="Hold to drive left"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Fuel className="w-3.5 h-3.5 text-amber-600" />
              Total Fuel
            </span>
            <span className="font-mono">{Math.round(displayedFuel)}/{TOTAL_FUEL}</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-amber-500 transition-all duration-100"
              style={{ width: `${Math.max(0, Math.min(100, (displayedFuel / TOTAL_FUEL) * 100))}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          disabled={!canInteract || Boolean(animProjectile) || displayedFuel <= 0.2}
          onPointerDown={() => setDriveDir(1)}
          onPointerUp={stopDriving}
          onPointerLeave={() => {
            if (driveDir === 1) stopDriving();
          }}
          onPointerCancel={() => {
            if (driveDir === 1) stopDriving();
          }}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 disabled:opacity-40 text-slate-800 select-none touch-none"
          aria-label="Hold to drive right"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
