import { useEffect, useRef, useState } from 'react';
import { Flame, Hammer, Trophy } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import { playTapSound, triggerHaptic } from '../../utils/sound';
import { MoleSvg } from './Art';
import { HOLE_COUNT, TOTAL_WAVES, type WhackAMoleMove, type WhackAMoleState } from './rules';

export function WhackAMoleBoard({
  state,
  viewerPlayerId,
  players,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<WhackAMoleState, WhackAMoleMove>) {
  const playerId = viewerPlayerId ?? players[0]?.id ?? state.playerIds[0];
  const board = state.boards[playerId];
  const [swingHole, setSwingHole] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ hole: number; text: string; color: string } | null>(null);
  const waveRef = useRef<number>(-1);
  const feedbackTimer = useRef<number | null>(null);

  const isPlaying =
    Boolean(board) && !board.finished && outcome.status === 'ongoing' && !disabled;
  const activeWave = board ? state.waves[board.currentWave] : undefined;

  // Auto-advance wave timer
  useEffect(() => {
    if (!isPlaying || !activeWave) return;
    if (waveRef.current === activeWave.index) return;
    waveRef.current = activeWave.index;

    const timer = window.setTimeout(() => {
      onMove({ type: 'advance_wave', waveIndex: activeWave.index });
    }, activeWave.durationMs);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, activeWave?.index]);

  useEffect(() => {
    return () => {
      if (feedbackTimer.current) window.clearTimeout(feedbackTimer.current);
    };
  }, []);

  if (!board) return null;

  const multiplier = Math.min(3, 1 + Math.floor(Math.max(0, board.combo - 1) / 4));
  const progressPct = (Math.min(board.currentWave, TOTAL_WAVES) / TOTAL_WAVES) * 100;

  const handleHit = (hole: number) => {
    if (!isPlaying || !activeWave) return;
    if (board.hitHoles.includes(hole)) return;

    setSwingHole(hole);
    window.setTimeout(() => setSwingHole((cur) => (cur === hole ? null : cur)), 170);

    const target = activeWave.targets.find((t) => t.hole === hole);
    if (!target) {
      playTapSound(190);
      triggerHaptic(15);
      showFeedback(hole, 'MISS', 'text-slate-500');
    } else if (target.kind === 'bomb') {
      playTapSound(130);
      triggerHaptic(60);
      showFeedback(hole, '-20', 'text-rose-600');
    } else {
      const nextMult = Math.min(3, 1 + Math.floor(board.combo / 4));
      const pts = (target.kind === 'gold' ? 25 : 10) * nextMult;
      playTapSound(target.kind === 'gold' ? 760 : 540);
      triggerHaptic(target.kind === 'gold' ? 32 : 20);
      showFeedback(hole, `+${pts}`, target.kind === 'gold' ? 'text-amber-500' : 'text-emerald-600');
    }

    onMove({ type: 'whack', waveIndex: activeWave.index, hole });
  };

  const showFeedback = (hole: number, text: string, color: string) => {
    setFeedback({ hole, text, color });
    if (feedbackTimer.current) window.clearTimeout(feedbackTimer.current);
    feedbackTimer.current = window.setTimeout(() => setFeedback(null), 450);
  };

  return (
    <div className="space-y-3">
      {/* HUD */}
      <div className="max-w-[360px] mx-auto grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-white border border-slate-200 px-2.5 py-1.5 text-center">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Score</div>
          <div className="text-base font-black text-slate-900 tabular-nums">{board.score}</div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 px-2.5 py-1.5 text-center">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Combo</div>
          <div className="text-base font-black text-amber-600 inline-flex items-center gap-0.5 tabular-nums">
            <Flame className="w-3.5 h-3.5" />
            {board.combo}
            {multiplier > 1 && <span className="text-[10px] font-extrabold text-rose-500 ml-0.5">×{multiplier}</span>}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 px-2.5 py-1.5 text-center">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Wave</div>
          <div className="text-base font-black text-slate-900 tabular-nums">
            {Math.min(board.currentWave + 1, TOTAL_WAVES)}/{TOTAL_WAVES}
          </div>
        </div>
      </div>

      {/* Wave progress bar */}
      <div className="max-w-[360px] mx-auto h-2 rounded-full bg-slate-200 overflow-hidden">
        <div
          className="h-full bg-emerald-500 transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* 3x3 Lawn Arcade Board */}
      <div className="w-full max-w-[360px] mx-auto rounded-3xl p-3 bg-gradient-to-b from-emerald-500 to-emerald-600 border-4 border-emerald-700 shadow-lg">
        <div className="grid grid-cols-3 gap-2.5">
          {Array.from({ length: HOLE_COUNT }).map((_, hole) => {
            const target = activeWave?.targets.find((t) => t.hole === hole);
            const wasHit = board.hitHoles.includes(hole);
            const visible = Boolean(target && !wasHit && isPlaying);
            const isSwinging = swingHole === hole;
            const fb = feedback?.hole === hole ? feedback : null;

            return (
              <button
                key={hole}
                type="button"
                disabled={!isPlaying}
                onClick={() => handleHit(hole)}
                aria-label={`Hole ${hole + 1}`}
                className="relative aspect-square rounded-2xl bg-emerald-400/35 border border-emerald-700/30 flex items-end justify-center overflow-hidden focus:outline-none active:scale-95 transition-transform select-none"
              >
                {/* Dirt pit */}
                <div className="absolute bottom-1.5 w-[78%] h-[30%] rounded-[50%] bg-amber-950 shadow-inner border-2 border-amber-900" />

                {/* Popping mole or bomb */}
                <div
                  className={[
                    'relative w-[78%] h-[78%] mb-2 transition-all duration-150 pointer-events-none',
                    visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-8 scale-75 opacity-0',
                  ].join(' ')}
                >
                  {target && <MoleSvg kind={target.kind} />}
                </div>

                {/* Hammer swing overlay */}
                {isSwinging && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/25 pointer-events-none animate-pop-in">
                    <Hammer className="w-9 h-9 text-amber-900 -rotate-45 drop-shadow-md" />
                  </div>
                )}

                {/* Floating score popup */}
                {fb && (
                  <span
                    className={`absolute top-1.5 inset-x-0 text-center text-sm font-black drop-shadow-sm pointer-events-none animate-pop-in ${fb.color}`}
                  >
                    {fb.text}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary when finished */}
      {board.finished ? (
        <div className="max-w-[360px] mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <div>
              <div className="text-xs font-bold text-slate-900">Final Score: {board.score}</div>
              <div className="text-[11px] text-slate-600">
                {board.hits} hits · Best combo {board.maxCombo} · {board.bombsHit} bombs
              </div>
            </div>
          </div>
          {!state.winnerId && !state.isDraw && (
            <span className="text-[11px] font-semibold text-emerald-700">Waiting...</span>
          )}
        </div>
      ) : (
        <div className="text-center text-xs font-medium text-slate-500">
          Tap moles (+10) & golden helmets (+25) · Dodge bombs (-20)!
        </div>
      )}
    </div>
  );
}
