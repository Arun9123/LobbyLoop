import { useRef, useState } from 'react';
import type { EscapeRoomState, HotspotConfig, RoomConfig, WallDirection } from '../types';
import { BankVaultScene } from '../scenes/BankVaultScene';
import { SpaceStationScene } from '../scenes/SpaceStationScene';

interface ViewportSVGProps {
  room: RoomConfig;
  state: EscapeRoomState;
  currentPlayerId: string;
  selectedItem: string | null;
  onHotspotClick: (hotspot: HotspotConfig) => void;
}

const PLAYER_RING_COLORS = ['#0284c7', '#db2777', '#059669', '#d97706'];
const WALL_OFFSET: Record<WallDirection, number> = {
  N: 0,
  E: 600,
  S: 1200,
  W: 1800,
};
const PANORAMA_WIDTH = 2400;

function getCompassLabel(panX: number): string {
  const norm = ((panX % PANORAMA_WIDTH) + PANORAMA_WIDTH) % PANORAMA_WIDTH;
  if (norm < 300 || norm >= 2100) return 'N';
  if (norm < 900) return 'E';
  if (norm < 1500) return 'S';
  return 'W';
}

export function ViewportSVG({
  room,
  state,
  currentPlayerId,
  selectedItem,
  onHotspotClick,
}: ViewportSVGProps) {
  const [panX, setPanX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; pan: number; moved: boolean } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const otherInspectors = Object.entries(state.inspecting).filter(
    ([pid]) => pid !== currentPlayerId
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = { x: e.clientX, pan: panX, moved: false };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    if (Math.abs(dx) > 6) {
      dragStartRef.current.moved = true;
    }
    const width = containerRef.current?.clientWidth || 600;
    const scale = 600 / width;
    const nextPan =
      (((dragStartRef.current.pan - dx * scale) % PANORAMA_WIDTH) + PANORAMA_WIDTH) %
      PANORAMA_WIDTH;
    setPanX(nextPan);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    // Keep moved flag briefly for click handler
    setTimeout(() => {
      dragStartRef.current = null;
    }, 0);
  };

  const handleSpotClick = (spot: HotspotConfig) => {
    if (dragStartRef.current?.moved) return;
    onHotspotClick(spot);
  };

  const renderRoomContent = (offsetX: number) => {
    if (room.id === 'bank-vault-404') {
      return <BankVaultScene state={state} offsetX={offsetX} />;
    }
    if (room.id === 'space-station-airlock') {
      return <SpaceStationScene state={state} offsetX={offsetX} />;
    }
    if (room.id === 'midnight-study') {
      return (
        <g transform={`translate(${offsetX}, 0)`}>
          {/* Wall & Floor */}
          <rect width="2400" height="235" fill="#fef3c7" />
          <rect y="235" width="2400" height="85" fill="#fde68a" />
          <line x1="0" y1="235" x2="2400" y2="235" stroke="#d97706" strokeWidth="2" opacity="0.4" />
          {/* Subtle wall dividers */}
          <line x1="600" y1="0" x2="600" y2="235" stroke="#f59e0b" strokeWidth="2" opacity="0.25" />
          <line x1="1200" y1="0" x2="1200" y2="235" stroke="#f59e0b" strokeWidth="2" opacity="0.25" />
          <line x1="1800" y1="0" x2="1800" y2="235" stroke="#f59e0b" strokeWidth="2" opacity="0.25" />

          {/* NORTH (0..600): Wall Clock + Painting */}
          <circle cx="165" cy="103" r="44" fill="#fffbeb" stroke="#b45309" strokeWidth="4" />
          <circle cx="165" cy="103" r="3.5" fill="#b45309" />
          <line
            x1="165"
            y1="103"
            x2={165 + 24 * Math.sin(((state.puzzleData.clockHour ?? 3) * 30 * Math.PI) / 180)}
            y2={103 - 24 * Math.cos(((state.puzzleData.clockHour ?? 3) * 30 * Math.PI) / 180)}
            stroke="#b45309"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <line x1="165" y1="103" x2="165" y2="72" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />

          <rect x="285" y="52" width="200" height="122" rx="6" fill="#fff" stroke="#b45309" strokeWidth="5" />
          <polygon points="300,160 350,96 392,140 426,110 470,160" fill="#cbd5e1" />
          {state.solvedPuzzles.includes('uv_painting') && (
            <text x="385" y="120" textAnchor="middle" fill="#7c3aed" fontSize="32" fontWeight="bold">
              {state.puzzleData.romanNumeral}
            </text>
          )}

          {/* EAST (600..1200): Globe + Bookshelf + Armchair */}
          <g transform="translate(600, 0)">
            {/* Antique Globe */}
            <circle cx="97" cy="182" r="28" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
            <path d="M72 182 Q97 205 122 182" fill="none" stroke="#92400e" strokeWidth="3" />
            <rect x="92" y="210" width="10" height="36" fill="#78350f" />
            <rect x="77" y="246" width="40" height="8" rx="3" fill="#78350f" />

            {/* Bookshelf */}
            <rect x="195" y="42" width="210" height="210" rx="6" fill="#92400e" stroke="#78350f" strokeWidth="4" />
            <line x1="200" y1="112" x2="400" y2="112" stroke="#78350f" strokeWidth="4" />
            <line x1="200" y1="182" x2="400" y2="182" stroke="#78350f" strokeWidth="4" />
            {Array.from({ length: 12 }).map((_, i) => {
              const row = Math.floor(i / 4);
              const col = i % 4;
              const isCrimson = i < (state.puzzleData.crimsonBooks ?? 4);
              return (
                <rect
                  key={i}
                  x={216 + col * 44}
                  y={56 + row * 70}
                  width="30"
                  height="50"
                  rx="3"
                  fill={isCrimson ? '#e11d48' : '#2563eb'}
                />
              );
            })}

            {/* Leather Armchair */}
            <rect x="440" y="185" width="90" height="62" rx="10" fill="#991b1b" />
            <rect x="450" y="160" width="70" height="35" rx="8" fill="#b91c1c" />
            <rect x="432" y="195" width="18" height="45" rx="6" fill="#7f1d1d" />
            <rect x="520" y="195" width="18" height="45" rx="6" fill="#7f1d1d" />
          </g>

          {/* SOUTH (1200..1800): Side Table + Desk Drawer */}
          <g transform="translate(1200, 0)">
            <rect x="85" y="198" width="130" height="12" rx="4" fill="#b45309" />
            <rect x="100" y="210" width="10" height="62" fill="#78350f" />
            <rect x="190" y="210" width="10" height="62" fill="#78350f" />
            {!state.inventory.includes('uv-flashlight') && (
              <g>
                <rect x="122" y="182" width="46" height="14" rx="4" fill="#7c3aed" />
                <rect x="168" y="180" width="12" height="18" rx="2" fill="#ddd6fe" />
              </g>
            )}

            <rect x="295" y="162" width="200" height="114" rx="6" fill="#b45309" stroke="#78350f" strokeWidth="3" />
            <rect x="315" y="178" width="160" height="36" rx="3" fill="#78350f" />
            <circle cx="395" cy="196" r="5" fill="#fbbf24" />
            <rect x="315" y="224" width="160" height="36" rx="3" fill="#78350f" />
            <circle cx="395" cy="242" r="5" fill="#fbbf24" />
          </g>

          {/* WEST (1800..2400): Lamp + Floor Safe + Fireplace */}
          <g transform="translate(1800, 0)">
            {/* Brass Floor Lamp */}
            <polygon points="80,120 130,120 120,82 90,82" fill="#fde047" stroke="#ca8a04" strokeWidth="2" />
            <rect x="102" y="120" width="6" height="125" fill="#b45309" />
            <rect x="85" y="245" width="40" height="8" rx="3" fill="#92400e" />

            {/* Floor Safe */}
            <rect x="215" y="140" width="170" height="120" rx="10" fill="#334155" stroke="#1e293b" strokeWidth="4" />
            <circle cx="300" cy="200" r="24" fill="#0f172a" stroke="#94a3b8" strokeWidth="3" />
            <circle cx="300" cy="200" r="6" fill="#38bdf8" />

            {/* Stone Fireplace */}
            <rect x="425" y="125" width="125" height="130" rx="6" fill="#64748b" stroke="#475569" strokeWidth="3" />
            <rect x="448" y="165" width="79" height="90" rx="4" fill="#1e293b" />
            <polygon points="487,190 470,245 504,245" fill="#f97316" />
          </g>
        </g>
      );
    }

    // Submarine Breach — Cohesive Control Room & Console
    return (
      <g transform={`translate(${offsetX}, 0)`}>
        {/* Steel Bulkhead Wall & Deck Grating */}
        <rect width="2400" height="245" fill="#cbd5e1" />
        <rect y="245" width="2400" height="75" fill="#64748b" />
        <line x1="0" y1="245" x2="2400" y2="245" stroke="#334155" strokeWidth="3" />
        {/* Overhead Conduit Pipes */}
        <rect x="0" y="14" width="2400" height="10" fill="#94a3b8" />
        <rect x="0" y="28" width="2400" height="6" fill="#64748b" />
        {/* Bulkhead Seam Lines */}
        <line x1="600" y1="0" x2="600" y2="245" stroke="#94a3b8" strokeWidth="3" />
        <line x1="1200" y1="0" x2="1200" y2="245" stroke="#94a3b8" strokeWidth="3" />
        <line x1="1800" y1="0" x2="1800" y2="245" stroke="#94a3b8" strokeWidth="3" />

        {/* Continuous Control Console Desk (North & East) */}
        <rect x="150" y="195" width="320" height="55" rx="6" fill="#334155" stroke="#1e293b" strokeWidth="3" />
        <circle cx="172" cy="215" r="4" fill="#22c55e" />
        <circle cx="188" cy="215" r="4" fill="#ef4444" />
        <circle cx="204" cy="215" r="4" fill="#f59e0b" />

        {/* NORTH (0..600): Periscope + Sonar Screen + Porthole */}
        <rect x="85" y="34" width="16" height="211" rx="4" fill="#475569" stroke="#334155" strokeWidth="2" />
        <rect x="65" y="185" width="56" height="12" rx="4" fill="#1e293b" />
        <circle cx="93" cy="65" r="16" fill="#0f172a" stroke="#475569" strokeWidth="3" />
        <circle cx="93" cy="65" r="8" fill="#38bdf8" opacity="0.7" />

        <rect x="180" y="60" width="240" height="150" rx="14" fill="#0f172a" stroke="#0284c7" strokeWidth="4" />
        <circle cx="300" cy="135" r="50" fill="none" stroke="#0ea5e9" strokeWidth="2" opacity="0.6" />
        <circle cx="300" cy="135" r="25" fill="none" stroke="#0ea5e9" strokeWidth="2" opacity="0.6" />
        <line x1="300" y1="85" x2="300" y2="185" stroke="#0ea5e9" strokeWidth="1.5" opacity="0.5" />
        <line x1="250" y1="135" x2="350" y2="135" stroke="#0ea5e9" strokeWidth="1.5" opacity="0.5" />
        <line x1="300" y1="135" x2="338" y2="102" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="322" cy="116" r="5" fill="#34d399" />

        {/* Porthole */}
        <circle cx="515" cy="115" r="38" fill="#0284c7" stroke="#475569" strokeWidth="8" />
        <circle cx="515" cy="115" r="26" fill="#0369a1" opacity="0.6" />

        {/* EAST (600..1200): Pressure Gauge + Color Valve Pipes + Toolbox */}
        <g transform="translate(600, 0)">
          {/* Pressure Gauge */}
          <circle cx="85" cy="125" r="32" fill="#fff" stroke="#475569" strokeWidth="4" />
          <circle cx="85" cy="125" r="4" fill="#0f172a" />
          <line x1="85" y1="125" x2="105" y2="105" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />

          {/* Pipe Manifold & Spoked Valves */}
          <rect x="165" y="142" width="270" height="20" rx="6" fill="#64748b" />
          <rect x="208" y="85" width="14" height="135" rx="4" fill="#94a3b8" />
          <rect x="293" y="85" width="14" height="135" rx="4" fill="#94a3b8" />
          <rect x="378" y="85" width="14" height="135" rx="4" fill="#94a3b8" />
          {[
            { cx: 215, fill: '#ef4444', stroke: '#fca5a5' },
            { cx: 300, fill: '#f59e0b', stroke: '#fde68a' },
            { cx: 385, fill: '#06b6d4', stroke: '#a5f3fc' },
          ].map((v) => (
            <g key={v.cx}>
              <circle cx={v.cx} cy="152" r="26" fill={v.fill} stroke={v.stroke} strokeWidth="4" />
              <line x1={v.cx - 18} y1="152" x2={v.cx + 18} y2="152" stroke="#fff" strokeWidth="3" />
              <line x1={v.cx} y1="134" x2={v.cx} y2="170" stroke="#fff" strokeWidth="3" />
            </g>
          ))}

          {/* Steel Toolbox */}
          <rect x="475" y="205" width="85" height="55" rx="6" fill="#dc2626" stroke="#991b1b" strokeWidth="3" />
          <rect x="502" y="193" width="30" height="12" rx="3" fill="none" stroke="#475569" strokeWidth="3" />
          <line x1="475" y1="225" x2="560" y2="225" stroke="#991b1b" strokeWidth="2.5" />
        </g>

        {/* SOUTH (1200..1800): Morse Beacon + Fuse Panel */}
        <g transform="translate(1200, 0)">
          <rect x="115" y="185" width="105" height="22" rx="4" fill="#334155" />
          <circle cx="167" cy="142" r="32" fill="#fbbf24" stroke="#d97706" strokeWidth="3" />
          <circle cx="167" cy="142" r="44" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="6 6" opacity="0.7" />

          <rect x="330" y="75" width="185" height="150" rx="10" fill="#cbd5e1" stroke="#475569" strokeWidth="3" />
          <rect x="348" y="95" width="34" height="110" rx="6" fill="#ef4444" stroke="#991b1b" strokeWidth="2" />
          <rect x="405" y="95" width="34" height="110" rx="6" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          <rect x="462" y="95" width="34" height="110" rx="6" fill="#06b6d4" stroke="#0e7490" strokeWidth="2" />
        </g>

        {/* WEST (1800..2400): Emergency Hatch + Air Vent */}
        <g transform="translate(1800, 0)">
          <rect x="170" y="70" width="260" height="185" rx="18" fill="#cbd5e1" stroke="#0284c7" strokeWidth="4" />
          <circle cx="260" cy="162" r="52" fill="#334155" stroke="#64748b" strokeWidth="5" />
          <line x1="218" y1="162" x2="302" y2="162" stroke="#94a3b8" strokeWidth="4" />
          <line x1="260" y1="120" x2="260" y2="204" stroke="#94a3b8" strokeWidth="4" />
          <circle cx="260" cy="162" r="12" fill="#0f172a" />
          <rect x="338" y="114" width="66" height="96" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />

          {/* Air Vent */}
          <rect x="470" y="90" width="75" height="75" rx="6" fill="#94a3b8" stroke="#475569" strokeWidth="3" />
          <line x1="482" y1="110" x2="533" y2="110" stroke="#334155" strokeWidth="4" />
          <line x1="482" y1="128" x2="533" y2="128" stroke="#334155" strokeWidth="4" />
          <line x1="482" y1="146" x2="533" y2="146" stroke="#334155" strokeWidth="4" />
        </g>
      </g>
    );
  };

  const renderHotspots = (offsetX: number) =>
    room.hotspots.map((spot) => {
      const isSolved =
        (spot.puzzleId && state.solvedPuzzles.includes(spot.puzzleId)) ||
        state.unlockedHotspots.includes(spot.id);
      const inspectorEntry = otherInspectors.find(([, hid]) => hid === spot.id);
      const ringColor = inspectorEntry
        ? PLAYER_RING_COLORS[
            Math.abs(inspectorEntry[0].charCodeAt(0)) % PLAYER_RING_COLORS.length
          ]
        : null;
      const x = WALL_OFFSET[spot.wall] + spot.x + offsetX;

      return (
        <g
          key={`${offsetX}-${spot.id}`}
          onClick={() => handleSpotClick(spot)}
          className="cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label={spot.label}
        >
          <rect
            x={x}
            y={spot.y}
            width={spot.width}
            height={spot.height}
            rx="10"
            fill="transparent"
            stroke={
              ringColor
                ? ringColor
                : selectedItem && spot.requiredItem === selectedItem
                ? '#7c3aed'
                : isSolved
                ? '#10b981'
                : 'transparent'
            }
            strokeWidth={ringColor || selectedItem || isSolved ? 3 : 0}
            className="transition hover:fill-slate-900/5"
          />
          {ringColor && <circle cx={x + spot.width - 12} cy={spot.y + 12} r="7" fill={ringColor} />}
        </g>
      );
    });

  return (
    <div className="space-y-1.5">
      {/* Compass & Drag Hint above the image */}
      <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-500">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
            {getCompassLabel(panX)}
          </span>
          <span>Drag or swipe to look around 360°</span>
        </div>
      </div>

      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative w-full touch-pan-y overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <svg
          viewBox={`${panX} 0 600 320`}
          className="block h-auto w-full select-none"
        >
          {renderRoomContent(0)}
          {renderRoomContent(PANORAMA_WIDTH)}
          {renderHotspots(0)}
          {renderHotspots(PANORAMA_WIDTH)}
        </svg>
      </div>
    </div>
  );
}
