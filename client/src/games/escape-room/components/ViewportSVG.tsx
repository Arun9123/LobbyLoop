import { Maximize2, Minimize2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Player } from '../../../types/player';
import type {
  EscapeRoomState,
  HotspotConfig,
  RoomConfig,
  WallDirection,
} from '../types';
import { getRoomScene } from '../scenes';

interface ViewportSVGProps {
  room: RoomConfig;
  state: EscapeRoomState;
  players: Player[];
  currentPlayerId: string;
  selectedItem: string | null;
  viewportToast: string | null;
  onHotspotClick: (hotspot: HotspotConfig) => void;
  onPingHotspot?: (hotspot: HotspotConfig) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

const PLAYER_RING_COLORS = ['#0284c7', '#db2777', '#059669', '#d97706'];
const WALL_OFFSET: Record<WallDirection, number> = {
  N: 0,
  E: 600,
  S: 1200,
  W: 1800,
};
const WALL_LABELS: Array<{ dir: WallDirection; name: string; targetPan: number }> = [
  { dir: 'N', name: 'North', targetPan: 0 },
  { dir: 'E', name: 'East', targetPan: 600 },
  { dir: 'S', name: 'South', targetPan: 1200 },
  { dir: 'W', name: 'West', targetPan: 1800 },
];
const PANORAMA_WIDTH = 2400;
const DRAG_THRESHOLD_PX = 8;

function normalizePan(x: number): number {
  return ((x % PANORAMA_WIDTH) + PANORAMA_WIDTH) % PANORAMA_WIDTH;
}

function getCompassWall(panX: number): WallDirection {
  const norm = normalizePan(panX);
  if (norm < 300 || norm >= 2100) return 'N';
  if (norm < 900) return 'E';
  if (norm < 1500) return 'S';
  return 'W';
}

export function ViewportSVG({
  room,
  state,
  players,
  currentPlayerId,
  selectedItem,
  viewportToast,
  onHotspotClick,
  onPingHotspot,
  isFullscreen = false,
  onToggleFullscreen,
}: ViewportSVGProps) {
  const [panX, setPanX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pingVisible, setPingVisible] = useState(false);
  const [pulseState, setPulseState] = useState<{
    id: string;
    x: number;
    y: number;
    key: number;
  } | null>(null);

  useEffect(() => {
    if (!state.activePing) {
      setPingVisible(false);
      return;
    }
    const elapsed = Date.now() - state.activePing.at;
    if (elapsed >= 4000) {
      setPingVisible(false);
      return;
    }
    setPingVisible(true);
    const timer = window.setTimeout(() => setPingVisible(false), 4000 - elapsed);
    return () => window.clearTimeout(timer);
  }, [state.activePing?.at, state.activePing?.hotspotId]);

  const containerRef = useRef<HTMLDivElement>(null);
  const panRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startPan: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    moved: boolean;
  } | null>(null);

  const cancelAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const updatePan = useCallback((next: number) => {
    const norm = normalizePan(next);
    panRef.current = norm;
    setPanX(norm);
  }, []);

  // Reset camera to North when entering a different room
  useEffect(() => {
    cancelAnimation();
    updatePan(0);
  }, [room.id, cancelAnimation, updatePan]);

  useEffect(() => () => cancelAnimation(), [cancelAnimation]);

  const animatePanTo = useCallback(
    (target: number) => {
      cancelAnimation();
      const start = panRef.current;
      let delta = normalizePan(target) - start;
      if (delta > PANORAMA_WIDTH / 2) delta -= PANORAMA_WIDTH;
      if (delta < -PANORAMA_WIDTH / 2) delta += PANORAMA_WIDTH;

      const duration = 360;
      const startTime = performance.now();

      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        // Ease-out cubic
        const eased = 1 - Math.pow(1 - t, 3);
        updatePan(start + delta * eased);
        if (t < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [cancelAnimation, updatePan]
  );

  const startInertia = useCallback(
    (initialVelocity: number) => {
      cancelAnimation();
      let vel = initialVelocity;
      const tick = () => {
        vel *= 0.91;
        if (Math.abs(vel) < 0.35) {
          rafRef.current = null;
          return;
        }
        updatePan(panRef.current + vel);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [cancelAnimation, updatePan]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    cancelAnimation();
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startPan: panRef.current,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocity: 0,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const totalDx = e.clientX - drag.startX;
    if (Math.abs(totalDx) > DRAG_THRESHOLD_PX) {
      drag.moved = true;
    }

    const width = containerRef.current?.clientWidth || 600;
    const scale = 600 / width;
    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    const stepDx = e.clientX - drag.lastX;

    drag.velocity = ((-stepDx * scale) / dt) * 16;
    drag.lastX = e.clientX;
    drag.lastTime = now;

    updatePan(drag.startPan - totalDx * scale);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    setIsDragging(false);

    if (drag.moved && Math.abs(drag.velocity) > 1.2) {
      startInertia(drag.velocity);
    }

    // Clear after click event queue finishes
    window.setTimeout(() => {
      dragRef.current = null;
    }, 30);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const dominantDelta =
      Math.abs(e.deltaX) > Math.abs(e.deltaY)
        ? e.deltaX
        : e.shiftKey
        ? e.deltaY
        : 0;
    if (dominantDelta === 0) return;
    e.preventDefault();
    cancelAnimation();
    updatePan(panRef.current + dominantDelta * 0.65);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      animatePanTo(panRef.current + 300);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      animatePanTo(panRef.current - 300);
    }
  };

  const handleSpotClick = (spot: HotspotConfig, shiftKey?: boolean) => {
    if (dragRef.current?.moved) return;

    const cx = WALL_OFFSET[spot.wall] + spot.x + spot.width / 2;
    const cy = spot.y + spot.height / 2;
    setPulseState({ id: spot.id, x: cx, y: cy, key: Date.now() });
    window.setTimeout(() => {
      setPulseState((curr) => (curr && curr.id === spot.id ? null : curr));
    }, 550);

    if (shiftKey && onPingHotspot) {
      onPingHotspot(spot);
      return;
    }

    onHotspotClick(spot);
  };

  const sceneBundle = getRoomScene(room.id);
  const SceneDefs = sceneBundle.Defs;
  const SceneContent = sceneBundle.Scene;
  const activeWall = getCompassWall(panX);
  const equippedItem = selectedItem ? room.items[selectedItem] : null;

  const otherInspectors = Object.entries(state.inspecting).filter(
    ([pid]) => pid !== currentPlayerId
  );

  const renderHotspots = (offsetX: number) =>
    room.hotspots.map((spot) => {
      const isSolved = Boolean(
        (spot.puzzleId && state.solvedPuzzles.includes(spot.puzzleId)) ||
          (spot.widget === 'collect' && state.unlockedHotspots.includes(spot.id))
      );
      const isLocked = Boolean(
        spot.requiresSolved?.some((req) => !state.solvedPuzzles.includes(req))
      );
      const isHovered = hoveredId === spot.id;
      const inspectorEntry = otherInspectors.find(([, hid]) => hid === spot.id);
      const inspectorPlayer = inspectorEntry
        ? players.find((p) => p.id === inspectorEntry[0])
        : null;
      const ringColor = inspectorEntry
        ? PLAYER_RING_COLORS[
            Math.abs(inspectorEntry[0].charCodeAt(0)) % PLAYER_RING_COLORS.length
          ]
        : null;

      const x = WALL_OFFSET[spot.wall] + spot.x + offsetX;
      const y = spot.y;
      const w = spot.width;
      const h = spot.height;
      const corner = Math.min(14, w * 0.22, h * 0.22);

      const strokeColor = ringColor
        ? ringColor
        : isHovered
        ? selectedItem
          ? '#a78bfa'
          : isLocked
          ? '#f59e0b'
          : '#38bdf8'
        : isSolved
        ? '#10b981'
        : 'transparent';

      const isPinged = pingVisible && state.activePing?.hotspotId === spot.id;

      return (
        <g
          key={`${offsetX}-${spot.id}`}
          onClick={(e) => handleSpotClick(spot, e.shiftKey)}
          onMouseEnter={() => setHoveredId(spot.id)}
          onMouseLeave={() => setHoveredId((curr) => (curr === spot.id ? null : curr))}
          className="cursor-pointer outline-none"
          role="button"
          tabIndex={0}
          aria-label={spot.label}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleSpotClick(spot);
            }
          }}
        >
          {/* Invisible hit target */}
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx="10"
            fill={isHovered ? 'rgba(255,255,255,0.08)' : 'transparent'}
          />
          {isPinged && (
            <circle
              cx={x + w / 2}
              cy={y + h / 2}
              r={Math.max(w, h) / 2 + 6}
              fill="rgba(56, 189, 248, 0.16)"
              stroke="#38bdf8"
              strokeWidth="3"
              className="pointer-events-none animate-ping"
            />
          )}

          {/* Tactile corner reticle on hover, solved, or teammate inspect */}
          {(isHovered || isSolved || ringColor) && (
            <g
              stroke={strokeColor}
              strokeWidth={isHovered ? 2.5 : 2}
              fill="none"
              strokeLinecap="round"
              opacity={isHovered || ringColor ? 0.95 : 0.6}
            >
              <path d={`M${x + corner} ${y} L${x + 4} ${y} Q${x} ${y} ${x} ${y + 4} L${x} ${y + corner}`} />
              <path d={`M${x + w - corner} ${y} L${x + w - 4} ${y} Q${x + w} ${y} ${x + w} ${y + 4} L${x + w} ${y + corner}`} />
              <path d={`M${x} ${y + h - corner} L${x} ${y + h - 4} Q${x} ${y + h} ${x + 4} ${y + h} L${x + corner} ${y + h}`} />
              <path d={`M${x + w} ${y + h - corner} L${x + w} ${y + h - 4} Q${x + w} ${y + h} ${x + w - 4} ${y + h} L${x + w - corner} ${y + h}`} />
            </g>
          )}

          {/* Solved check pip */}
          {isSolved && (
            <g transform={`translate(${x + w - 10}, ${y + 10})`}>
              <circle r="8" fill="#10b981" stroke="#064e3b" strokeWidth="1.5" />
              <path
                d="M-3.5 0 L-1 2.8 L4 -2.8"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* Teammate presence badge */}
          {ringColor && (
            <g transform={`translate(${x + 12}, ${y + 12})`}>
              <circle r="9" fill={ringColor} stroke="#ffffff" strokeWidth="1.5" />
              <text
                y="3.5"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="9"
                fontWeight="700"
                fontFamily="system-ui, sans-serif"
              >
                {(inspectorPlayer?.name?.[0] ?? 'P').toUpperCase()}
              </text>
            </g>
          )}

          {/* Hover floating label pill */}
          {isHovered && (
            <g transform={`translate(${x + w / 2}, ${Math.max(24, y - 10)})`} pointerEvents="none">
              <rect
                x={-(spot.label.length * 3.4 + 14)}
                y="-11"
                width={spot.label.length * 6.8 + 28}
                height="20"
                rx="10"
                fill="rgba(15, 23, 42, 0.88)"
                stroke="rgba(255, 255, 255, 0.2)"
                strokeWidth="1"
              />
              <text
                y="2.5"
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="system-ui, sans-serif"
              >
                {spot.label}
              </text>
            </g>
          )}
        </g>
      );
    });

  return (
    <div className={isFullscreen ? 'flex h-full w-full flex-col' : 'space-y-2'}>
      {/* Top Compass & Quick Wall Jump Bar */}
      <div
        className={
          isFullscreen
            ? 'flex items-center justify-center gap-2 bg-slate-950/90 px-3 py-1.5 text-xs border-b border-slate-800/80'
            : 'flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs'
        }
      >
        <div className="flex items-center gap-1.5">
          <div
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5"
            role="group"
            aria-label="Room wall compass"
          >
            {WALL_LABELS.map((w) => {
              const isActive = activeWall === w.dir;
              const isPingedWall = pingVisible && state.activePing?.wall === w.dir;
              return (
                <button
                  key={w.dir}
                  type="button"
                  onClick={() => animatePanTo(w.targetPan)}
                  title={isPingedWall ? `Pinged: ${state.activePing?.label} (${w.name})` : `Look ${w.name}`}
                  className={`relative rounded-lg px-2 py-0.5 text-[11px] font-bold transition ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : isPingedWall
                      ? 'bg-sky-100 text-sky-800 ring-2 ring-sky-400 animate-pulse'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {w.dir}
                  {isPingedWall && (
                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-sky-500" />
                  )}
                </button>
              );
            })}
          </div>
          <span className="hidden text-slate-500 sm:inline">
            Drag, swipe, or use ←/→ to look 360°
          </span>
        </div>

        {equippedItem ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-violet-800">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-600" />
            Equipped: {equippedItem.name} — tap an object to use
          </span>
        ) : (
          <span className="text-[11px] font-medium text-slate-400">
            Tap objects to inspect
          </span>
        )}
      </div>

      {/* 360° Panoramic SVG Viewport */}
      <div
        ref={containerRef}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        className={`relative w-full touch-pan-y overflow-hidden bg-slate-950 shadow-lg outline-none select-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
          isFullscreen
            ? 'flex-1 rounded-none border-0 flex items-center justify-center'
            : 'rounded-2xl border border-slate-800/20'
        } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      >
        <svg
          viewBox={`${panX} 0 600 320`}
          className="block h-auto w-full select-none"
        >
          <defs>
            <SceneDefs />
            <style>{`
              @keyframes llTapRipple {
                0% { r: 6; opacity: 0.9; stroke-width: 3; }
                100% { r: 34; opacity: 0; stroke-width: 1; }
              }
              .ll-tap-ripple {
                animation: llTapRipple 0.52s cubic-bezier(0.16, 1, 0.3, 1) forwards;
              }
            `}</style>
          </defs>

          <SceneContent
            state={state}
            offsetX={0}
            hoveredHotspotId={hoveredId}
            pulseHotspotId={pulseState?.id ?? null}
          />
          <SceneContent
            state={state}
            offsetX={PANORAMA_WIDTH}
            hoveredHotspotId={hoveredId}
            pulseHotspotId={pulseState?.id ?? null}
          />

          {renderHotspots(0)}
          {renderHotspots(PANORAMA_WIDTH)}

          {/* Tap ripple feedback (rendered on both wrap copies) */}
          {pulseState && (
            <g key={pulseState.key} pointerEvents="none">
              <circle
                cx={pulseState.x}
                cy={pulseState.y}
                r="6"
                fill="none"
                stroke="#f8fafc"
                className="ll-tap-ripple"
              />
              <circle
                cx={pulseState.x + PANORAMA_WIDTH}
                cy={pulseState.y}
                r="6"
                fill="none"
                stroke="#f8fafc"
                className="ll-tap-ripple"
              />
            </g>
          )}
        </svg>

        {/* Subtle Left/Right Edge Scroll Arrows */}
        <button
          type="button"
          onClick={() => animatePanTo(panRef.current - 600)}
          aria-label="Turn left"
          className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-slate-950/55 p-1.5 text-white/80 backdrop-blur-xs transition hover:bg-slate-950/80 hover:text-white"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4 fill-current">
            <path d="M12.7 4.3a1 1 0 010 1.4L8.4 10l4.3 4.3a1 1 0 11-1.4 1.4l-5-5a1 1 0 010-1.4l5-5a1 1 0 011.4 0z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => animatePanTo(panRef.current + 600)}
          aria-label="Turn right"
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-slate-950/55 p-1.5 text-white/80 backdrop-blur-xs transition hover:bg-slate-950/80 hover:text-white"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4 fill-current">
            <path d="M7.3 4.3a1 1 0 011.4 0l5 5a1 1 0 010 1.4l-5 5a1 1 0 01-1.4-1.4L11.6 10 7.3 5.7a1 1 0 010-1.4z" />
          </svg>
        </button>

        {/* Diegetic Toast Overlay for Decoys & Quick Feedback */}
        {viewportToast && (
          <div className="pointer-events-none absolute inset-x-4 bottom-3 flex justify-center">
            <div className="max-w-md rounded-xl border border-white/15 bg-slate-950/85 px-3.5 py-2 text-center text-xs font-medium text-slate-100 shadow-lg backdrop-blur-md">
              {viewportToast}
            </div>
          </div>
        )}

        {/* YouTube-style Fullscreen Toggle (bottom-right inside viewport) */}
        {onToggleFullscreen && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFullscreen();
            }}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen (Landscape)'}
            className="absolute right-2.5 bottom-2.5 z-10 rounded-lg bg-slate-950/70 p-2 text-white/90 backdrop-blur-xs transition hover:bg-slate-900 hover:text-white"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
