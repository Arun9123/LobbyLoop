import type { GameBoardProps } from '../../types/game';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import { StoneCluster } from './Art';
import { P1_STORE, P2_STORE, type MancalaMove, type MancalaState } from './rules';

export function MancalaBoard({
  state,
  currentPlayerId,
  viewerPlayerId,
  players,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<MancalaState, MancalaMove>) {
  const canInteract = !disabled && outcome.status === 'ongoing' && !state.winnerId && !state.isDraw;
  const isPassAndPlay = players[1]?.id === 'local-p2';
  const flipBoard = !isPassAndPlay && viewerPlayerId === state.playerIds[1];

  const [p1, p2] = state.playerIds;
  const isP1Turn = currentPlayerId === p1;

  // Counter-clockwise flow: left column top->bottom, bottom store, right column bottom->top, top store
  const leftPits = flipBoard ? [7, 8, 9, 10, 11, 12] : [0, 1, 2, 3, 4, 5];
  const rightPits = flipBoard ? [5, 4, 3, 2, 1, 0] : [12, 11, 10, 9, 8, 7];
  const topStore = flipBoard ? P1_STORE : P2_STORE;
  const bottomStore = flipBoard ? P2_STORE : P1_STORE;
  const leftOwner = flipBoard ? p2 : p1;
  const rightOwner = flipBoard ? p1 : p2;

  const isPitPlayable = (pit: number) => {
    if (!canInteract || state.pits[pit] <= 0) return false;
    return isP1Turn ? pit >= 0 && pit <= 5 : pit >= 7 && pit <= 12;
  };

  const handlePitClick = (pit: number) => {
    if (!isPitPlayable(pit)) return;
    playTapSound(500 + (state.pits[pit] % 5) * 45);
    triggerHaptic(18);
    onMove({ pit });
  };

  const ownerDot = (pid: string) =>
    state.colors[pid] === 'blue' ? 'bg-indigo-500' : 'bg-rose-500';

  const renderPit = (pit: number) => {
    const count = state.pits[pit];
    const playable = isPitPlayable(pit);
    const isLast = state.lastPit === pit;
    const isCaptured = state.lastCapturePit === pit;

    return (
      <button
        key={pit}
        type="button"
        disabled={!playable}
        onClick={() => handlePitClick(pit)}
        aria-label={`Pit with ${count} stones`}
        className={[
          'relative w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-full bg-amber-950/85 border-2 flex items-center justify-center transition-all focus:outline-none shadow-inner',
          playable
            ? 'border-amber-300/95 hover:scale-105 hover:border-white active:scale-95 cursor-pointer'
            : 'border-amber-900/70 cursor-default',
          isLast ? 'ring-2 ring-emerald-400' : '',
          isCaptured ? 'ring-2 ring-rose-400' : '',
        ].join(' ')}
      >
        {count > 0 && (
          <div className="w-[78%] h-[78%]">
            <StoneCluster count={count} />
          </div>
        )}
        <span className="absolute -bottom-1 z-10 px-1.5 py-[1px] rounded-full bg-amber-100 border border-amber-800/40 text-[9.5px] font-black text-amber-950 tabular-nums shadow-xs leading-none">
          {count}
        </span>
      </button>
    );
  };

  const renderStore = (storeIdx: number, ownerId: string) => {
    const count = state.pits[storeIdx];
    const isLast = state.lastPit === storeIdx;
    return (
      <div
        className={[
          'relative w-full h-11 sm:h-12 rounded-full bg-amber-950/90 border-2 border-amber-900/70 shadow-inner flex items-center justify-between px-3 gap-2',
          isLast ? 'ring-2 ring-emerald-400' : '',
        ].join(' ')}
      >
        <span className={`w-2.5 h-2.5 rounded-full border border-white/60 shrink-0 ${ownerDot(ownerId)}`} />
        <div className="flex-1 h-full py-0.5 flex items-center justify-center overflow-hidden">
          {count > 0 && <StoneCluster count={count} large />}
        </div>
        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-[11px] font-black text-amber-950 tabular-nums shadow-xs leading-none shrink-0">
          {count}
        </span>
      </div>
    );
  };

  const leftName = players.find((p) => p.id === leftOwner)?.name ?? 'Player 1';
  const rightName = players.find((p) => p.id === rightOwner)?.name ?? 'Player 2';

  return (
    <div className="space-y-2">
      {/* Status */}
      <div className="px-3 py-1 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-700 text-center max-w-[290px] mx-auto truncate">
        {state.statusNote}
      </div>

      {/* Column labels */}
      <div className="max-w-[260px] sm:max-w-[290px] mx-auto flex items-center justify-between px-1.5 text-[10px] font-bold text-slate-500">
        <span className="inline-flex items-center gap-1 truncate">
          <span className={`w-2 h-2 rounded-full shrink-0 ${ownerDot(leftOwner)}`} />
          <span className="truncate">{leftName}</span>
          <span className="text-slate-400">↓</span>
        </span>
        <span className="inline-flex items-center gap-1 truncate">
          <span className="text-slate-400">↑</span>
          <span className="truncate">{rightName}</span>
          <span className={`w-2 h-2 rounded-full shrink-0 ${ownerDot(rightOwner)}`} />
        </span>
      </div>

      {/* Compact Wooden Mancala Board sized to fit mobile viewports */}
      <div className="w-full max-w-[260px] sm:max-w-[290px] mx-auto rounded-[1.85rem] p-2.5 bg-gradient-to-b from-amber-700 to-amber-800 border-[3px] border-amber-900 shadow-lg space-y-2">
        {/* Top Store */}
        {renderStore(topStore, rightOwner)}

        {/* Two Columns of 6 Pits */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 justify-items-center py-0.5">
          {leftPits.map((lPit, rowIdx) => (
            <div key={lPit} className="contents">
              {renderPit(lPit)}
              {renderPit(rightPits[rowIdx])}
            </div>
          ))}
        </div>

        {/* Bottom Store */}
        {renderStore(bottomStore, leftOwner)}
      </div>

      <div className="text-center text-[10.5px] leading-snug font-medium text-slate-500 max-w-[300px] mx-auto">
        Down left, up right · Store = extra turn · Empty pit captures across.
      </div>
    </div>
  );
}
