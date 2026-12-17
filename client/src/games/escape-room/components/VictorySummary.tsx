interface VictorySummaryProps {
  roomTitle: string;
  elapsedSeconds: number;
  hintsUsed: number;
  onPlayAgain: () => void;
  onChooseAnother: () => void;
}

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function VictorySummary({
  roomTitle,
  elapsedSeconds,
  hintsUsed,
  onPlayAgain,
  onChooseAnother,
}: VictorySummaryProps) {
  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-lg">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl">
        🔓
      </div>
      <h2 className="mt-3 text-2xl font-extrabold text-slate-900">Room Escaped!</h2>
      <p className="mt-1 text-sm text-slate-600">{roomTitle}</p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Total Time</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-600">
            {formatTime(elapsedSeconds)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Hints Used</div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-600">{hintsUsed}</div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onPlayAgain}
          className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-500"
        >
          Play Again (New Seed)
        </button>
        <button
          type="button"
          onClick={onChooseAnother}
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100"
        >
          Choose Another Room
        </button>
      </div>
    </div>
  );
}
