import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, Minimize2, NotebookText, Volume2, VolumeX } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import { projectStateForPlayer } from './engine';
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
}: GameBoardProps<EscapeRoomState, EscapeRoomMove>) {
  const [activeHotspot, setActiveHotspot] = useState<HotspotConfig | null>(null);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [viewportToast, setViewportToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [muted, setMuted] = useState(() => sfx.isMuted());
  const [calloutOpen, setCalloutOpen] = useState(false);
  const [calloutInput, setCalloutInput] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const fullscreenRef = useRef<HTMLDivElement>(null);

  const toggleFullscreen = useCallback(async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      setLeftDrawerOpen(false);
      setRightDrawerOpen(false);
      try {
        await fullscreenRef.current?.requestFullscreen?.();
        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (mode: string) => Promise<void>;
        };
        await orientation?.lock?.('landscape');
      } catch {
        // iOS Safari / desktop fallback: CSS fixed inset-0 handles fullscreen
      }
    } else {
      setIsFullscreen(false);
      setLeftDrawerOpen(false);
      setRightDrawerOpen(false);
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen?.();
        }
        screen.orientation?.unlock?.();
      } catch {
        // ignore
      }
    }
  }, [isFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen((prev) => (prev ? false : prev));
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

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

  // Close open modal and exit fullscreen if room transitions to escaped or selector
  useEffect(() => {
    if (state.phase !== 'playing') {
      setActiveHotspot(null);
      setSelectedItem(null);
      setShowHints(false);
      setLeftDrawerOpen(false);
      setRightDrawerOpen(false);
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          void document.exitFullscreen?.();
        }
        screen.orientation?.unlock?.();
      } catch {
        // ignore
      }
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
        playerCount={players.length}
        isHost={!state.hostId || currentPlayerId === state.hostId}
        onSelectRoom={(roomId, mode) => onMove({ type: 'select_room', roomId, mode })}
      />
    );
  }

  const room = getEscapeRoom(state.roomId);
  if (!room) return null;

  const elapsedSeconds = state.startedAt
    ? Math.max(0, Math.floor(((state.escapedAt ?? now) - state.startedAt) / 1000))
    : 0;

  const viewState = projectStateForPlayer(state, currentPlayerId);

  if (state.phase === 'escaped') {
    const winnerName = players.find((p) => p.id === state.winnerId)?.name;
    const raceStandings =
      state.mode === 'race'
        ? players.map((p) => {
            const run = state.playerRuns[p.id];
            const solvedCount = run
              ? room.puzzleSteps.filter((pid) => run.solvedPuzzles.includes(pid)).length
              : 0;
            const pElapsed =
              run?.escapedAt && state.startedAt
                ? Math.max(0, Math.floor((run.escapedAt - state.startedAt) / 1000))
                : null;
            return {
              id: p.id,
              name: p.name,
              solvedCount,
              totalPuzzles: room.puzzleSteps.length,
              elapsedSeconds: pElapsed,
              isWinner: p.id === state.winnerId,
            };
          })
        : undefined;

    return (
      <div className="py-4">
        <VictorySummary
          roomTitle={room.title}
          mode={state.mode}
          elapsedSeconds={elapsedSeconds}
          hintsUsed={viewState.hintsUsed}
          winnerName={winnerName}
          raceStandings={raceStandings}
          onPlayAgain={() => onMove({ type: 'play_again' })}
          onChooseAnother={() => onMove({ type: 'back_to_selector' })}
        />
      </div>
    );
  }

  const completedSteps = room.puzzleSteps.filter((pid) =>
    viewState.solvedPuzzles.includes(pid)
  ).length;

  const handleHotspotClick = (hotspot: HotspotConfig) => {
    if (state.phase !== 'playing') return;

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
    <div
      ref={fullscreenRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-slate-950 overflow-hidden'
          : 'mx-auto w-full max-w-3xl space-y-3'
      }
    >
      {/* Top HUD (Normal mode) */}
      {!isFullscreen && (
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
                  const done = viewState.solvedPuzzles.includes(pid);
                  return (
                    <span
                      key={pid}
                      className={`h-2 w-2 rounded-full transition-colors ${done ? 'bg-emerald-500' : 'bg-slate-200'}`}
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
      )}

      {/* Fullscreen Landscape Overlay HUD */}
      {isFullscreen && (
        <>
          {/* Top-Left: Timer & Progress */}
          <div className="pointer-events-auto fixed top-2 left-2.5 z-20 flex items-center gap-2 rounded-xl bg-slate-950/75 px-2.5 py-1 text-xs text-white backdrop-blur-md border border-white/10">
            <span className="font-mono font-bold text-emerald-400">
              {formatTimer(elapsedSeconds)}
            </span>
            <div className="flex items-center gap-1">
              {room.puzzleSteps.map((pid) => {
                const done = viewState.solvedPuzzles.includes(pid);
                return (
                  <span
                    key={pid}
                    className={`h-1.5 w-1.5 rounded-full ${done ? 'bg-emerald-400' : 'bg-slate-600'}`}
                  />
                );
              })}
            </div>
            {state.mode === 'race' && players.length > 1 && (
              <span className="text-[11px] font-semibold text-rose-300">
                {completedSteps}/{room.puzzleSteps.length}
              </span>
            )}
          </div>

          {/* Top-Right: Hint, Mute, Exit Fullscreen */}
          <div className="pointer-events-auto fixed top-2 right-2.5 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowHints(true)}
              className="rounded-lg bg-amber-500/90 px-2.5 py-1 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-400"
            >
              Hint
            </button>
            <button
              type="button"
              onClick={() => setMuted(sfx.toggleMute())}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="rounded-lg bg-slate-950/75 p-1.5 text-white backdrop-blur-md border border-white/10 hover:bg-slate-900"
            >
              {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label="Exit fullscreen"
              className="rounded-lg bg-slate-950/75 p-1.5 text-white backdrop-blur-md border border-white/10 hover:bg-slate-900"
            >
              <Minimize2 className="h-4 w-4" />
            </button>
          </div>

          {/* Left Edge Tab & Drawer: Clue Board (Co-op) */}
          {state.mode === 'coop' && state.pinnedClues.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  setLeftDrawerOpen((v) => !v);
                  setRightDrawerOpen(false);
                }}
                className="fixed top-1/2 left-0 z-20 -translate-y-1/2 flex items-center gap-1 rounded-r-xl bg-indigo-600/90 px-2 py-2.5 text-[11px] font-bold text-white shadow-lg backdrop-blur-md hover:bg-indigo-500"
              >
                <NotebookText className="h-3.5 w-3.5" />
                <span>{state.pinnedClues.length}</span>
              </button>
              {leftDrawerOpen && (
                <div className="fixed inset-y-12 left-2 z-30 w-64 overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/90 p-3 text-white shadow-2xl backdrop-blur-md">
                  <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                      Clue Board
                    </span>
                    <button
                      type="button"
                      onClick={() => setLeftDrawerOpen(false)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {state.pinnedClues.map((clue) => (
                      <div
                        key={clue.id}
                        className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs"
                      >
                        <span className="font-bold text-indigo-300">[{clue.wall}] </span>
                        <span className="text-slate-300">{clue.label}: </span>
                        <span className="font-mono font-bold text-white">{clue.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Right Edge Tab & Drawer: Team Callouts (Co-op) */}
          {state.mode === 'coop' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setRightDrawerOpen((v) => !v);
                  setLeftDrawerOpen(false);
                }}
                className="fixed top-1/2 right-0 z-20 -translate-y-1/2 flex items-center gap-1 rounded-l-xl bg-slate-900/90 border border-r-0 border-white/15 px-2 py-2.5 text-[11px] font-bold text-white shadow-lg backdrop-blur-md hover:bg-slate-800"
              >
                <MessageSquare className="h-3.5 w-3.5 text-sky-400" />
                <span>{state.callouts.length}</span>
              </button>
              {rightDrawerOpen && (
                <div className="fixed inset-y-12 right-2 z-30 flex w-64 flex-col rounded-2xl border border-white/15 bg-slate-950/90 p-3 text-white shadow-2xl backdrop-blur-md">
                  <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                      Team Callouts
                    </span>
                    <button
                      type="button"
                      onClick={() => setRightDrawerOpen(false)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="flex-1 space-y-1 overflow-y-auto text-xs">
                    {state.callouts.length === 0 ? (
                      <p className="text-slate-400">No callouts yet.</p>
                    ) : (
                      state.callouts.map((c) => {
                        const sender = players.find((p) => p.id === c.playerId)?.name ?? 'Teammate';
                        return (
                          <div key={c.id}>
                            <span className="font-bold text-sky-300">{sender}: </span>
                            <span className="text-slate-200">{c.text}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {['Check North!', 'Found a clue!', 'Need item here', 'Ready to solve'].map(
                      (quick) => (
                        <button
                          key={quick}
                          type="button"
                          onClick={() => onMove({ type: 'send_callout', text: quick })}
                          className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-white/20"
                        >
                          {quick}
                        </button>
                      )
                    )}
                  </div>
                  <form
                    className="mt-2 flex gap-1"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!calloutInput.trim()) return;
                      onMove({ type: 'send_callout', text: calloutInput });
                      setCalloutInput('');
                    }}
                  >
                    <input
                      type="text"
                      value={calloutInput}
                      onChange={(e) => setCalloutInput(e.target.value)}
                      placeholder="Callout..."
                      maxLength={120}
                      className="min-w-0 flex-1 rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-xs text-white placeholder-slate-400 outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-sky-500 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-sky-400"
                    >
                      Send
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Race Mode Live Rival Progress HUD (Normal mode) */}
      {!isFullscreen && state.mode === 'race' && players.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs">
          <span className="font-bold uppercase tracking-wider text-rose-700">Race:</span>
          {players.map((p) => {
            const run = state.playerRuns[p.id];
            const solved = run
              ? room.puzzleSteps.filter((pid) => run.solvedPuzzles.includes(pid)).length
              : 0;
            const isMe = p.id === currentPlayerId;
            return (
              <span
                key={p.id}
                className={`rounded-lg px-2 py-0.5 font-semibold ${
                  isMe
                    ? 'bg-slate-900 text-white'
                    : 'border border-rose-200 bg-white text-slate-700'
                }`}
              >
                {p.name}: {solved}/{room.puzzleSteps.length}
              </span>
            );
          })}
        </div>
      )}

      {/* Interactive 360° SVG Room Viewport */}
      <ViewportSVG
        room={room}
        state={viewState}
        players={players}
        currentPlayerId={currentPlayerId}
        selectedItem={selectedItem}
        viewportToast={viewportToast}
        onHotspotClick={handleHotspotClick}
        onPingHotspot={
          state.mode === 'coop'
            ? (spot) => onMove({ type: 'ping_hotspot', hotspotId: spot.id })
            : undefined
        }
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => void toggleFullscreen()}
      />

      {/* Fullscreen Bottom-Center Compact Inventory Dock */}
      {isFullscreen && viewState.inventory.length > 0 && (
        <div className="pointer-events-auto fixed bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-950/80 px-3 py-1.5 backdrop-blur-md">
          {viewState.inventory.map((itemId) => {
            const item = room.items[itemId];
            if (!item) return null;
            const active = selectedItem === itemId;
            return (
              <button
                key={itemId}
                type="button"
                onClick={() => setSelectedItem(active ? null : itemId)}
                className={`rounded-xl px-2.5 py-1 text-xs font-bold transition ${
                  active
                    ? 'bg-violet-600 text-white ring-2 ring-violet-300'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Inventory Tray (Normal mode) */}
      {!isFullscreen && (
        <InventoryTray
          room={room}
          inventory={viewState.inventory}
          selectedItem={selectedItem}
          onSelectItem={setSelectedItem}
        />
      )}

      {/* Co-op Shared Clue Board & Quick Callouts (Normal mode) */}
      {!isFullscreen && state.mode === 'coop' && (
        <div className="space-y-2">
          {state.pinnedClues.length > 0 && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 px-3.5 py-2.5">
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                Clue Board
              </div>
              <div className="flex flex-wrap gap-1.5">
                {state.pinnedClues.map((clue) => (
                  <span
                    key={clue.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                  >
                    <span className="text-indigo-600">[{clue.wall}]</span>
                    <span className="text-slate-500">{clue.label}:</span>
                    <span className="font-mono font-bold text-slate-900">{clue.value}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2 shadow-sm">
              <button
                type="button"
                onClick={() => setCalloutOpen((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-bold text-slate-700"
              >
                <span>Team Callouts ({state.callouts.length})</span>
                <span className="text-slate-400">{calloutOpen ? 'Hide' : 'Show'}</span>
              </button>
              {calloutOpen && (
                <div className="mt-2 space-y-2 border-t border-slate-100 pt-2">
                  <div className="max-h-28 space-y-1 overflow-y-auto text-xs">
                    {state.callouts.length === 0 ? (
                      <p className="text-slate-400">No callouts yet.</p>
                    ) : (
                      state.callouts.map((c) => {
                        const sender = players.find((p) => p.id === c.playerId)?.name ?? 'Teammate';
                        return (
                          <div key={c.id} className="text-slate-700">
                            <span className="font-bold text-indigo-600">{sender}: </span>
                            <span>{c.text}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {['Check North!', 'Found a clue!', 'Need item here', 'Ready to solve'].map(
                      (quick) => (
                        <button
                          key={quick}
                          type="button"
                          onClick={() => onMove({ type: 'send_callout', text: quick })}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          {quick}
                        </button>
                      )
                    )}
                  </div>
                  <form
                    className="flex gap-1.5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!calloutInput.trim()) return;
                      onMove({ type: 'send_callout', text: calloutInput });
                      setCalloutInput('');
                    }}
                  >
                    <input
                      type="text"
                      value={calloutInput}
                      onChange={(e) => setCalloutInput(e.target.value)}
                      placeholder="Send quick callout..."
                      maxLength={120}
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs outline-none focus:border-indigo-400"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-500"
                    >
                      Send
                    </button>
                  </form>
                </div>
              )}
          </div>
        </div>
      )}

      {/* Hotspot Inspection & Tactile Puzzle Modal */}
      {activeHotspot && (
        <HotspotModal
          room={room}
          hotspot={activeHotspot}
          state={viewState}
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
          state={viewState}
          onRevealHint={(puzzleId) => onMove({ type: 'reveal_hint', puzzleId })}
          onClose={() => setShowHints(false)}
        />
      )}
    </div>
  );
}
