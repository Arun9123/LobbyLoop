import type { GameOutcome, MoveResult } from '../../types/game.ts';
import type { Player } from '../../types/player.ts';

export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PromotionType = 'q' | 'r' | 'b' | 'n';

export interface ChessPiece {
  color: PieceColor;
  type: PieceType;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessMove {
  from: number; // 0..63
  to: number; // 0..63
  promotion?: PromotionType;
}

export interface ChessMoveRecord extends ChessMove {
  piece: PieceType;
  color: PieceColor;
  captured: boolean;
  isCastle?: boolean;
  isEnPassant?: boolean;
}

export interface ChessState {
  playerIds: [string, string]; // [whiteId, blackId]
  currentPlayerId: string;
  board: Array<ChessPiece | null>; // 64 squares, row 0 = Black back rank (rank 8), row 7 = White back rank (rank 1)
  turn: PieceColor;
  castling: CastlingRights;
  enPassantTarget: number | null;
  halfmoveClock: number;
  positionCounts: Record<string, number>;
  lastMove: ChessMoveRecord | null;
  inCheck: boolean;
  winnerId: string | null;
  isDraw: boolean;
  drawReason: string | null;
  statusNote: string;
}

function createStartingBoard(): Array<ChessPiece | null> {
  const board: Array<ChessPiece | null> = Array(64).fill(null);
  const back: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  for (let c = 0; c < 8; c++) {
    board[c] = { color: 'b', type: back[c] };
    board[8 + c] = { color: 'b', type: 'p' };
    board[48 + c] = { color: 'w', type: 'p' };
    board[56 + c] = { color: 'w', type: back[c] };
  }
  return board;
}

export function positionKey(
  board: Array<ChessPiece | null>,
  turn: PieceColor,
  castling: CastlingRights,
  enPassantTarget: number | null
): string {
  const bStr = board.map((p) => (p ? `${p.color}${p.type}` : '.')).join('');
  const cStr = `${castling.wK ? 'K' : ''}${castling.wQ ? 'Q' : ''}${castling.bK ? 'k' : ''}${
    castling.bQ ? 'q' : ''
  }`;
  return `${bStr}|${turn}|${cStr}|${enPassantTarget ?? '-'}`;
}

export function createInitialState(players: Player[]): ChessState {
  const p1 = players[0]?.id ?? 'p1';
  const p2 = players[1]?.id ?? 'p2';
  const board = createStartingBoard();
  const castling: CastlingRights = { wK: true, wQ: true, bK: true, bQ: true };
  const key = positionKey(board, 'w', castling, null);
  return {
    playerIds: [p1, p2],
    currentPlayerId: p1,
    board,
    turn: 'w',
    castling,
    enPassantTarget: null,
    halfmoveClock: 0,
    positionCounts: { [key]: 1 },
    lastMove: null,
    inCheck: false,
    winnerId: null,
    isDraw: false,
    drawReason: null,
    statusNote: 'White to move.',
  };
}

export function isSquareAttacked(
  board: ReadonlyArray<ChessPiece | null>,
  square: number,
  byColor: PieceColor
): boolean {
  const tr = Math.floor(square / 8);
  const tc = square % 8;

  // Pawn attacks (byColor pawns attack toward target)
  const pawnDir = byColor === 'w' ? -1 : 1; // White pawns move -r, so a white pawn at (tr - pawnDir, tc +- 1) attacks (tr, tc)
  const pr = tr - pawnDir;
  if (pr >= 0 && pr < 8) {
    for (const dc of [-1, 1]) {
      const pc = tc + dc;
      if (pc >= 0 && pc < 8) {
        const piece = board[pr * 8 + pc];
        if (piece && piece.color === byColor && piece.type === 'p') return true;
      }
    }
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const r = tr + dr;
    const c = tc + dc;
    if (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = tr + dr;
      const c = tc + dc;
      if (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const p = board[r * 8 + c];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Straight rays (Rook / Queen)
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let r = tr + dr;
    let c = tc + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Diagonal rays (Bishop / Queen)
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    let r = tr + dr;
    let c = tc + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function findKingSquare(board: ReadonlyArray<ChessPiece | null>, color: PieceColor): number {
  return board.findIndex((p) => p?.color === color && p.type === 'k');
}

export function isKingInCheck(board: ReadonlyArray<ChessPiece | null>, color: PieceColor): boolean {
  const kSq = findKingSquare(board, color);
  if (kSq < 0) return false;
  return isSquareAttacked(board, kSq, color === 'w' ? 'b' : 'w');
}

function generatePseudoMoves(
  board: ReadonlyArray<ChessPiece | null>,
  turn: PieceColor,
  castling: CastlingRights,
  enPassantTarget: number | null
): ChessMove[] {
  const moves: ChessMove[] = [];
  const opp: PieceColor = turn === 'w' ? 'b' : 'w';

  for (let sq = 0; sq < 64; sq++) {
    const piece = board[sq];
    if (!piece || piece.color !== turn) continue;
    const r = Math.floor(sq / 8);
    const c = sq % 8;

    if (piece.type === 'p') {
      const dir = turn === 'w' ? -1 : 1;
      const startRow = turn === 'w' ? 6 : 1;
      const promoRow = turn === 'w' ? 0 : 7;
      const nr = r + dir;

      const pushPawn = (to: number) => {
        const toRow = Math.floor(to / 8);
        if (toRow === promoRow) {
          for (const promotion of ['q', 'r', 'b', 'n'] as PromotionType[]) {
            moves.push({ from: sq, to, promotion });
          }
        } else {
          moves.push({ from: sq, to });
        }
      };

      if (nr >= 0 && nr < 8) {
        const f1 = nr * 8 + c;
        if (!board[f1]) {
          pushPawn(f1);
          if (r === startRow) {
            const f2 = (r + dir * 2) * 8 + c;
            if (!board[f2]) moves.push({ from: sq, to: f2 });
          }
        }
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (nc < 0 || nc >= 8) continue;
          const cap = nr * 8 + nc;
          if (board[cap]?.color === opp || cap === enPassantTarget) {
            pushPawn(cap);
          }
        }
      }
    } else if (piece.type === 'n') {
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc;
          if (board[to]?.color !== turn) moves.push({ from: sq, to });
        }
      }
    } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
      const dirs: Array<[number, number]> = [];
      if (piece.type === 'b' || piece.type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      if (piece.type === 'r' || piece.type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc;
          const target = board[to];
          if (!target) {
            moves.push({ from: sq, to });
          } else {
            if (target.color === opp) moves.push({ from: sq, to });
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (piece.type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const to = nr * 8 + nc;
            if (board[to]?.color !== turn) moves.push({ from: sq, to });
          }
        }
      }
      // Castling
      if (turn === 'w' && sq === 60) {
        if (
          castling.wK &&
          board[63]?.color === 'w' &&
          board[63]?.type === 'r' &&
          !board[61] &&
          !board[62] &&
          !isSquareAttacked(board, 60, 'b') &&
          !isSquareAttacked(board, 61, 'b') &&
          !isSquareAttacked(board, 62, 'b')
        ) {
          moves.push({ from: 60, to: 62 });
        }
        if (
          castling.wQ &&
          board[56]?.color === 'w' &&
          board[56]?.type === 'r' &&
          !board[59] &&
          !board[58] &&
          !board[57] &&
          !isSquareAttacked(board, 60, 'b') &&
          !isSquareAttacked(board, 59, 'b') &&
          !isSquareAttacked(board, 58, 'b')
        ) {
          moves.push({ from: 60, to: 58 });
        }
      } else if (turn === 'b' && sq === 4) {
        if (
          castling.bK &&
          board[7]?.color === 'b' &&
          board[7]?.type === 'r' &&
          !board[5] &&
          !board[6] &&
          !isSquareAttacked(board, 4, 'w') &&
          !isSquareAttacked(board, 5, 'w') &&
          !isSquareAttacked(board, 6, 'w')
        ) {
          moves.push({ from: 4, to: 6 });
        }
        if (
          castling.bQ &&
          board[0]?.color === 'b' &&
          board[0]?.type === 'r' &&
          !board[3] &&
          !board[2] &&
          !board[1] &&
          !isSquareAttacked(board, 4, 'w') &&
          !isSquareAttacked(board, 3, 'w') &&
          !isSquareAttacked(board, 2, 'w')
        ) {
          moves.push({ from: 4, to: 2 });
        }
      }
    }
  }

  return moves;
}

export function executeBoardMove(
  board: ReadonlyArray<ChessPiece | null>,
  castling: CastlingRights,
  enPassantTarget: number | null,
  move: ChessMove
) {
  const nextBoard = [...board];
  const piece = nextBoard[move.from]!;
  const capturedPiece = nextBoard[move.to];
  let isEnPassant = false;
  let isCastle = false;

  nextBoard[move.from] = null;

  // En passant capture removes the opponent pawn beside `from`
  if (piece.type === 'p' && move.to === enPassantTarget && !capturedPiece) {
    isEnPassant = true;
    const capRow = Math.floor(move.from / 8);
    const capCol = move.to % 8;
    nextBoard[capRow * 8 + capCol] = null;
  }

  // Castling moves the rook as well
  if (piece.type === 'k' && Math.abs((move.to % 8) - (move.from % 8)) === 2) {
    isCastle = true;
    if (move.to === 62) { nextBoard[61] = nextBoard[63]; nextBoard[63] = null; }
    else if (move.to === 58) { nextBoard[59] = nextBoard[56]; nextBoard[56] = null; }
    else if (move.to === 6) { nextBoard[5] = nextBoard[7]; nextBoard[7] = null; }
    else if (move.to === 2) { nextBoard[3] = nextBoard[0]; nextBoard[0] = null; }
  }

  const finalType: PieceType =
    piece.type === 'p' && (Math.floor(move.to / 8) === 0 || Math.floor(move.to / 8) === 7)
      ? move.promotion ?? 'q'
      : piece.type;
  nextBoard[move.to] = { color: piece.color, type: finalType };

  const nextCastling: CastlingRights = { ...castling };
  if (piece.type === 'k') {
    if (piece.color === 'w') { nextCastling.wK = false; nextCastling.wQ = false; }
    else { nextCastling.bK = false; nextCastling.bQ = false; }
  }
  if (move.from === 63 || move.to === 63) nextCastling.wK = false;
  if (move.from === 56 || move.to === 56) nextCastling.wQ = false;
  if (move.from === 7 || move.to === 7) nextCastling.bK = false;
  if (move.from === 0 || move.to === 0) nextCastling.bQ = false;

  let nextEnPassant: number | null = null;
  if (piece.type === 'p' && Math.abs(Math.floor(move.to / 8) - Math.floor(move.from / 8)) === 2) {
    nextEnPassant = ((Math.floor(move.from / 8) + Math.floor(move.to / 8)) / 2) * 8 + (move.from % 8);
  }

  return {
    board: nextBoard,
    castling: nextCastling,
    enPassantTarget: nextEnPassant,
    captured: Boolean(capturedPiece) || isEnPassant,
    isPawnMove: piece.type === 'p',
    isCastle,
    isEnPassant,
  };
}

export function getLegalMoves(
  board: ReadonlyArray<ChessPiece | null>,
  turn: PieceColor,
  castling: CastlingRights,
  enPassantTarget: number | null
): ChessMove[] {
  const pseudo = generatePseudoMoves(board, turn, castling, enPassantTarget);
  return pseudo.filter((m) => {
    const res = executeBoardMove(board, castling, enPassantTarget, m);
    return !isKingInCheck(res.board, turn);
  });
}

export function isInsufficientMaterial(board: ReadonlyArray<ChessPiece | null>): boolean {
  const whiteMinor: Array<{ type: PieceType; sq: number }> = [];
  const blackMinor: Array<{ type: PieceType; sq: number }> = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (!p || p.type === 'k') continue;
    if (p.type === 'p' || p.type === 'r' || p.type === 'q') return false;
    if (p.color === 'w') whiteMinor.push({ type: p.type, sq });
    else blackMinor.push({ type: p.type, sq });
  }
  if (whiteMinor.length === 0 && blackMinor.length === 0) return true;
  if (whiteMinor.length + blackMinor.length === 1) return true;
  if (
    whiteMinor.length === 1 &&
    blackMinor.length === 1 &&
    whiteMinor[0].type === 'b' &&
    blackMinor[0].type === 'b'
  ) {
    const c1 = (Math.floor(whiteMinor[0].sq / 8) + (whiteMinor[0].sq % 8)) % 2;
    const c2 = (Math.floor(blackMinor[0].sq / 8) + (blackMinor[0].sq % 8)) % 2;
    return c1 === c2;
  }
  return false;
}

export function applyMove(state: ChessState, playerId: string, move: ChessMove): MoveResult<ChessState> {
  if (state.winnerId || state.isDraw) return { ok: false, error: 'Game has already ended.' };
  if (playerId !== state.currentPlayerId) return { ok: false, error: 'Not your turn.' };
  if (!move || typeof move.from !== 'number' || typeof move.to !== 'number') {
    return { ok: false, error: 'Invalid chess move.' };
  }

  const legal = getLegalMoves(state.board, state.turn, state.castling, state.enPassantTarget);
  const matching = legal.find(
    (m) =>
      m.from === move.from &&
      m.to === move.to &&
      (m.promotion === undefined || m.promotion === (move.promotion ?? 'q'))
  );
  if (!matching) {
    return { ok: false, error: 'Illegal move.' };
  }

  const movingPiece = state.board[matching.from]!;
  const exec = executeBoardMove(state.board, state.castling, state.enPassantTarget, matching);
  const nextTurn: PieceColor = state.turn === 'w' ? 'b' : 'w';
  const nextPlayerId = nextTurn === 'w' ? state.playerIds[0] : state.playerIds[1];
  const nextInCheck = isKingInCheck(exec.board, nextTurn);
  const nextLegal = getLegalMoves(exec.board, nextTurn, exec.castling, exec.enPassantTarget);

  const nextHalfmove = exec.isPawnMove || exec.captured ? 0 : state.halfmoveClock + 1;
  const key = positionKey(exec.board, nextTurn, exec.castling, exec.enPassantTarget);
  const nextCount = (state.positionCounts[key] ?? 0) + 1;
  const nextCounts = { ...state.positionCounts, [key]: nextCount };

  let winnerId: string | null = null;
  let isDraw = false;
  let drawReason: string | null = null;
  let statusNote = `${nextTurn === 'w' ? 'White' : 'Black'} to move${nextInCheck ? ' — Check!' : '.'}`;

  if (nextLegal.length === 0) {
    if (nextInCheck) {
      winnerId = playerId;
      statusNote = `Checkmate! ${state.turn === 'w' ? 'White' : 'Black'} wins.`;
    } else {
      isDraw = true;
      drawReason = 'Stalemate';
      statusNote = 'Draw by Stalemate.';
    }
  } else if (nextHalfmove >= 100) {
    isDraw = true;
    drawReason = '50-move rule';
    statusNote = 'Draw by 50-move rule.';
  } else if (nextCount >= 3) {
    isDraw = true;
    drawReason = 'Threefold repetition';
    statusNote = 'Draw by Threefold repetition.';
  } else if (isInsufficientMaterial(exec.board)) {
    isDraw = true;
    drawReason = 'Insufficient material';
    statusNote = 'Draw by Insufficient material.';
  }

  return {
    ok: true,
    state: {
      ...state,
      currentPlayerId: winnerId || isDraw ? playerId : nextPlayerId,
      board: exec.board,
      turn: winnerId || isDraw ? state.turn : nextTurn,
      castling: exec.castling,
      enPassantTarget: exec.enPassantTarget,
      halfmoveClock: nextHalfmove,
      positionCounts: nextCounts,
      lastMove: {
        ...matching,
        piece: movingPiece.type,
        color: movingPiece.color,
        captured: exec.captured,
        isCastle: exec.isCastle,
        isEnPassant: exec.isEnPassant,
      },
      inCheck: nextInCheck,
      winnerId,
      isDraw,
      drawReason,
      statusNote,
    },
  };
}

export function evaluateOutcome(state: ChessState): GameOutcome {
  if (state.winnerId) return { status: 'won', winnerId: state.winnerId };
  if (state.isDraw) return { status: 'draw' };
  return { status: 'ongoing' };
}
