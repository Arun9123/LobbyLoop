import type { EscapeRoomState } from '../types';

interface CCTVMonitorWidgetProps {
  state: EscapeRoomState;
}

export function CCTVMonitorWidget({ state }: CCTVMonitorWidgetProps) {
  const data = state.puzzleData;
  const camSector = Number(data.camSector ?? 4);
  const boxDigit = Number(data.boxDigit ?? 3);
  const lasersDisarmed = state.solvedPuzzles.includes('laser_grid');

  return (
    <div className="space-y-3.5">
      <div className="overflow-hidden rounded-xl border-2 border-slate-700 bg-slate-950 p-4 text-emerald-300 shadow-inner">
        {/* Top Camera Telemetry Bar */}
        <div className="flex items-center justify-between border-b border-emerald-900/60 pb-2 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
            CAM-04 · LIVE FEED
          </span>
          <span className="text-emerald-500/80">VAULT 404</span>
        </div>

        {/* Split Camera View */}
        <div className="mt-3 grid grid-cols-2 gap-3">
          {/* Sector Lock */}
          <div className="rounded-lg border border-emerald-800/60 bg-emerald-950/40 p-3 text-center">
            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400/70">
              Vault Sector
            </div>
            <div className="mt-1 font-mono text-3xl font-black text-emerald-300">
              0{camSector}
            </div>
            <div className="mt-1 text-[10px] text-emerald-400/70">
              Code Digit I = {camSector}
            </div>
          </div>

          {/* Anomaly Alert: Ajar Deposit Box */}
          <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-center">
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
              Box Anomaly
            </div>
            <div className="mt-1 font-mono text-3xl font-black text-amber-300">
              #{boxDigit}
            </div>
            <div className="mt-1 text-[10px] text-amber-200/80">
              Drawer slightly ajar
            </div>
          </div>
        </div>

        {/* Status Footer */}
        <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-900/90 px-3 py-2 font-mono text-[11px]">
          <span className="text-slate-400">EAST LASER CURTAIN:</span>
          <span className={lasersDisarmed ? 'font-bold text-emerald-400' : 'font-bold text-rose-400'}>
            {lasersDisarmed ? 'DISARMED' : 'ACTIVE'}
          </span>
        </div>
      </div>

      <p className="text-center text-xs text-slate-500">
        Security cameras confirm Deposit Box <strong>#{boxDigit}</strong> on the East wall
        was left ajar—something metallic is glinting inside.
      </p>
    </div>
  );
}
