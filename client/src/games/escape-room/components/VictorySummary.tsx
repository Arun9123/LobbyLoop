import { Trophy, Unlock } from 'lucide-react';

interface RaceStanding {
  id: string;
  name: string;
  solvedCount: number;
  totalPuzzles: number;
  elapsedSeconds: number | null;
  isWinner: boolean;
}

interface VictorySummaryProps {
  roomTitle: string;
  mode?: 'coop' | 'race';
  elapsedSeconds: number;
  hintsUsed: number;
  winnerName?: string;
  raceStandings?: RaceStanding[];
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
  mode = 'coop',
  elapsedSeconds,
  hintsUsed,
  winnerName,
  raceStandings,
  onPlayAgain,
  onChooseAnother,
}: VictorySummaryProps) {
  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-lg">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        {mode === 'race' ? <Trophy className="h-7 w-7 text-amber-500" /> : <Unlock className="h-7 w-7" />}
      </div>
      <h2 className="mt-3 text-2xl font-extrabold text-slate-900">
        {mode === 'race' && winnerName ? `${winnerName} Escaped First!` : 'Room Escaped!'}
      </h2>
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

      {mode === 'race' && raceStandings && raceStandings.length > 0 && (
        <div className="mt-4 space-y-1.5 text-left">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Race Standings
          </div>
          {raceStandings.map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                p.isWinner
                  ? 'border-emerald-300 bg-emerald-50 font-bold text-emerald-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {p.isWinner && <Trophy className="h-3.5 w-3.5 text-amber-500" />}
                {p.name}
              </span>
              <span className="font-mono">
                {p.solvedCount}/{p.totalPuzzles}
                {p.elapsedSeconds !== null ? ` · ${formatTime(p.elapsedSeconds)}` : ''}
              </span>
            </div>
          ))}
        </div>
      )}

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
