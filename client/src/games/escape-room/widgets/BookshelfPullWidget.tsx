import { useState } from 'react';
import type { EscapeRoomState } from '../types';

interface BookshelfPullWidgetProps {
  state: EscapeRoomState;
  onSubmit: (sequence: string[]) => void;
}

const TRIGGER_BOOKS = [
  { id: 'crimson', label: 'Crimson', roman: 'I', bg: 'from-rose-700 to-rose-900', accent: 'border-rose-300/60' },
  { id: 'emerald', label: 'Emerald', roman: 'II', bg: 'from-emerald-700 to-emerald-900', accent: 'border-emerald-300/60' },
  { id: 'gold', label: 'Gold', roman: 'III', bg: 'from-amber-600 to-amber-800', accent: 'border-amber-200/70' },
  { id: 'navy', label: 'Navy', roman: 'IV', bg: 'from-blue-700 to-blue-900', accent: 'border-blue-300/60' },
] as const;

export function BookshelfPullWidget({ state, onSubmit }: BookshelfPullWidgetProps) {
  const [pulled, setPulled] = useState<string[]>([]);
  const isSolved = state.solvedPuzzles.includes('bookshelf_secret');
  const uvSolved = state.solvedPuzzles.includes('uv_painting');

  const data = state.puzzleData;
  const crimsonSet = new Set<number>(
    Array.isArray(data.crimsonIndices)
      ? data.crimsonIndices
      : Array.from({ length: Number(data.crimsonBooks ?? 4) }, (_, i) => i)
  );

  const toggleBook = (id: string) => {
    if (isSolved) return;
    setPulled((prev) => {
      if (prev.includes(id)) return prev.filter((c) => c !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  return (
    <div className="space-y-4">
      {/* Upper Shelf Visual Inspection (for counting Crimson volumes) */}
      <div className="rounded-xl border border-amber-900/30 bg-amber-950 p-3 shadow-inner">
        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-amber-200/80">
          <span>Upper Shelves — Count the Crimson Volumes</span>
          <span className="font-mono">12 Volumes Total</span>
        </div>
        <div className="space-y-1.5">
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="grid grid-cols-4 gap-2 border-b-4 border-amber-900/80 pb-1.5"
            >
              {[0, 1, 2, 3].map((col) => {
                const idx = row * 4 + col;
                const isCrimson = crimsonSet.has(idx);
                return (
                  <div
                    key={idx}
                    className={`flex h-9 items-center justify-center rounded-sm border text-[10px] font-bold shadow-sm ${
                      isCrimson
                        ? 'border-rose-300/40 bg-gradient-to-r from-rose-800 via-rose-600 to-rose-800 text-rose-100'
                        : 'border-blue-300/30 bg-gradient-to-r from-blue-900 via-blue-700 to-blue-900 text-blue-100'
                    }`}
                  >
                    <span className="h-0.5 w-6 bg-amber-300/60" />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Lower Secret Latch — 4 Interactive Trigger Volumes */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            Secret Hinge Volumes (Pull 3 in Order)
          </span>
          {!isSolved && pulled.length > 0 && (
            <button
              type="button"
              onClick={() => setPulled([])}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Push Back
            </button>
          )}
        </div>

        {isSolved ? (
          <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-semibold text-emerald-800">
            Bookcase latch disengaged! You claimed the Ornate Brass Key from the hidden alcove.
          </div>
        ) : (
          <>
            <p className="mt-1 text-xs text-slate-500">
              {uvSolved
                ? 'Pull the three gilded volumes matching the sequence revealed on the UV painting.'
                : 'Four gilded spines sit on spring hinges—something in this study must show their pull order.'}
            </p>

            <div className="mt-3 grid grid-cols-4 gap-2.5 pt-2">
              {TRIGGER_BOOKS.map((book) => {
                const orderIdx = pulled.indexOf(book.id);
                const isPulled = orderIdx !== -1;
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => toggleBook(book.id)}
                    className={`relative flex h-24 flex-col items-center justify-between rounded-lg border-2 bg-gradient-to-b p-2 text-white shadow-md transition-transform duration-200 ${
                      book.bg
                    } ${book.accent} ${
                      isPulled
                        ? '-translate-y-2.5 ring-2 ring-amber-400 ring-offset-2'
                        : 'hover:-translate-y-1'
                    }`}
                  >
                    <span className="h-1 w-8 rounded-full bg-amber-300/75" />
                    <span className="font-serif text-sm font-extrabold text-amber-200">
                      {book.roman}
                    </span>
                    <span className="text-[10px] font-bold tracking-wide uppercase">
                      {book.label}
                    </span>
                    {isPulled && (
                      <span className="absolute -top-2.5 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[10px] font-black text-slate-950 shadow">
                        {orderIdx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={pulled.length !== 3}
              onClick={() => onSubmit(pulled)}
              className="mt-4 w-full rounded-xl bg-amber-600 py-2.5 text-sm font-bold text-white transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {pulled.length === 3
                ? `Engage Mechanism (${pulled.map((c) => c.toUpperCase()).join(' → ')})`
                : `Select ${3 - pulled.length} More Volume${3 - pulled.length === 1 ? '' : 's'}`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
