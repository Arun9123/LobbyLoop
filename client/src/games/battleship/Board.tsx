import { useEffect, useState } from 'react';
import { Crosshair, Eye, RotateCw, Shuffle, Shield, Trash2 } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import { ShipSvg } from './Art';
import {
  FLEET,
  generateRandomFleet,
  getShipCells,
  GRID_SIZE,
  isShipSunk,
  type BattleshipMove,
  type BattleshipState,
  type FleetShipDef,
  type ShipPlacement,
} from './rules';

export function BattleshipBoard({
  state,
  currentPlayerId,
  players,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<BattleshipState, BattleshipMove>) {
  const isPassAndPlay = players.some((p) => p.id === 'local-p2');
  const isSinglePlayer = players.some((p) => p.id === 'bot');

  // Determine which player's perspective we are rendering
  const viewerId = isPassAndPlay
    ? state.phase === 'placement'
      ? !state.ready[state.players[0]]
        ? state.players[0]
        : state.players[1]
      : state.currentPlayerId
    : isSinglePlayer
    ? state.players.find((id) => id !== 'bot') ?? state.players[0]
    : currentPlayerId;

  // Placement state
  const [draftShips, setDraftShips] = useState<ShipPlacement[]>([]);
  const [selectedShipId, setSelectedShipId] = useState<FleetShipDef['id']>('carrier');
  const [horizontal, setHorizontal] = useState(true);

  // Battle view tab: 'radar' (fire at enemy) vs 'fleet' (inspect own ships)
  const [tab, setTab] = useState<'radar' | 'fleet'>('radar');

  // Pass & Play privacy shield
  const [handoffAckKey, setHandoffAckKey] = useState<string>('');
  const currentHandoffKey = isPassAndPlay
    ? `${state.phase}-${viewerId}-${state.ready[state.players[0]]}-${state.ready[state.players[1]]}`
    : 'none';
  const showPrivacyShield =
    isPassAndPlay &&
    outcome.status === 'ongoing' &&
    handoffAckKey !== currentHandoffKey;

  useEffect(() => {
    setDraftShips([]);
    setSelectedShipId('carrier');
  }, [viewerId, state.phase]);

  const viewerName = players.find((p) => p.id === viewerId)?.name ?? 'Player';

  if (showPrivacyShield) {
    return (
      <div className="w-full max-w-[360px] mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
          <Eye className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900">Pass device to {viewerName}</h3>
          <p className="text-xs text-slate-500 mt-1">
            {state.phase === 'placement'
              ? 'Keep your fleet hidden while placing your 5 ships.'
              : 'Tap below when ready to take your turn.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setHandoffAckKey(currentHandoffKey)}
          className="w-full py-2.5 px-4 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-sm font-semibold transition-colors"
        >
          I&apos;m {viewerName} — Show Board
        </button>
      </div>
    );
  }

  // 1. PLACEMENT PHASE
  if (state.phase === 'placement') {
    const alreadyReady = state.ready[viewerId];
    const occupiedMap = new Map<string, FleetShipDef['id']>();
    for (const s of draftShips) {
      for (const [sr, sc] of getShipCells(s)) {
        occupiedMap.set(`${sr},${sc}`, s.id);
      }
    }

    const handlePlaceAt = (r: number, c: number) => {
      if (alreadyReady) return;
      const def = FLEET.find((f) => f.id === selectedShipId);
      if (!def) return;

      const candidate: ShipPlacement = { id: def.id, r, c, horizontal };
      const cells = getShipCells(candidate);
      const valid = cells.every(
        ([cr, cc]) =>
          cr >= 0 &&
          cr < GRID_SIZE &&
          cc >= 0 &&
          cc < GRID_SIZE &&
          (!occupiedMap.has(`${cr},${cc}`) || occupiedMap.get(`${cr},${cc}`) === def.id)
      );
      if (!valid) return;

      const next = [...draftShips.filter((s) => s.id !== def.id), candidate];
      setDraftShips(next);

      const nextUnplaced = FLEET.find((f) => !next.some((s) => s.id === f.id));
      if (nextUnplaced) setSelectedShipId(nextUnplaced.id);
    };

    return (
      <div className="w-full max-w-[360px] mx-auto space-y-3 select-none">
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              {alreadyReady ? 'Waiting for opponent...' : `Place Fleet (${draftShips.length}/5)`}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={alreadyReady}
                onClick={() => setHorizontal((h) => !h)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1"
              >
                <RotateCw className="w-3 h-3" />
                {horizontal ? 'Horiz' : 'Vert'}
              </button>
              <button
                type="button"
                disabled={alreadyReady}
                onClick={() => setDraftShips(generateRandomFleet())}
                className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 disabled:opacity-50 text-indigo-700 text-[11px] font-semibold inline-flex items-center gap-1"
              >
                <Shuffle className="w-3 h-3" />
                Random
              </button>
              <button
                type="button"
                disabled={alreadyReady || draftShips.length === 0}
                onClick={() => {
                  setDraftShips([]);
                  setSelectedShipId('carrier');
                }}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-600"
                aria-label="Clear ships"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 10x10 Placement Grid with SVG ship overlays */}
          <div className="relative bg-slate-200 p-1 rounded-xl">
            <div className="grid grid-cols-10 gap-0.5">
              {Array.from({ length: GRID_SIZE }).map((_, r) =>
                Array.from({ length: GRID_SIZE }).map((__, c) => {
                  const shipId = occupiedMap.get(`${r},${c}`);
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      disabled={alreadyReady}
                      onClick={() => handlePlaceAt(r, c)}
                      aria-label={`Grid ${r + 1},${c + 1}`}
                      className={[
                        'aspect-square rounded-[4px] transition-colors',
                        shipId
                          ? 'bg-indigo-100/70'
                          : 'bg-white hover:bg-indigo-100',
                      ].join(' ')}
                    />
                  );
                })
              )}
            </div>

            {/* Rendered Ship SVGs */}
            <div className="pointer-events-none absolute inset-1">
              {draftShips.map((ship) => {
                const def = FLEET.find((f) => f.id === ship.id);
                if (!def) return null;
                const leftPct = (ship.c / GRID_SIZE) * 100;
                const topPct = (ship.r / GRID_SIZE) * 100;
                const widthPct = (def.length / GRID_SIZE) * 100;
                const heightPct = (1 / GRID_SIZE) * 100;

                return (
                  <div
                    key={ship.id}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${widthPct}%`,
                      height: `${heightPct}%`,
                      transformOrigin: 'top left',
                      transform: ship.horizontal
                        ? undefined
                        : `translateX(${100 / def.length}%) rotate(90deg)`,
                    }}
                    className="absolute flex items-center justify-center p-0.5 text-indigo-600"
                  >
                    <ShipSvg id={ship.id} className="w-full h-full" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5 Fleet Ships */}
          <div className="grid grid-cols-5 gap-1">
            {FLEET.map((def) => {
              const placed = draftShips.some((s) => s.id === def.id);
              const selected = selectedShipId === def.id;
              return (
                <button
                  key={def.id}
                  type="button"
                  disabled={alreadyReady}
                  onClick={() => setSelectedShipId(def.id)}
                  className={[
                    'p-1.5 rounded-xl border text-center flex flex-col items-center gap-1 transition-all',
                    selected
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : placed
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-slate-50 text-slate-600',
                  ].join(' ')}
                >
                  <ShipSvg id={def.id} className="w-full h-3.5" />
                  <span className="text-[9px] font-bold leading-none">{def.length}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={alreadyReady || draftShips.length !== FLEET.length}
            onClick={() => onMove({ type: 'place_fleet', ships: draftShips })}
            className="w-full py-2.5 rounded-xl bg-accent-600 hover:bg-accent-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold transition-colors"
          >
            {alreadyReady ? 'Fleet Locked In' : 'Confirm Fleet & Start'}
          </button>
        </div>
      </div>
    );
  }

  // 2. BATTLE PHASE
  const opponentId = state.players[0] === viewerId ? state.players[1] : state.players[0];
  const enemyBoard = state.boards[opponentId];
  const myBoard = state.boards[viewerId];
  const canFire = !disabled && outcome.status === 'ongoing' && tab === 'radar';

  const myShipCells = new Set<string>();
  for (const s of myBoard.ships) {
    for (const [sr, sc] of getShipCells(s)) myShipCells.add(`${sr},${sc}`);
  }

  return (
    <div className="w-full max-w-[360px] mx-auto space-y-3 select-none">
      {/* Radar / My Fleet Toggle */}
      <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-2xl border border-slate-200/80">
        <button
          type="button"
          onClick={() => setTab('radar')}
          className={[
            'py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors',
            tab === 'radar' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100',
          ].join(' ')}
        >
          <Crosshair className="w-3.5 h-3.5" />
          Target Radar
        </button>
        <button
          type="button"
          onClick={() => setTab('fleet')}
          className={[
            'py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors',
            tab === 'fleet' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100',
          ].join(' ')}
        >
          <Shield className="w-3.5 h-3.5" />
          My Fleet
        </button>
      </div>

      {/* 10x10 Battle Grid */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-3">
        <div className="grid grid-cols-10 gap-0.5 bg-slate-200 p-1 rounded-xl">
          {Array.from({ length: GRID_SIZE }).map((_, r) =>
            Array.from({ length: GRID_SIZE }).map((__, c) => {
              if (tab === 'radar') {
                const shot = enemyBoard.shots[r][c];
                const isLast =
                  state.lastShot?.targetId === opponentId &&
                  state.lastShot.r === r &&
                  state.lastShot.c === c;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    disabled={!canFire || shot !== null}
                    onClick={() => onMove({ type: 'fire', r, c })}
                    aria-label={`Fire at ${r + 1},${c + 1}`}
                    className={[
                      'aspect-square rounded-[4px] flex items-center justify-center transition-colors',
                      shot === 'hit'
                        ? 'bg-rose-500'
                        : shot === 'miss'
                        ? 'bg-slate-300'
                        : canFire
                        ? 'bg-slate-50 hover:bg-indigo-100 cursor-pointer'
                        : 'bg-slate-50 cursor-default',
                      isLast ? 'ring-2 ring-slate-900 z-10' : '',
                    ].join(' ')}
                  >
                    {shot === 'hit' && <span className="w-2 h-2 rounded-full bg-white" />}
                    {shot === 'miss' && <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />}
                  </button>
                );
              } else {
                const hasShip = myShipCells.has(`${r},${c}`);
                const shot = myBoard.shots[r][c];
                return (
                  <div
                    key={`${r}-${c}`}
                    className={[
                      'aspect-square rounded-[4px] flex items-center justify-center',
                      shot === 'hit'
                        ? 'bg-rose-500'
                        : hasShip
                        ? 'bg-indigo-600'
                        : shot === 'miss'
                        ? 'bg-slate-300'
                        : 'bg-slate-50',
                    ].join(' ')}
                  >
                    {shot === 'miss' && <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />}
                  </div>
                );
              }
            })
          )}
        </div>

        {/* Enemy ships remaining */}
        <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
          <span>
            Enemy ships left:{' '}
            {state.shipsRemaining?.[opponentId] ??
              enemyBoard.ships.filter((s) => !isShipSunk(s, enemyBoard.shots)).length}
            /5
          </span>
          {state.lastShot?.sunkShipId && (
            <span className="text-rose-600 font-bold">
              Sunk {state.lastShot.sunkShipId}!
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
