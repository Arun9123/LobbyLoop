import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Delete, Lightbulb, Shuffle } from 'lucide-react';
import type { GameBoardProps } from '../../types/game';
import {
  cellKey,
  getAllPuzzleCells,
  MAX_HINTS,
  type WordCrossMove,
  type WordCrossState,
} from './rules';

export function WordCrossBoard({
  state,
  currentPlayerId,
  outcome,
  onMove,
  disabled = false,
}: GameBoardProps<WordCrossState, WordCrossMove>) {
  const board = state.boards[currentPlayerId] ?? state.boards[state.playerIds[0]];
  const puzzle = state.puzzle;

  const [wheelOrder, setWheelOrder] = useState<number[]>(() =>
    puzzle.letters.map((_, i) => i)
  );
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const isDraggingRef = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    setWheelOrder(puzzle.letters.map((_, i) => i));
    setSelectedIndices([]);
    setFeedback(null);
  }, [puzzle.id, puzzle.letters]);

  const allCells = useMemo(() => getAllPuzzleCells(puzzle), [puzzle]);
  const revealedSet = useMemo(
    () => new Set(board?.revealedCells ?? []),
    [board?.revealedCells]
  );

  const currentWord = selectedIndices.map((idx) => puzzle.letters[idx]).join('');

  const submitWord = (word: string) => {
    if (disabled || outcome.status !== 'ongoing' || !board) return;
    const upper = word.trim().toUpperCase();
    if (upper.length < 3) {
      setFeedback('Connect at least 3 letters');
      return;
    }
    if (board.foundWords.includes(upper)) {
      setFeedback(`${upper} already found`);
      return;
    }
    const exists = puzzle.words.some((w) => w.word === upper);
    if (!exists) {
      setFeedback(`${upper} is not in this puzzle`);
      return;
    }
    setFeedback(null);
    onMove({ type: 'submit_word', word: upper });
  };

  // Keyboard support for desktop
  useEffect(() => {
    if (disabled || outcome.status !== 'ongoing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        setSelectedIndices((prev) => prev.slice(0, -1));
        setFeedback(null);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (currentWord.length > 0) {
          submitWord(currentWord);
          setSelectedIndices([]);
        }
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        const upper = e.key.toUpperCase();
        const availableIdx = wheelOrder.find(
          (idx) => puzzle.letters[idx] === upper && !selectedIndices.includes(idx)
        );
        if (availableIdx !== undefined) {
          setSelectedIndices((prev) => [...prev, availableIdx]);
          setFeedback(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled, outcome.status, currentWord, wheelOrder, selectedIndices, puzzle]);

  if (!board) return null;

  const wheelSize = 216;
  const center = wheelSize / 2;
  const radius = 72;

  const wheelNodes = wheelOrder.map((letterIdx, posIdx) => {
    const angle = (posIdx / wheelOrder.length) * Math.PI * 2 - Math.PI / 2;
    return {
      letterIdx,
      letter: puzzle.letters[letterIdx],
      x: center + Math.cos(angle) * radius,
      y: center + Math.sin(angle) * radius,
    };
  });

  const getHitNode = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const sx = ((clientX - rect.left) / rect.width) * wheelSize;
    const sy = ((clientY - rect.top) / rect.height) * wheelSize;
    for (const node of wheelNodes) {
      const dist = Math.hypot(sx - node.x, sy - node.y);
      if (dist <= 24) return node;
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled || outcome.status !== 'ongoing') return;
    const hit = getHitNode(e.clientX, e.clientY);
    if (!hit) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;
    setFeedback(null);
    setSelectedIndices((prev) =>
      prev.includes(hit.letterIdx) ? prev : [...prev, hit.letterIdx]
    );
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingRef.current) return;
    const hit = getHitNode(e.clientX, e.clientY);
    if (!hit) return;
    setSelectedIndices((prev) => {
      // Allow backtracking to second-to-last node
      if (prev.length >= 2 && prev[prev.length - 2] === hit.letterIdx) {
        return prev.slice(0, -1);
      }
      if (prev.includes(hit.letterIdx)) return prev;
      return [...prev, hit.letterIdx];
    });
  };

  const handlePointerUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (selectedIndices.length >= 2) {
      submitWord(currentWord);
      setSelectedIndices([]);
    }
  };

  const shuffleWheel = () => {
    setWheelOrder((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
    setSelectedIndices([]);
  };

  const cellSizeClass =
    puzzle.cols >= 12
      ? 'w-6 h-6 text-[11px]'
      : puzzle.cols >= 9
      ? 'w-7 h-7 text-xs sm:w-8 sm:h-8 sm:text-sm'
      : 'w-8 h-8 text-sm sm:w-9 sm:h-9 sm:text-base';

  return (
    <div className="w-full max-w-md mx-auto space-y-3">
      <div className="flex items-center justify-between gap-2 px-1 text-xs font-semibold">
        <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800">
          Words: {board.foundWords.length}/{puzzle.words.length}
        </span>

        <button
          type="button"
          disabled={
            disabled || board.hintsUsed >= MAX_HINTS || outcome.status !== 'ongoing'
          }
          onClick={() => onMove({ type: 'hint' })}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 disabled:opacity-40 transition-colors"
        >
          <Lightbulb className="w-3.5 h-3.5" />
          Hint ({MAX_HINTS - board.hintsUsed} left)
        </button>
      </div>

      {/* Crossword Grid */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-3 sm:p-4 flex justify-center overflow-x-auto">
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${puzzle.cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: puzzle.rows * puzzle.cols }, (_, idx) => {
            const r = Math.floor(idx / puzzle.cols);
            const c = idx % puzzle.cols;
            const k = cellKey(r, c);
            const letter = allCells.get(k);
            if (!letter) {
              return <div key={k} className={cellSizeClass} />;
            }
            const isRevealed = revealedSet.has(k);
            return (
              <div
                key={k}
                className={[
                  cellSizeClass,
                  'rounded-lg font-extrabold flex items-center justify-center transition-all duration-150 select-none',
                  isRevealed
                    ? 'bg-indigo-600 text-white shadow-xs animate-pop-in'
                    : 'bg-slate-100 border border-slate-200 text-transparent',
                ].join(' ')}
              >
                {isRevealed ? letter : ''}
              </div>
            );
          })}
        </div>
      </div>

      {/* Current Word Preview + Letter Wheel */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 space-y-3">
        <div className="flex items-center justify-center min-h-[36px]">
          {currentWord ? (
            <div className="px-4 py-1 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-black tracking-[0.2em] text-base">
              {currentWord}
            </div>
          ) : feedback ? (
            <div className="px-3 py-1 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">
              {feedback}
            </div>
          ) : (
            <span className="text-xs text-slate-400 font-medium">
              Drag across the wheel or type letters
            </span>
          )}
        </div>

        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={shuffleWheel}
            aria-label="Shuffle letters"
            className="w-10 h-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors"
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <svg
            ref={svgRef}
            viewBox={`0 0 ${wheelSize} ${wheelSize}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              isDraggingRef.current = false;
            }}
            className="w-48 h-48 sm:w-52 sm:h-52 touch-none select-none cursor-pointer"
          >
            <circle
              cx={center}
              cy={center}
              r={radius + 22}
              fill="#F8FAFC"
              stroke="#E2E8F0"
              strokeWidth={2}
            />
            {selectedIndices.length >= 2 && (
              <polyline
                points={selectedIndices
                  .map((idx) => {
                    const n = wheelNodes.find((w) => w.letterIdx === idx)!;
                    return `${n.x},${n.y}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="#6366F1"
                strokeWidth={8}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.45}
              />
            )}
            {wheelNodes.map((n) => {
              const active = selectedIndices.includes(n.letterIdx);
              return (
                <g key={n.letterIdx}>
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={22}
                    fill={active ? '#4F46E5' : '#FFFFFF'}
                    stroke={active ? '#4338CA' : '#CBD5E1'}
                    strokeWidth={2}
                  />
                  <text
                    x={n.x}
                    y={n.y + 6}
                    textAnchor="middle"
                    fill={active ? '#FFFFFF' : '#0F172A'}
                    fontSize="18"
                    fontWeight="800"
                  >
                    {n.letter}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={selectedIndices.length === 0}
              onClick={() => setSelectedIndices((p) => p.slice(0, -1))}
              aria-label="Backspace"
              className="w-10 h-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center disabled:opacity-40 transition-colors"
            >
              <Delete className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={selectedIndices.length < 3}
              onClick={() => {
                submitWord(currentWord);
                setSelectedIndices([]);
              }}
              aria-label="Submit word"
              className="w-10 h-10 rounded-2xl bg-accent-600 hover:bg-accent-700 text-white flex items-center justify-center disabled:opacity-40 transition-colors"
            >
              <Check className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
