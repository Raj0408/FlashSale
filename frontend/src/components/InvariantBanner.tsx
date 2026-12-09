import { CheckCircle2, AlertOctagon, RefreshCw } from 'lucide-react';
import { InvariantState } from '../types/sandbox';

interface InvariantBannerProps {
  invariants: InvariantState;
  onReset: () => void;
}

export function InvariantBanner({ invariants, onReset }: InvariantBannerProps) {
  const stockSum =
    invariants.available + invariants.reserved + invariants.sold + invariants.inEscrow;

  return (
    <header className="h-11 px-3 bg-[#0b0f19] border-b border-slate-800/90 flex items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" aria-hidden="true" />
          <span className="font-semibold tracking-tight text-xs text-slate-100 uppercase">
            FLASHSALE <span className="text-cyan-400 font-mono font-medium">// TERMINAL</span>
          </span>
        </div>

        <span className="h-4 w-px bg-slate-800" aria-hidden="true" />

        <div
          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-mono font-semibold border ${
            invariants.driftDetected
              ? 'bg-rose-500/10 text-rose-300 border-rose-500/40'
              : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/35'
          }`}
        >
          {invariants.driftDetected ? (
            <>
              <AlertOctagon className="w-3 h-3" aria-hidden="true" /> DRIFT DETECTED
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> VERIFIED: 0 DRIFT
            </>
          )}
        </div>
      </div>

      {/* Mathematical Invariants */}
      <div className="hidden lg:flex items-center gap-2 text-[11px] font-mono tabular-nums">
        <div className="flex items-center gap-1.5 bg-[#020617] px-2.5 py-1 rounded-sm border border-slate-800/90">
          <span className="text-slate-500 uppercase text-[10px]">Stock</span>
          <span className="text-slate-100 font-semibold">{invariants.initialStock}</span>
          <span className="text-slate-600">=</span>
          <span className="text-cyan-300" title="Available">
            {invariants.available}
          </span>
          <span className="text-slate-600">+</span>
          <span className="text-amber-300" title="Reserved">
            {invariants.reserved}
          </span>
          <span className="text-slate-600">+</span>
          <span className="text-emerald-300" title="Sold">
            {invariants.sold}
          </span>
          <span className="text-slate-600">+</span>
          <span className="text-indigo-300" title="In Escrow">
            {invariants.inEscrow}
          </span>
          <span className="text-slate-500">({stockSum})</span>
        </div>

        <div className="flex items-center gap-1.5 bg-[#020617] px-2.5 py-1 rounded-sm border border-slate-800/90">
          <span className="text-slate-500 uppercase text-[10px]">Ledger</span>
          <span className="text-emerald-300 font-semibold">
            ₹{invariants.totalWalletCash.toLocaleString('en-IN')}
          </span>
          <span className="text-slate-600">=</span>
          <span className="text-slate-300">
            ₹{invariants.initialCash.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onReset}
        className="cursor-pointer flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 text-slate-200 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
        title="Reset Inventory"
      >
        <RefreshCw className="w-3 h-3" aria-hidden="true" /> Reset
      </button>
    </header>
  );
}
