import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import { getEscapeRoom } from './rooms';
import type { EscapeRoomMove, EscapeRoomState, HotspotConfig } from './types';
import { RoomSelector } from './components/RoomSelector';
import { ViewportSVG } from './components/ViewportSVG';
import { HotspotModal } from './components/HotspotModal';
import { InventoryTray } from './components/InventoryTray';
import { HintDrawer } from './components/HintDrawer';
import { VictorySummary } from './components/VictorySummary';
import { sfx } from './utils/sfx';

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function EscapeRoomBoard({
  state,
  currentPlayerId,
  players,
  onMove,
  disabled,
}: GameBoardProps<EscapeRoomState, EscapeRoomMove>) {
  const [activeHotspot, setActiveHotspot] = useState<HotspotConfig | null>(null);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [viewportToast, setViewportToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [muted, setMuted] = useState(() => sfx.isMuted());
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setViewportToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setViewportToast(null);
    }, 3400);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (state.phase !== 'playing') return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [state.phase]);

  // Close open modal if room transitions to escaped or selector
  useEffect(() => {
    if (state.phase !== 'playing') {
      setActiveHotspot(null);
      setSelectedItem(null);
      setShowHints(false);
    }
  }, [state.phase]);

  useEffect(() => {
    if (state.phase === 'escaped') {
      sfx.escape();
    }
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

  const completedSteps = room.puzzleSteps.filter((pid) =>
    state.solvedPuzzles.includes(pid)
  ).length;

  const handleHotspotClick = (hotspot: HotspotConfig) => {
    if (disabled) return;

    // Pure decoys give instant atmospheric feedback without interrupting flow with a modal
    if (hotspot.widget === 'decoy') {
      const msg = selectedItem
        ? `Using ${room.items[selectedItem]?.name ?? 'that'} on ${hotspot.label} does nothing.`
        : hotspot.flavorText ?? `${hotspot.label}: Nothing unusual here.`;
      sfx.tapDecoy();
      showToast(msg);
      return;
    }

    // If holding an item and tapping an unrelated object, still let player inspect,
    // or if it's a locked hotspot, show quick feedback inside the modal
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
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base">
              {room.title}
            </h2>
            <div
              className="hidden items-center gap-1 sm:flex"
              title={`Progress: ${completedSteps}/${room.puzzleSteps.length} solved`}
            >
              {room.puzzleSteps.map((pid) => {
                const done = state.solvedPuzzles.includes(pid);
                return (
                  <span
                    key={pid}
                    className={`h-2 w-2 rounded-full transition-colors ${done ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}
                  />
                );
              })}
            </div>
          </div>
          {state.lastActionMessage && (
            <p className="truncate text-xs text-slate-500">
              {state.lastActionMessage}
            </p>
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
            className="rounded-lg bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 transition hover:bg-amber-200"
          >
            Hint
          </button>
          <button
            type="button"
            onClick={() => setMuted(sfx.toggleMute())}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={muted ? 'Unmute SFX' : 'Mute SFX'}
            className="inline-flex items-center justify-center rounded-lg bg-slate-100 p-1.5 text-slate-700 transition hover:bg-slate-200"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-slate-500" />
            ) : (
              <Volume2 className="h-4 w-4 text-slate-700" />
            )}
          </button>
        </div>
      </div>

      {/* Interactive 360° SVG Room Viewport */}
      <ViewportSVG
        room={room}
        state={state}
        players={players}
        currentPlayerId={currentPlayerId}
        selectedItem={selectedItem}
        viewportToast={viewportToast}
        onHotspotClick={handleHotspotClick}
      />

      {/* Shared Inventory Tray */}
      <InventoryTray
        room={room}
        inventory={state.inventory}
        selectedItem={selectedItem}
        onSelectItem={setSelectedItem}
      />

      {/* Hotspot Inspection & Tactile Puzzle Modal */}
      {activeHotspot && (
        <HotspotModal
          room={room}
          hotspot={activeHotspot}
          state={state}
          selectedItem={selectedItem}
          onMove={(move) => {
            if (move.type === 'collect_item') sfx.collect();
            else if (move.type === 'use_item' || move.type === 'submit_puzzle') sfx.solve();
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
