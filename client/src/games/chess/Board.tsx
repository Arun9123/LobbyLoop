import { useMemo, useState } from 'react';
import type { GameBoardProps } from '../../types/game.ts';
import { ChessPieceSvg, DARK_SQUARE, LIGHT_SQUARE } from './Art.tsx';
import {
  findKingSquare,
  getLegalMoves,
  type ChessMove,
  type ChessState,
  type PromotionType,
} from './rules.ts';

export function ChessBoard({
  state,
  viewerPlayerId,
  players,
  outcome,
  disabled,
  onMove,
}: GameBoardProps<ChessState, ChessMove>) {
  const canInteract = !disabled && outcome.status === 'ongoing' && !state.winnerId && !state.isDraw;

  const [selectedSq, setSelectedSq] = useState<number | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: number; to: number } | null>(null);

  const isVsBot = players.some((p) => p.id === 'bot');
  const isPassAndPlay = players[1]?.id === 'local-p2';
  const flipBoard = isVsBot
    ? state.playerIds[0] === 'bot'
    : !isPassAndPlay && viewerPlayerId === state.playerIds[1];

  const legalMoves = useMemo(
    () =>
      canInteract
        ? getLegalMoves(state.board, state.turn, state.castling, state.enPassantTarget)
        : [],
    [canInteract, state.board, state.turn, state.castling, state.enPassantTarget]
  );

  const targetsFromSelected = useMemo(() => {
    const map = new Map<number, ChessMove[]>();
    if (selectedSq === null) return map;
    for (const m of legalMoves) {
      if (m.from === selectedSq) {
        const list = map.get(m.to) ?? [];
        list.push(m);
        map.set(m.to, list);
      }
    }
    return map;
  }, [legalMoves, selectedSq]);

  const checkedKingSq = state.inCheck ? findKingSquare(state.board, state.turn) : -1;

  const handleSquareClick = (sq: number) => {
    if (!canInteract || pendingPromotion) return;

    const matchingMoves = targetsFromSelected.get(sq);
    if (matchingMoves && matchingMoves.length > 0) {
      if (matchingMoves.some((m) => m.promotion !== undefined)) {
        setPendingPromotion({ from: selectedSq!, to: sq });
      } else {
        setSelectedSq(null);
        onMove(matchingMoves[0]);
      }
      return;
    }

    const piece = state.board[sq];
    if (piece && piece.color === state.turn) {
      setSelectedSq(selectedSq === sq ? null : sq);
    } else {
      setSelectedSq(null);
    }
  };

  const handlePromote = (promo: PromotionType) => {
    if (!pendingPromotion) return;
    const { from, to } = pendingPromotion;
    setPendingPromotion(null);
    setSelectedSq(null);
    onMove({ from, to, promotion: promo });
  };

  const rows = flipBoard ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipBoard ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="space-y-2.5">
      {/* Status pill */}
      <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-700 truncate max-w-[360px] mx-auto text-center">
        {state.statusNote}
      </div>

      {/* 8x8 Chessboard */}
      <div className="relative w-full max-w-[360px] mx-auto p-1.5 rounded-2xl bg-[#78350F] shadow-sm">
        <div className="grid grid-cols-8 grid-rows-8 aspect-square w-full rounded-lg overflow-hidden">
          {rows.map((r) =>
            cols.map((c) => {
              const sq = r * 8 + c;
              const isLight = (r + c) % 2 === 0;
              const piece = state.board[sq];
              const isSelected = selectedSq === sq;
              const isLegalTarget = targetsFromSelected.has(sq);
              const isLast = state.lastMove && (state.lastMove.from === sq || state.lastMove.to === sq);
              const isChecked = sq === checkedKingSq;

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareClick(sq)}
                  className="relative flex items-center justify-center aspect-square w-full h-full overflow-hidden focus:outline-none"
                  style={{
                    backgroundColor: isLight ? LIGHT_SQUARE : DARK_SQUARE,
                  }}
                  aria-label={`Square ${String.fromCharCode(97 + c)}${8 - r}`}
                >
                  {isLast && (
                    <span className="absolute inset-0 bg-indigo-500/25 pointer-events-none" />
                  )}
                  {isSelected && (
                    <span className="absolute inset-0 bg-indigo-600/40 pointer-events-none" />
                  )}
                  {isChecked && (
                    <span className="absolute inset-0 bg-rose-600/55 pointer-events-none" />
                  )}
                  {piece && (
                    <svg viewBox="0 0 36 36" className="w-[88%] h-[88%] relative z-10 pointer-events-none">
                      <ChessPieceSvg color={piece.color} type={piece.type} size={36} />
                    </svg>
                  )}
                  {isLegalTarget && !piece && (
                    <span className="w-3 h-3 rounded-full bg-indigo-600/60 relative z-10 pointer-events-none" />
                  )}
                  {isLegalTarget && piece && (
                    <span className="absolute inset-0.5 rounded-full border-[3px] border-indigo-600/75 z-20 pointer-events-none" />
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Pawn Promotion Picker Overlay */}
        {pendingPromotion && (
          <div className="absolute inset-0 bg-slate-900/65 backdrop-blur-xs rounded-2xl flex items-center justify-center z-30 p-4">
            <div className="bg-white rounded-2xl p-4 shadow-xl space-y-3 text-center">
              <p className="text-xs font-bold text-slate-900">Choose Promotion Piece</p>
              <div className="grid grid-cols-4 gap-2">
                {(['q', 'r', 'b', 'n'] as PromotionType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handlePromote(t)}
                    className="w-12 h-12 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 flex items-center justify-center transition-colors"
                    aria-label={`Promote to ${t}`}
                  >
                    <svg viewBox="0 0 36 36" className="w-9 h-9">
                      <ChessPieceSvg color={state.turn} type={t} size={36} />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
