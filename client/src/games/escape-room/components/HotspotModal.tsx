import { useState } from 'react';
import type {
  EscapeRoomMove,
  EscapeRoomState,
  HotspotConfig,
  RoomConfig,
} from '../types';
import { UVPaintingWidget } from '../widgets/UVPaintingWidget';
import { BookshelfPullWidget } from '../widgets/BookshelfPullWidget';
import { RotarySafeWidget } from '../widgets/RotarySafeWidget';
import { SonarConsoleWidget } from '../widgets/SonarConsoleWidget';
import { ValveManifoldWidget } from '../widgets/ValveManifoldWidget';
import { MorseBeaconWidget } from '../widgets/MorseBeaconWidget';
import { FuseBoardWidget } from '../widgets/FuseBoardWidget';
import { CCTVMonitorWidget } from '../widgets/CCTVMonitorWidget';
import { LaserGridWidget } from '../widgets/LaserGridWidget';
import { VaultWheelWidget } from '../widgets/VaultWheelWidget';
import { StarMapWidget } from '../widgets/StarMapWidget';
import { O2RegulatorWidget } from '../widgets/O2RegulatorWidget';
import { sfx } from '../utils/sfx';

interface HotspotModalProps {
  room: RoomConfig;
  hotspot: HotspotConfig;
  state: EscapeRoomState;
  selectedItem: string | null;
  onMove: (move: EscapeRoomMove) => void;
  onClose: () => void;
}

const ANGLE_TEXT: Record<number, string> = { 1: '45°', 2: '90°', 3: '135°' };

export function HotspotModal({
  room,
  hotspot,
  state,
  selectedItem,
  onMove,
  onClose,
}: HotspotModalProps) {
  const [keypad, setKeypad] = useState('');
  const [error, setError] = useState<string | null>(null);

  const data = state.puzzleData;
  const isSolved = Boolean(
    hotspot.puzzleId && state.solvedPuzzles.includes(hotspot.puzzleId)
  );
  const isLocked = Boolean(
    !isSolved &&
      hotspot.requiresSolved?.some((req) => !state.solvedPuzzles.includes(req))
  );

  const submitPuzzle = (puzzleId: string, answer: unknown) => {
    const check = room.validatePuzzle(puzzleId, answer, state);
    if (!check.ok) {
      sfx.error();
      setError(check.error ?? 'Incorrect answer.');
      return;
    }
    setError(null);
    onMove({ type: 'submit_puzzle', puzzleId, answer });
  };

  const handleUseItem = (itemId: string) => {
    if (room.validateUseItem) {
      const check = room.validateUseItem(itemId, hotspot.id, state);
      if (!check.ok) {
        sfx.error();
        setError(check.error ?? 'That item does not work here.');
        return;
      }
    }
    setError(null);
    onMove({
      type: 'use_item',
      itemId,
      targetHotspotId: hotspot.id,
    });
  };

  const hasRequiredItem = Boolean(
    hotspot.requiredItem && state.inventory.includes(hotspot.requiredItem)
  );

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 sm:text-lg">
              {hotspot.label}
            </h3>
            {isSolved && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                Solved
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {state.mode === 'coop' && (
              <button
                type="button"
                onClick={() => onMove({ type: 'ping_hotspot', hotspotId: hotspot.id })}
                title="Ping this object for teammates"
                className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 transition hover:bg-sky-100"
              >
                Ping
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {/* LOCKED PREREQUISITE STATE */}
          {isLocked && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
              <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                🔒
              </div>
              <p className="text-sm font-semibold text-amber-900">
                Not Ready Yet
              </p>
              <p className="mt-1 text-xs text-amber-800/80">
                {hotspot.lockedMessage ??
                  'Something else in the room must be solved first.'}
              </p>
            </div>
          )}

          {/* ==================== MIDNIGHT STUDY ==================== */}
          {!isLocked && hotspot.id === 'wall-clock' && (
            <div className="flex flex-col items-center rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 text-center">
              <svg viewBox="0 0 120 120" className="h-28 w-28">
                <circle cx="60" cy="60" r="54" fill="#451a03" stroke="#d97706" strokeWidth="4" />
                <circle cx="60" cy="60" r="46" fill="#fffbeb" stroke="#b45309" strokeWidth="1.5" />
                {Array.from({ length: 12 }).map((_, i) => {
                  const a = (i * 30 * Math.PI) / 180;
                  return (
                    <line
                      key={i}
                      x1={60 + 36 * Math.sin(a)}
                      y1={60 - 36 * Math.cos(a)}
                      x2={60 + 42 * Math.sin(a)}
                      y2={60 - 42 * Math.cos(a)}
                      stroke="#451a03"
                      strokeWidth={i % 3 === 0 ? 2.5 : 1.2}
                    />
                  );
                })}
                <line
                  x1="60"
                  y1="60"
                  x2={60 + 26 * Math.sin(((data.clockHour ?? 3) * 30 * Math.PI) / 180)}
                  y2={60 - 26 * Math.cos(((data.clockHour ?? 3) * 30 * Math.PI) / 180)}
                  stroke="#1c1917"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <line x1="60" y1="60" x2="60" y2="24" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="60" cy="60" r="4" fill="#d97706" />
              </svg>
              <p className="mt-2 text-xs text-slate-600">
                The brass pendulum ticks, yet the hands remain frozen at:
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-amber-800">
                {data.clockHour}:00
              </p>
            </div>
          )}

          {!isLocked && hotspot.id === 'fireplace' && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-900 p-4 text-center text-slate-100">
              <p className="text-xs uppercase tracking-widest text-amber-300/80">
                Mantelpiece Frieze Engraving
              </p>
              <div className="flex items-center justify-center gap-4 py-2">
                {Array.from({ length: Number(data.hearthStars ?? 2) }).map((_, i) => (
                  <svg key={i} viewBox="0 0 24 24" className="h-9 w-9 fill-amber-400 drop-shadow">
                    <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8-5.1-4.7 6.9-.8z" />
                  </svg>
                ))}
              </div>
              <p className="text-xs text-slate-300">
                Above the crackling embers,{' '}
                <strong className="text-amber-300">
                  {data.hearthStars} gleaming brass star{data.hearthStars === 1 ? '' : 's'}
                </strong>{' '}
                are inlaid into the dark stone frieze.
              </p>
            </div>
          )}

          {!isLocked && hotspot.id === 'painting' && (
            <UVPaintingWidget
              state={state}
              selectedItem={selectedItem}
              onUnlock={() => handleUseItem('uv-flashlight')}
            />
          )}

          {!isLocked && hotspot.widget === 'bookshelf-pull' && hotspot.puzzleId && (
            <BookshelfPullWidget
              state={state}
              onSubmit={(seq) => submitPuzzle(hotspot.puzzleId!, seq)}
            />
          )}

          {!isLocked && hotspot.widget === 'rotary-safe' && hotspot.puzzleId && (
            <RotarySafeWidget
              onSubmit={(code) => submitPuzzle(hotspot.puzzleId!, code)}
            />
          )}

          {!isLocked &&
            room.id === 'midnight-study' &&
            ['uv-table', 'armchair', 'globe', 'lamp'].includes(hotspot.id) && (
              <div className="space-y-3 text-center">
                {data.uvLocation === hotspot.id ? (
                  state.inventory.includes('uv-flashlight') ? (
                    <p className="rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
                      You already collected the UV Flashlight from here.
                    </p>
                  ) : (
                    <>
                      <div className="rounded-xl border border-purple-200 bg-purple-50 p-4">
                        <p className="text-sm font-semibold text-purple-950">
                          Tucked in the shadows, you spot a heavy-duty{' '}
                          <strong>UV Flashlight</strong>!
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onMove({
                            type: 'collect_item',
                            itemId: 'uv-flashlight',
                            hotspotId: hotspot.id,
                          });
                          onClose();
                        }}
                        className="w-full rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-purple-500"
                      >
                        Collect UV Flashlight
                      </button>
                    </>
                  )
                ) : (
                  <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                    You search carefully around the {hotspot.label.toLowerCase()}, but
                    nothing useful is tucked away here.
                  </p>
                )}
              </div>
            )}

          {!isLocked && hotspot.id === 'desk-drawer' && (
            <div className="space-y-3 text-center">
              {isSolved ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                    Cipher Note Recovered
                  </p>
                  <p className="mt-2 font-mono text-xs font-bold leading-relaxed">
                    [Clock Hour] [Crimson Books] [UV Roman] [(Sum + Hearth Stars) mod 10]
                  </p>
                  <p className="mt-2 text-xs text-amber-800/80">
                    Use this 4-digit formula on the Brass Rotary Safe on the West wall.
                  </p>
                </div>
              ) : hasRequiredItem ? (
                <>
                  <p className="text-sm text-slate-600">
                    {hotspot.itemPrompt?.lockedText}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleUseItem('brass-key')}
                    className="w-full rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-amber-500"
                  >
                    {hotspot.itemPrompt?.actionLabel ?? 'Unlock Drawer'}
                  </button>
                </>
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                  {hotspot.itemPrompt?.lockedText}
                </p>
              )}
            </div>
          )}

          {/* ==================== SUBMARINE BREACH ==================== */}
          {!isLocked && hotspot.id === 'sonar-screen' && (
            <SonarConsoleWidget state={state} />
          )}

          {!isLocked && hotspot.id === 'pressure-gauge' && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-900 p-4 text-center text-slate-100">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Hull Integrity Telemetry
              </p>
              <p
                className={`font-mono text-3xl font-black ${
                  state.solvedPuzzles.includes('valve_puzzle')
                    ? 'text-emerald-400'
                    : 'text-rose-400'
                }`}
              >
                {state.solvedPuzzles.includes('valve_puzzle') ? '190 PSI' : '480 PSI'}
              </p>
              <p className="text-xs text-slate-300">
                {state.solvedPuzzles.includes('valve_puzzle')
                  ? 'Pressure nominal. Steam leak sealed and auxiliary power restored to South bulkhead.'
                  : 'WARNING: Hull over-pressurized! Balance the Ballast Valve Manifold using the Sonar CRT rules.'}
              </p>
            </div>
          )}

          {!isLocked &&
            room.id === 'submarine-breach' &&
            ['toolbox', 'hull-vent', 'periscope'].includes(hotspot.id) && (
              <div className="space-y-3 text-center">
                {data.fuseCoreLocation === hotspot.id ? (
                  state.inventory.includes('fuse-core') ? (
                    <p className="rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
                      You already collected the Spare Fuse Core from here.
                    </p>
                  ) : (
                    <>
                      <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
                        <p className="text-sm font-semibold text-sky-950">
                          Wedged inside the compartment, you spot a glass{' '}
                          <strong>Spare Fuse Core</strong>!
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onMove({
                            type: 'collect_item',
                            itemId: 'fuse-core',
                            hotspotId: hotspot.id,
                          });
                          onClose();
                        }}
                        className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-sky-500"
                      >
                        Collect Spare Fuse Core
                      </button>
                    </>
                  )
                ) : (
                  <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                    You inspect the {hotspot.label.toLowerCase()} closely—just standard
                    pressure fittings and damp steel.
                  </p>
                )}
              </div>
            )}

          {!isLocked && hotspot.widget === 'valves' && hotspot.puzzleId && (
            <ValveManifoldWidget
              state={state}
              onSubmit={(valves) => submitPuzzle(hotspot.puzzleId!, valves)}
            />
          )}

          {!isLocked && hotspot.widget === 'morse' && hotspot.puzzleId && (
            <MorseBeaconWidget
              state={state}
              onSubmit={(digits) => submitPuzzle(hotspot.puzzleId!, digits)}
            />
          )}

          {!isLocked && hotspot.widget === 'fuses' && hotspot.puzzleId && (
            <FuseBoardWidget
              isSolved={isSolved}
              solvedOrder={(data.fuseOrder as string[]) ?? ['red', 'amber', 'cyan']}
              hasRequiredPart={
                room.id === 'submarine-breach'
                  ? state.inventory.includes('fuse-core')
                  : true
              }
              missingPartMessage="Slot missing a Spare Fuse Core! Search the submarine's Toolbox, Air Vent, or Periscope column first."
              solvedMessage={
                room.id === 'submarine-breach'
                  ? 'Fuses routed! Emergency Hatch Keypad on the West wall is now online.'
                  : `Fuses routed! Airlock Panel energized (Fuse Digit = ${data.fuseDigit}).`
              }
              subtitle={
                room.id === 'submarine-breach'
                  ? 'Insert the 3 fuse cartridges in the sequence decoded from the Morse Signal Beacon.'
                  : 'Insert the 3 fuse cartridges in the Constellation Order shown on the Star Map Viewport.'
              }
              onSubmit={(order) => submitPuzzle(hotspot.puzzleId!, order)}
            />
          )}

          {/* ==================== BANK VAULT 404 ==================== */}
          {!isLocked && hotspot.id === 'cctv-monitor' && (
            <CCTVMonitorWidget state={state} />
          )}

          {!isLocked && hotspot.widget === 'laser-grid' && hotspot.puzzleId && (
            <LaserGridWidget
              state={state}
              onSubmit={(mirrors) => submitPuzzle(hotspot.puzzleId!, mirrors)}
            />
          )}

          {!isLocked && hotspot.id === 'deposit-box' && (
            <div className="space-y-3 text-center">
              <div className="rounded-xl border border-amber-300/70 bg-slate-900 p-4 text-slate-100">
                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
                  Ajar Safety Deposit Box
                </p>
                <p className="mt-1 font-mono text-3xl font-black text-amber-300">
                  BOX #{data.boxDigit}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Remember this box number for the Vault Wheel combination.
                </p>
              </div>

              {state.inventory.includes('vault-keycard') ? (
                <p className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
                  You already retrieved the Vault Override Keycard from Box #{data.boxDigit}.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onMove({
                      type: 'collect_item',
                      itemId: 'vault-keycard',
                      hotspotId: hotspot.id,
                    });
                    onClose();
                  }}
                  className="w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-500"
                >
                  Retrieve Vault Override Keycard
                </button>
              )}
            </div>
          )}

          {!isLocked &&
            room.id === 'bank-vault-404' &&
            ['blueprint', 'security-desk', 'guard-locker', 'filing-cabinet'].includes(
              hotspot.id
            ) && (
              <div className="space-y-3 text-center">
                {data.blueprintLocation === hotspot.id ? (
                  state.inventory.includes('vault-blueprint') ? (
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
                      <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                        Vault Blueprint — Optical Calibration
                      </p>
                      <p className="mt-1.5 font-mono text-sm font-extrabold">
                        {(data.targetMirrors as number[])
                          .map((m, i) => `M${i + 1}: ${m} (${ANGLE_TEXT[m]})`)
                          .join(' · ')}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                        <p className="text-sm font-semibold text-blue-950">
                          Tucked out of sight, you find the rolled cyan{' '}
                          <strong>Vault Blueprint</strong>!
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onMove({
                            type: 'collect_item',
                            itemId: 'vault-blueprint',
                            hotspotId: hotspot.id,
                          })
                        }
                        className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-500"
                      >
                        Collect Vault Blueprint
                      </button>
                    </>
                  )
                ) : (
                  <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                    You search the {hotspot.label.toLowerCase()} thoroughly, but nothing
                    useful is hidden here.
                  </p>
                )}
              </div>
            )}

          {!isLocked && hotspot.id === 'alarm-panel' && (
            <div className="space-y-3 text-center">
              {isSolved ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Lockdown Bypassed — Vault Formula
                  </p>
                  <p className="mt-2 font-mono text-xs font-extrabold">
                    [CCTV Sector] [Deposit Box #] [Laser Sum mod 10] [(Sum) mod 10]
                  </p>
                  <p className="mt-2 text-xs text-emerald-800/80">
                    The Titanium Vault Wheel on the West wall is now unlocked.
                  </p>
                </div>
              ) : hasRequiredItem ? (
                <>
                  <p className="text-sm text-slate-600">
                    {hotspot.itemPrompt?.lockedText}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleUseItem('vault-keycard')}
                    className="w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-500"
                  >
                    {hotspot.itemPrompt?.actionLabel ?? 'Swipe Vault Override Keycard'}
                  </button>
                </>
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                  {hotspot.itemPrompt?.lockedText}
                </p>
              )}
            </div>
          )}

          {!isLocked && hotspot.widget === 'vault-wheel' && hotspot.puzzleId && (
            <VaultWheelWidget
              onSubmit={(code) => submitPuzzle(hotspot.puzzleId!, code)}
            />
          )}

          {/* ==================== SPACE STATION AIRLOCK ==================== */}
          {!isLocked && hotspot.id === 'star-map' && (
            <StarMapWidget state={state} />
          )}

          {!isLocked && hotspot.id === 'crew-log' && (
            <div className="space-y-3 text-center">
              {isSolved ? (
                <div className="rounded-xl border border-indigo-200 bg-slate-950 p-4 text-slate-100">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                    Commander Log Decrypted
                  </p>
                  <p className="mt-2 text-xs text-slate-300">
                    Safe Atmospheric O2 Mixture (East Manifold):
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-3">
                    {(data.o2Target as number[]).map((lvl, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-sky-500/40 bg-sky-950/60 px-3 py-1.5 font-mono"
                      >
                        <div className="text-[9px] text-sky-300">TANK {idx + 1}</div>
                        <div className="text-lg font-black text-white">L{lvl}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : hasRequiredItem ? (
                <>
                  <p className="text-sm text-slate-600">
                    {hotspot.itemPrompt?.lockedText}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleUseItem('crew-keycard')}
                    className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500"
                  >
                    {hotspot.itemPrompt?.actionLabel ?? 'Swipe Crew Keycard'}
                  </button>
                </>
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                  {hotspot.itemPrompt?.lockedText}
                </p>
              )}
            </div>
          )}

          {!isLocked &&
            room.id === 'space-station-airlock' &&
            ['cryo-pod', 'solar-monitor', 'tool-locker'].includes(hotspot.id) && (
              <div className="space-y-3 text-center">
                {data.keycardLocation === hotspot.id ? (
                  state.inventory.includes('crew-keycard') ? (
                    <p className="rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
                      You already collected the Crew Keycard from here.
                    </p>
                  ) : (
                    <>
                      <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                        <p className="text-sm font-semibold text-indigo-950">
                          Secured by a magnetic clip, you find the{' '}
                          <strong>Crew Keycard</strong>!
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onMove({
                            type: 'collect_item',
                            itemId: 'crew-keycard',
                            hotspotId: hotspot.id,
                          });
                          onClose();
                        }}
                        className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500"
                      >
                        Collect Crew Keycard
                      </button>
                    </>
                  )
                ) : (
                  <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                    You inspect the {hotspot.label.toLowerCase()} closely—no crew badges
                    or override tools are tucked away here.
                  </p>
                )}
              </div>
            )}

          {!isLocked && hotspot.widget === 'o2-gauges' && hotspot.puzzleId && (
            <O2RegulatorWidget
              state={state}
              onSubmit={(levels) => submitPuzzle(hotspot.puzzleId!, levels)}
            />
          )}

          {/* ==================== 4-DIGIT BACKLIT KEYPAD ==================== */}
          {!isLocked && hotspot.widget === 'keypad-4' && hotspot.puzzleId && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-center shadow-inner">
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  4-Digit Override Code
                </div>
                <div className="mt-1 font-mono text-2xl font-black tracking-[0.55em] text-sky-400">
                  {keypad.padEnd(4, '•')}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map(
                  (key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        setError(null);
                        if (key === 'C') setKeypad('');
                        else if (key === 'OK') submitPuzzle(hotspot.puzzleId!, keypad);
                        else if (keypad.length < 4) setKeypad((k) => k + key);
                      }}
                      className={`rounded-xl py-2.5 text-sm font-bold shadow-xs transition active:scale-95 ${
                        key === 'OK'
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                          : key === 'C'
                          ? 'bg-rose-600 text-white hover:bg-rose-500'
                          : 'bg-slate-800 text-white hover:bg-slate-700'
                      }`}
                    >
                      {key}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* LIVE INLINE ERROR FEEDBACK */}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
