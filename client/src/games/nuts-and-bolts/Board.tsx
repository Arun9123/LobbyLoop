import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import {
  computePlateRestingPose,
  getCoveredHolesSet,
  GRID_SIZE,
  HOLE_COUNT,
  type NutsAndBoltsMove,
  type NutsAndBoltsState,
  type PlateColor,
  type PlateState,
} from './rules';

const PADDING = 54;
const STEP = 84;

function holeCoords(index: number): { x: number; y: number } {
  const row = Math.floor(index / GRID_SIZE);
  const col = index % GRID_SIZE;
  return {
    x: PADDING + col * STEP,
    y: PADDING + row * STEP,
  };
}

const PLATE_COLORS: Record<PlateColor, { fill: string; stroke: string; holeRing: string }> = {
  amber: { fill: '#f59e0b', stroke: '#b45309', holeRing: '#fde68a' },
  rose: { fill: '#f43f5e', stroke: '#be123c', holeRing: '#fecdd3' },
  sky: { fill: '#0ea5e9', stroke: '#0369a1', holeRing: '#bae6fd' },
  emerald: { fill: '#10b981', stroke: '#047857', holeRing: '#a7f3d0' },
  violet: { fill: '#8b5cf6', stroke: '#5b21b6', holeRing: '#ddd6fe' },
  orange: { fill: '#f97316', stroke: '#c2410c', holeRing: '#fed7aa' },
  teal: { fill: '#14b8a6', stroke: '#0f766e', holeRing: '#99f6e4' },
  indigo: { fill: '#6366f1', stroke: '#4338ca', holeRing: '#c7d2fe' },
};

interface PlatePhysics {
  angle: number;
  angVel: number;
  pivotX: number;
  pivotY: number;
  fallY: number;
  fallVel: number;
  opacity: number;
  prevBoltCount: number;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function computePlateCenterOfMass(plate: PlateState): { x: number; y: number } {
  let sx = 0;
  let sy = 0;
  for (const h of plate.shapePath) {
    const pt = holeCoords(h);
    sx += pt.x;
    sy += pt.y;
  }
  const n = Math.max(1, plate.shapePath.length);
  return { x: sx / n, y: sy / n };
}

export function NutsAndBoltsBoard({
  state,
  currentPlayerId,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<NutsAndBoltsState, NutsAndBoltsMove>) {
  const [selectedHole, setSelectedHole] = useState<number | null>(null);
  const [, setTick] = useState(0);
  const physicsRef = useRef<Record<string, PlatePhysics>>({});
  const board = state.boards[currentPlayerId] ?? state.boards[state.playerIds[0]];

  // Real-time 2D gravity pendulum + physical bolt-collision clamping + free-fall simulation
  useEffect(() => {
    if (!board) return;

    if (board.moves === 0) {
      const fresh: Record<string, PlatePhysics> = {};
      for (const plate of board.plates) {
        const attached = plate.boltHoles.filter((h) => board.bolts[h] === 1);
        const pose = computePlateRestingPose(plate, board.bolts);
        const pivot =
          pose.pivotHole !== null
            ? holeCoords(pose.pivotHole)
            : computePlateCenterOfMass(plate);
        fresh[plate.id] = {
          angle: pose.targetAngle,
          angVel: 0,
          pivotX: pivot.x,
          pivotY: pivot.y,
          fallY: 0,
          fallVel: 0,
          opacity: 1,
          prevBoltCount: attached.length,
        };
      }
      physicsRef.current = fresh;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;
      let needsRender = false;

      for (const plate of board.plates) {
        const attached = plate.boltHoles.filter((h) => board.bolts[h] === 1);
        let p = physicsRef.current[plate.id];
        if (!p) {
          const pose = computePlateRestingPose(plate, board.bolts);
          const pivot =
            pose.pivotHole !== null
              ? holeCoords(pose.pivotHole)
              : computePlateCenterOfMass(plate);
          p = {
            angle: pose.targetAngle,
            angVel: 0,
            pivotX: pivot.x,
            pivotY: pivot.y,
            fallY: plate.dropped ? 320 : 0,
            fallVel: 0,
            opacity: plate.dropped ? 0 : 1,
            prevBoltCount: attached.length,
          };
          physicsRef.current[plate.id] = p;
        }

        if (plate.dropped || attached.length === 0) {
          if (p.prevBoltCount > 0) {
            p.angVel += p.angle >= 0 ? 1.8 : -1.8;
            p.prevBoltCount = 0;
          }
          if (p.fallY < 420 && p.opacity > 0) {
            p.fallVel += 2100 * dt;
            p.fallY += p.fallVel * dt;
            p.angle += p.angVel * dt;
            p.opacity = Math.max(0, 1 - p.fallY / 280);
            needsRender = true;
          }
        } else if (attached.length === 1) {
          const pose = computePlateRestingPose(plate, board.bolts);
          const pivotPt = holeCoords(attached[0]);
          if (p.prevBoltCount >= 2) {
            p.pivotX = pivotPt.x;
            p.pivotY = pivotPt.y;
            p.prevBoltCount = 1;
          }

          const freeTarget = normalizeAngle(Math.PI / 2 - pose.baseComAngle);
          const fullSpin = Math.abs(Math.abs(freeTarget) - Math.PI) < 0.08 ? Math.PI : freeTarget;
          const isBlockedByBolt = Math.abs(pose.targetAngle - fullSpin) > 0.05;

          const worldAngle = pose.baseComAngle + p.angle;
          const leverPx = Math.max(24, pose.leverArm * STEP);
          let gravTorque = -(2600 / leverPx) * Math.sin(worldAngle - Math.PI / 2);
          // Give top-heavy vertical bar a slight nudge if near unstable equilibrium
          if (Math.abs(Math.sin(worldAngle - Math.PI / 2)) < 0.08 && Math.abs(p.angle - pose.targetAngle) > 0.2) {
            gravTorque += pose.targetAngle >= 0 ? 8 : -8;
          }
          const damping = -4.2 * p.angVel;
          p.angVel += (gravTorque + damping) * dt;
          p.angle += p.angVel * dt;

          // Physical hard stop against obstacle bolt (inelastic bounce, never passes through!)
          if (isBlockedByBolt) {
            if (pose.targetAngle >= 0 && p.angle > pose.targetAngle) {
              p.angle = pose.targetAngle;
              if (p.angVel > 0.25) {
                p.angVel = -p.angVel * 0.24;
              } else {
                p.angVel = 0;
              }
            } else if (pose.targetAngle <= 0 && p.angle < pose.targetAngle) {
              p.angle = pose.targetAngle;
              if (p.angVel < -0.25) {
                p.angVel = -p.angVel * 0.24;
              } else {
                p.angVel = 0;
              }
            }
          }

          const err = Math.abs(normalizeAngle(p.angle - pose.targetAngle));
          if (err > 0.004 || Math.abs(p.angVel) > 0.015) {
            needsRender = true;
          } else {
            p.angle = pose.targetAngle;
            p.angVel = 0;
          }
        } else {
          p.prevBoltCount = attached.length;
          if (Math.abs(p.angle) > 0.004 || p.fallY > 0.5 || p.opacity < 0.99) {
            p.angle *= Math.max(0, 1 - 14 * dt);
            p.angVel = 0;
            p.fallY *= Math.max(0, 1 - 14 * dt);
            p.fallVel = 0;
            p.opacity = Math.min(1, p.opacity + 6 * dt);
            needsRender = true;
          } else {
            p.angle = 0;
            p.fallY = 0;
            p.opacity = 1;
          }
        }
      }

      if (needsRender) {
        setTick((t) => (t + 1) % 1000000);
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [board]);

  if (!board) return null;

  const covered = getCoveredHolesSet(board.plates, board.bolts);
  const remainingPlates = board.plates.filter((p) => !p.dropped).length;
  const totalPlates = board.plates.length;
  const sortedPlates = [...board.plates].sort((a, b) => a.layer - b.layer);

  const handleHoleClick = (holeIndex: number) => {
    if (disabled || outcome.status !== 'ongoing') return;

    const hasBolt = board.bolts[holeIndex] === 1;
    const isCovered = covered.has(holeIndex);

    if (selectedHole === null) {
      if (hasBolt && !isCovered) {
        setSelectedHole(holeIndex);
      }
      return;
    }

    if (selectedHole === holeIndex) {
      setSelectedHole(null);
      return;
    }

    if (hasBolt && !isCovered) {
      setSelectedHole(holeIndex);
      return;
    }

    if (!hasBolt && !isCovered) {
      onMove({ type: 'move_bolt', fromHole: selectedHole, toHole: holeIndex });
      setSelectedHole(null);
    }
  };

  const renderBolt = (holeIndex: number, trapped: boolean) => {
    const { x, y } = holeCoords(holeIndex);
    const isSelected = selectedHole === holeIndex;
    return (
      <g
        key={`bolt-${holeIndex}`}
        onClick={() => handleHoleClick(holeIndex)}
        className={trapped ? 'pointer-events-none opacity-65' : 'cursor-pointer'}
      >
        {isSelected && (
          <circle
            cx={x}
            cy={y}
            r={21}
            fill="none"
            stroke="#4f46e5"
            strokeWidth={3}
            strokeDasharray="5 3"
          />
        )}
        <circle cx={x} cy={y + 2} r={14.5} fill="#0f172a" opacity={0.22} />
        <circle
          cx={x}
          cy={y}
          r={14}
          fill={isSelected ? '#e0e7ff' : '#cbd5e1'}
          stroke={isSelected ? '#4f46e5' : '#475569'}
          strokeWidth={2.5}
        />
        <polygon
          points={`${x},${y - 7} ${x + 6},${y - 3.5} ${x + 6},${y + 3.5} ${x},${y + 7} ${x - 6},${y + 3.5} ${x - 6},${y - 3.5}`}
          fill="#64748b"
          stroke="#334155"
          strokeWidth={1.2}
        />
        <line
          x1={x - 3.5}
          y1={y}
          x2={x + 3.5}
          y2={y}
          stroke="#1e293b"
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      </g>
    );
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900">
            Plates left: {remainingPlates}/{totalPlates}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700">
            Moves: {board.moves}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || board.history.length === 0 || outcome.status !== 'ongoing'}
            onClick={() => {
              setSelectedHole(null);
              onMove({ type: 'undo' });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            type="button"
            disabled={disabled || board.moves === 0 || outcome.status !== 'ongoing'}
            onClick={() => {
              setSelectedHole(null);
              onMove({ type: 'restart' });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-3 sm:p-4">
        <svg
          viewBox="0 0 360 360"
          className="w-full h-auto select-none touch-manipulation overflow-hidden rounded-2xl"
          role="img"
          aria-label="Nuts and Bolts pegboard"
        >
          {/* Wooden Pegboard */}
          <rect
            x="8"
            y="8"
            width="344"
            height="344"
            rx="28"
            fill="#fef3c7"
            stroke="#d97706"
            strokeWidth="4"
          />
          <rect
            x="18"
            y="18"
            width="324"
            height="324"
            rx="22"
            fill="#fde68a"
            opacity="0.45"
          />

          {/* Recessed peg holes */}
          {Array.from({ length: HOLE_COUNT }, (_, h) => {
            const { x, y } = holeCoords(h);
            const canDropHere =
              selectedHole !== null && board.bolts[h] === 0 && !covered.has(h);
            return (
              <g
                key={`hole-${h}`}
                onClick={() => handleHoleClick(h)}
                className={canDropHere ? 'cursor-pointer' : ''}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={12}
                  fill="#92400e"
                  opacity={0.45}
                  stroke="#78350f"
                  strokeWidth={1.5}
                />
                <circle cx={x} cy={y + 1.5} r={8.5} fill="#451a03" opacity={0.35} />
                {canDropHere && (
                  <circle
                    cx={x}
                    cy={y}
                    r={16}
                    fill="rgba(79, 70, 229, 0.14)"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                )}
              </g>
            );
          })}

          {/* Trapped bolts underneath covering/resting planks */}
          {Array.from({ length: HOLE_COUNT }, (_, h) =>
            board.bolts[h] === 1 && covered.has(h) ? renderBolt(h, true) : null
          )}

          {/* Plates ordered bottom-to-top by layer with live gravity + collision physics */}
          {sortedPlates.map((plate) => {
            const palette = PLATE_COLORS[plate.color];
            const pointsStr = plate.shapePath
              .map((h) => {
                const { x, y } = holeCoords(h);
                return `${x},${y}`;
              })
              .join(' ');

            const p = physicsRef.current[plate.id];
            const deg = p ? (p.angle * 180) / Math.PI : 0;
            const px = p?.pivotX ?? 180;
            const py = p?.pivotY ?? 180;
            const fallY = p?.fallY ?? (plate.dropped ? 300 : 0);
            const opacity = p?.opacity ?? (plate.dropped ? 0 : 0.93);
            const transform = `translate(0, ${fallY.toFixed(2)}) rotate(${deg.toFixed(2)}, ${px.toFixed(2)}, ${py.toFixed(2)})`;

            return (
              <g
                key={plate.id}
                transform={transform}
                opacity={plate.dropped ? opacity : Math.min(0.93, opacity)}
                style={{ pointerEvents: plate.dropped ? 'none' : 'auto' }}
              >
                <polyline
                  points={pointsStr}
                  fill="none"
                  stroke="#0f172a"
                  strokeOpacity={0.18}
                  strokeWidth={36}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  transform="translate(0, 4)"
                />
                <polyline
                  points={pointsStr}
                  fill="none"
                  stroke={palette.stroke}
                  strokeWidth={36}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={pointsStr}
                  fill="none"
                  stroke={palette.fill}
                  strokeWidth={30}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {plate.boltHoles.map((h) => {
                  const { x, y } = holeCoords(h);
                  const canDropHere =
                    selectedHole !== null &&
                    board.bolts[h] === 0 &&
                    !covered.has(h) &&
                    Math.abs(deg) < 5;
                  return (
                    <g
                      key={`${plate.id}-h-${h}`}
                      onClick={() => handleHoleClick(h)}
                      className={canDropHere ? 'cursor-pointer' : ''}
                    >
                      <circle
                        cx={x}
                        cy={y}
                        r={11.5}
                        fill="#78350f"
                        opacity={0.75}
                        stroke={palette.holeRing}
                        strokeWidth={2}
                      />
                      {canDropHere && (
                        <circle
                          cx={x}
                          cy={y}
                          r={16}
                          fill="rgba(79, 70, 229, 0.16)"
                          stroke="#4f46e5"
                          strokeWidth={2}
                          strokeDasharray="4 3"
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Accessible bolts on top */}
          {Array.from({ length: HOLE_COUNT }, (_, h) =>
            board.bolts[h] === 1 && !covered.has(h) ? renderBolt(h, false) : null
          )}
        </svg>

        <p className="text-[11px] text-center text-slate-500 mt-2">
          {selectedHole !== null
            ? 'Tap a highlighted empty hole to move this bolt.'
            : 'Bars swing around a single bolt until hitting another nut or hanging down.'}
        </p>
      </div>
    </div>
  );
}
