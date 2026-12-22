import { useState } from 'react';
import type { EscapeRoomMove, EscapeRoomState, HotspotConfig } from '../types';

interface HotspotModalProps {
  hotspot: HotspotConfig;
  state: EscapeRoomState;
  selectedItem: string | null;
  onMove: (move: EscapeRoomMove) => void;
  onClose: () => void;
}

export function HotspotModal({
  hotspot,
  state,
  selectedItem,
  onMove,
  onClose,
}: HotspotModalProps) {
  const [keypad, setKeypad] = useState('');
  const [valves, setValves] = useState({ red: false, amber: false, cyan: false });
  const [morseInput, setMorseInput] = useState('');
  const [fuseOrder, setFuseOrder] = useState<string[]>([]);
  const [mirrors, setMirrors] = useState<[number, number, number]>([1, 1, 1]);
  const [o2Levels, setO2Levels] = useState<[number, number, number]>([1, 1, 1]);
  const [error, setError] = useState<string | null>(null);

  const data = state.puzzleData;
  const isSolved = Boolean(hotspot.puzzleId && state.solvedPuzzles.includes(hotspot.puzzleId));

  const submitPuzzle = (puzzleId: string, answer: unknown) => {
    setError(null);
    onMove({ type: 'submit_puzzle', puzzleId, answer });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-lg font-bold text-slate-900">{hotspot.label}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* INFO WIDGETS */}
          {hotspot.id === 'wall-clock' && (
            <div className="rounded-xl bg-slate-800/70 p-4 text-center">
              <p className="text-sm text-slate-300">
                The ornate brass hands are frozen at exactly:
              </p>
              <p className="mt-2 text-3xl font-extrabold text-amber-400">
                {data.clockHour}:00
              </p>
            </div>
          )}

          {hotspot.id === 'bookshelf' && (
            <div className="rounded-xl bg-slate-800/70 p-4 text-center">
              <p className="text-sm text-slate-300">
                You count the books on the three shelves:
              </p>
              <p className="mt-2 text-lg font-bold text-rose-400">
                {data.crimsonBooks} Crimson Books
              </p>
              <p className="text-xs text-slate-400">
                ({data.totalBooks - data.crimsonBooks} Blue Books)
              </p>
            </div>
          )}

          {hotspot.id === 'sonar-screen' && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-500">Sonar Target Grid:</span>
                <span className="font-mono font-bold text-emerald-700">
                  X = {data.sonarX}, Y = {data.sonarY}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-2">
                <p className="font-semibold text-sky-700">Valve Pressure Rules:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                  <li>
                    <strong>RED</strong> is {data.valveTarget.red ? 'OPEN when X + Y > 0' : 'CLOSED unless X = 9'}
                  </li>
                  <li>
                    <strong>AMBER</strong> is {data.valveTarget.amber ? 'OPEN when Y is between 1 and 8' : 'CLOSED'}
                  </li>
                  <li>
                    <strong>CYAN</strong> is {data.valveTarget.cyan ? 'OPEN' : 'CLOSED'} (check parity: X+Y = {data.sonarX + data.sonarY})
                  </li>
                </ul>
              </div>
              <div className="border-t border-slate-200 pt-2">
                <p className="font-semibold text-sky-700">Hatch Override Formula:</p>
                <p className="mt-1 font-mono text-xs text-slate-600">
                  [X] [Y] [Morse Sum mod 10] [(X + Y + MorseSum) mod 10]
                </p>
              </div>
            </div>
          )}

          {/* COLLECT / SEARCH WIDGETS (Randomized Locations) */}
          {['uv-table', 'armchair', 'globe', 'lamp'].includes(hotspot.id) && (
            <div className="space-y-3 text-center">
              {data.uvLocation === hotspot.id ? (
                state.inventory.includes('uv-flashlight') ? (
                  <p className="text-sm text-emerald-600">
                    You already collected the UV Flashlight from here.
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-slate-700">
                      Tucked out of sight, you spot a heavy-duty <strong>UV Flashlight</strong>!
                    </p>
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
                      className="w-full rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-purple-500"
                    >
                      Collect UV Flashlight
                    </button>
                  </>
                )
              ) : (
                <p className="text-sm text-slate-500">
                  You search thoroughly, but nothing useful is hidden here.
                </p>
              )}
            </div>
          )}

          {['desk-drawer', 'fireplace'].includes(hotspot.id) && (
            <div className="space-y-3 text-center">
              {data.cipherLocation === hotspot.id ? (
                state.inventory.includes('cipher-note') ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <p className="font-bold">Cipher Note Formula:</p>
                    <p className="mt-1 font-mono text-xs">
                      [Clock Hour] [Crimson Books] [UV Roman] [(Sum) mod 10]
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="text-sm text-slate-700">
                      You find a folded <strong>Cipher Note</strong>!
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onMove({
                          type: 'collect_item',
                          itemId: 'cipher-note',
                          hotspotId: hotspot.id,
                        })
                      }
                      className="w-full rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-500"
                    >
                      Take Cipher Note
                    </button>
                  </>
                )
              ) : (
                <p className="text-sm text-slate-500">
                  Nothing useful here — keep looking around the room.
                </p>
              )}
            </div>
          )}

          {['periscope', 'pressure-gauge', 'toolbox', 'hull-vent'].includes(hotspot.id) && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-sm text-slate-600">
                Standard submarine hardware. No override codes or tools are hidden here.
              </p>
            </div>
          )}

          {/* BANK VAULT 404 WIDGETS */}
          {hotspot.id === 'cctv-monitor' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-sm text-slate-600">CAM-04 is locked onto Vault Sector:</p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-emerald-700">
                {data.camSector}
              </p>
            </div>
          )}

          {hotspot.id === 'deposit-box' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-sm text-slate-600">
                One safety deposit box is slightly ajar — Box Number:
              </p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-indigo-700">
                #{data.boxDigit}
              </p>
            </div>
          )}

          {hotspot.id === 'alarm-panel' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-sm text-slate-600">
                Vault Combination Formula:
              </p>
              <p className="mt-1 font-mono text-xs font-semibold text-slate-800">
                [CCTV Sector] [Deposit Box #] [Laser Sum mod 10] [(Sum) mod 10]
              </p>
            </div>
          )}

          {['blueprint', 'security-desk', 'guard-locker', 'filing-cabinet'].includes(hotspot.id) && (
            <div className="space-y-3 text-center">
              {data.blueprintLocation === hotspot.id ? (
                state.inventory.includes('vault-blueprint') ? (
                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                    <p className="font-bold">Vault Blueprint — Mirror Angles:</p>
                    <p className="mt-1 font-mono text-sm">
                      {(data.targetMirrors as number[]).join(' — ')}
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="text-sm text-slate-700">
                      You found the <strong>Vault Blueprint</strong> hidden here!
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onMove({
                          type: 'collect_item',
                          itemId: 'vault-blueprint',
                          hotspotId: hotspot.id,
                        })
                      }
                      className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500"
                    >
                      Take Vault Blueprint
                    </button>
                  </>
                )
              ) : (
                <p className="text-sm text-slate-500">
                  You search thoroughly, but nothing useful is hidden here.
                </p>
              )}
            </div>
          )}

          {hotspot.widget === 'laser-grid' && hotspot.puzzleId && (
            <div className="space-y-4">
              {isSolved ? (
                <p className="text-center text-sm font-semibold text-emerald-600">
                  Lasers disarmed! Mirror sum mod 10 = {data.laserSumMod10}
                </p>
              ) : (
                <>
                  <p className="text-center text-xs text-slate-600">
                    Align all 3 laser mirrors (1 = 45°, 2 = 90°, 3 = 135°).
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {mirrors.map((val, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setMirrors((prev) => {
                            const next = [...prev] as [number, number, number];
                            next[idx] = (next[idx] % 3) + 1;
                            return next;
                          })
                        }
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center hover:bg-slate-100"
                      >
                        <div className="text-xs text-slate-500">Mirror {idx + 1}</div>
                        <div className="mt-1 font-mono text-lg font-bold text-slate-900">{val}</div>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => submitPuzzle(hotspot.puzzleId!, mirrors)}
                    className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
                  >
                    Disarm Laser Grid
                  </button>
                </>
              )}
            </div>
          )}

          {/* SPACE STATION AIRLOCK WIDGETS */}
          {hotspot.id === 'star-map' && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-sm text-slate-600">
                Star Sector: <strong className="font-mono text-indigo-700">{data.starSector}</strong>
              </p>
              <p className="text-xs text-slate-600">
                Constellation Fuse Order:{' '}
                <strong className="font-mono text-slate-800">
                  {(data.fuseOrder as string[]).map((c) => c.toUpperCase()).join(' → ')}
                </strong>
              </p>
              <p className="text-xs text-slate-500">
                Airlock Formula: [Star Sector] [O2 Sum mod 10] [Fuse Digit (R=3, A=6, C=9)] [(Sum) mod 10]
              </p>
            </div>
          )}

          {['cryo-pod', 'solar-monitor', 'tool-locker'].includes(hotspot.id) && (
            <div className="space-y-3 text-center">
              {data.keycardLocation === hotspot.id ? (
                state.inventory.includes('crew-keycard') ? (
                  <p className="text-sm text-emerald-600">
                    You already collected the Crew Keycard from here.
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-slate-700">
                      You found the <strong>Crew Keycard</strong>!
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onMove({
                          type: 'collect_item',
                          itemId: 'crew-keycard',
                          hotspotId: hotspot.id,
                        })
                      }
                      className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-500"
                    >
                      Take Crew Keycard
                    </button>
                  </>
                )
              ) : (
                <p className="text-sm text-slate-500">
                  You inspect carefully, but nothing useful is hidden here.
                </p>
              )}
            </div>
          )}

          {hotspot.widget === 'o2-gauges' && hotspot.puzzleId && (
            <div className="space-y-4">
              {isSolved ? (
                <p className="text-center text-sm font-semibold text-emerald-600">
                  O2 calibrated! Sum mod 10 = {data.o2SumMod10}
                </p>
              ) : (
                <>
                  <p className="text-center text-xs text-slate-600">
                    Set the 3 O2 tank levels (1–3) to match the Crew Log Terminal.
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {o2Levels.map((val, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setO2Levels((prev) => {
                            const next = [...prev] as [number, number, number];
                            next[idx] = (next[idx] % 3) + 1;
                            return next;
                          })
                        }
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center hover:bg-slate-100"
                      >
                        <div className="text-xs text-slate-500">Tank {idx + 1}</div>
                        <div className="mt-1 font-mono text-lg font-bold text-slate-900">{val}</div>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => submitPuzzle(hotspot.puzzleId!, o2Levels)}
                    className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-bold text-white hover:bg-sky-500"
                  >
                    Calibrate O2
                  </button>
                </>
              )}
            </div>
          )}

          {hotspot.id === 'crew-log' && hotspot.widget === 'item-target' && isSolved && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-center text-xs text-indigo-900">
              <strong>Crew Log Unlocked:</strong> Set O2 Tanks to{' '}
              <span className="font-mono font-bold">
                {(data.o2Target as number[]).join(' - ')}
              </span>
            </div>
          )}

          {/* ITEM TARGET (PAINTING) */}
          {hotspot.widget === 'item-target' && (
            <div className="space-y-3 text-center">
              {isSolved ? (
                <div className="rounded-xl bg-purple-950/60 p-4">
                  <p className="text-xs uppercase tracking-wider text-purple-300">
                    UV Ink Revealed
                  </p>
                  <p className="mt-1 text-4xl font-extrabold text-purple-300">
                    {data.romanNumeral}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">(Value: {data.romanValue})</p>
                </div>
              ) : selectedItem === hotspot.requiredItem ? (
                <button
                  type="button"
                  onClick={() =>
                    onMove({
                      type: 'use_item',
                      itemId: selectedItem!,
                      targetHotspotId: hotspot.id,
                    })
                  }
                  className="w-full rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-purple-500"
                >
                  Shine UV Flashlight on Painting
                </button>
              ) : (
                <p className="text-sm text-slate-300">
                  The oil painting looks ordinary in dim light. Select the{' '}
                  <span className="font-semibold text-purple-300">UV Flashlight</span> from your
                  inventory tray to inspect it.
                </p>
              )}
            </div>
          )}

          {/* 4-DIGIT KEYPAD */}
          {hotspot.widget === 'keypad-4' && hotspot.puzzleId && (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-950 p-3 text-center font-mono text-2xl tracking-[0.5em] text-sky-400">
                {keypad.padEnd(4, '•')}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      if (key === 'C') setKeypad('');
                      else if (key === 'OK') submitPuzzle(hotspot.puzzleId!, keypad);
                      else if (keypad.length < 4) setKeypad((k) => k + key);
                    }}
                    className={`rounded-xl py-2.5 text-sm font-bold transition ${
                      key === 'OK'
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : key === 'C'
                        ? 'bg-rose-600/80 text-white hover:bg-rose-500'
                        : 'bg-slate-800 text-white hover:bg-slate-700'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* VALVES */}
          {hotspot.widget === 'valves' && hotspot.puzzleId && (
            <div className="space-y-4">
              {isSolved ? (
                <p className="text-center text-sm font-semibold text-emerald-400">
                  Hull pressure stabilized!
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    {(['red', 'amber', 'cyan'] as const).map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setValves((v) => ({ ...v, [color]: !v[color] }))}
                        className={`rounded-xl border p-3 text-center text-xs font-bold uppercase transition ${
                          valves[color]
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                            : 'border-slate-700 bg-slate-800 text-slate-400'
                        }`}
                      >
                        <div>{color}</div>
                        <div className="mt-1 text-sm">{valves[color] ? 'OPEN' : 'CLOSED'}</div>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => submitPuzzle(hotspot.puzzleId!, valves)}
                    className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-bold text-white hover:bg-sky-500"
                  >
                    Apply Valve Pressure
                  </button>
                </>
              )}
            </div>
          )}

          {/* MORSE */}
          {hotspot.widget === 'morse' && hotspot.puzzleId && (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-950 p-3 text-center">
                <p className="text-xs text-slate-400">Beacon Blink Groups (Count dots per group)</p>
                <div className="mt-2 flex justify-center gap-4 font-mono text-lg text-amber-400">
                  {(data.morseDigits as number[]).map((count, idx) => (
                    <span key={idx} className="rounded bg-slate-900 px-2.5 py-1">
                      {'•'.repeat(count)}
                    </span>
                  ))}
                </div>
              </div>
              {isSolved ? (
                <p className="text-center text-sm font-semibold text-emerald-400">
                  Morse Decoded! Sum mod 10 = {data.morseSumMod10}
                </p>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={3}
                    value={morseInput}
                    onChange={(e) => setMorseInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="3 digits (e.g. 241)"
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-center font-mono text-white"
                  />
                  <button
                    type="button"
                    onClick={() => submitPuzzle(hotspot.puzzleId!, morseInput)}
                    className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-500"
                  >
                    Decode
                  </button>
                </div>
              )}
            </div>
          )}

          {/* FUSES */}
          {hotspot.widget === 'fuses' && hotspot.puzzleId && (
            <div className="space-y-3">
              <p className="text-center text-xs text-slate-300">
                Tap fuses in target order:{' '}
                <span className="font-mono font-bold text-sky-300">
                  {(data.fuseOrder as string[]).map((c) => c.toUpperCase()).join(' → ')}
                </span>
              </p>
              {isSolved ? (
                <p className="text-center text-sm font-semibold text-emerald-400">
                  Fuses routed! Hatch power is online.
                </p>
              ) : (
                <>
                  <div className="flex justify-center gap-2">
                    {(['red', 'amber', 'cyan'] as const).map((color) => (
                      <button
                        key={color}
                        type="button"
                        disabled={fuseOrder.includes(color)}
                        onClick={() => setFuseOrder((prev) => [...prev, color])}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold uppercase text-white disabled:opacity-40"
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                  <div className="text-center font-mono text-xs text-slate-400">
                    Selected: {fuseOrder.length ? fuseOrder.join(' → ').toUpperCase() : 'None'}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFuseOrder([])}
                      className="flex-1 rounded-xl bg-slate-800 py-2 text-xs font-bold text-slate-300"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      disabled={fuseOrder.length !== 3}
                      onClick={() => submitPuzzle(hotspot.puzzleId!, fuseOrder)}
                      className="flex-1 rounded-xl bg-sky-600 py-2 text-xs font-bold text-white disabled:opacity-40"
                    >
                      Route Fuses
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {error && <p className="text-center text-xs font-semibold text-rose-400">{error}</p>}
        </div>
      </div>
    </div>
  );
}
