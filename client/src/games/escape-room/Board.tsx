import { useEffect, useState } from 'react';
import type { GameBoardProps } from '../../types/game';
import { getEscapeRoom } from './rooms';
import type { EscapeRoomMove, EscapeRoomState, HotspotConfig } from './types';
import { RoomSelector } from './components/RoomSelector';
import { ViewportSVG } from './components/ViewportSVG';
import { HotspotModal } from './components/HotspotModal';
import { InventoryTray } from './components/InventoryTray';
import { HintDrawer } from './components/HintDrawer';
import { VictorySummary } from './components/VictorySummary';

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function EscapeRoomBoard({
  state,
  currentPlayerId,
  onMove,
  disabled,
}: GameBoardProps<EscapeRoomState, EscapeRoomMove>) {
  const [activeHotspot, setActiveHotspot] = useState<HotspotConfig | null>(null);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (state.phase !== 'playing') return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [state.phase]);

  if (state.phase === 'selecting' || !state.roomId) {
    return (
      <RoomSelector
        disabled={disabled}
        onSelectRoom={(roomId) => onMove({ type: 'select_room', roomId })}
      />
    );
  }

  const room = getEscapeRoom(state.roomId);
  if (!room) return null;

  const elapsedSeconds = state.startedAt
    ? Math.max(0, Math.floor(((state.escapedAt ?? now) - state.startedAt) / 1000))
    : 0;

  if (state.phase === 'escaped') {
    return (
      <div className="py-4">
        <VictorySummary
          roomTitle={room.title}
          elapsedSeconds={elapsedSeconds}
          hintsUsed={state.hintsUsed}
          onPlayAgain={() => onMove({ type: 'play_again' })}
          onChooseAnother={() => onMove({ type: 'back_to_selector' })}
        />
      </div>
    );
  }

  const handleHotspotClick = (hotspot: HotspotConfig) => {
    if (disabled) return;
    onMove({ type: 'inspect_hotspot', hotspotId: hotspot.id });
    setActiveHotspot(hotspot);
  };

  const handleCloseHotspot = () => {
    onMove({ type: 'inspect_hotspot', hotspotId: null });
    setActiveHotspot(null);
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-3">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
        <div>
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">{room.title}</h2>
          {state.lastActionMessage && (
            <p className="text-xs text-slate-500">{state.lastActionMessage}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700">
            {formatTimer(elapsedSeconds)}
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
            Hints: {state.hintsUsed}
          </span>
          <button
            type="button"
            onClick={() => setShowHints(true)}
            className="rounded-lg bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-200"
          >
            Need a Hint?
          </button>
        </div>
      </div>

      {/* Interactive SVG Room Viewport */}
      <ViewportSVG
        room={room}
        state={state}
        currentPlayerId={currentPlayerId}
        selectedItem={selectedItem}
        onHotspotClick={handleHotspotClick}
      />

      {/* Shared Inventory Tray */}
      <InventoryTray
        room={room}
        inventory={state.inventory}
        selectedItem={selectedItem}
        onSelectItem={setSelectedItem}
      />

      {/* Hotspot Inspection Modal */}
      {activeHotspot && (
        <HotspotModal
          hotspot={activeHotspot}
          state={state}
          selectedItem={selectedItem}
          onMove={(move) => {
            onMove(move);
            if (move.type === 'use_item') {
              setSelectedItem(null);
            }
          }}
          onClose={handleCloseHotspot}
        />
      )}

      {/* 3-Tier Progressive Hint Drawer */}
      {showHints && (
        <HintDrawer
          room={room}
          state={state}
          onRevealHint={(puzzleId) => onMove({ type: 'reveal_hint', puzzleId })}
          onClose={() => setShowHints(false)}
        />
      )}
    </div>
  );
}
