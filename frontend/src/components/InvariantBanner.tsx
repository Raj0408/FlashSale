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
    <header className="h-14 px-4 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
          <span className="font-bold tracking-tight text-sm text-slate-100">
            FLASHSALE <span className="text-cyan-400 font-mono">// CHAOS SANDBOX</span>
          </span>
        </div>

        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${
            invariants.driftDetected
              ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
          }`}
        >
          {invariants.driftDetected ? (
            <>
              <AlertOctagon className="w-3.5 h-3.5" /> DRIFT DETECTED
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" /> VERIFIED: 0 DRIFT
            </>
          )}
        </div>
      </div>

      {/* Mathematical Invariants */}
      <div className="hidden lg:flex items-center gap-6 text-xs font-mono">
        <div className="flex items-center gap-2 bg-slate-950/80 px-3 py-1.5 rounded-lg border border-slate-800">
          <span className="text-slate-400">Stock:</span>
          <span className="text-slate-100 font-semibold">{invariants.initialStock}</span>
          <span className="text-slate-500">==</span>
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

        <div className="flex items-center gap-2 bg-slate-950/80 px-3 py-1.5 rounded-lg border border-slate-800">
          <span className="text-slate-400">Ledger Cash:</span>
          <span className="text-emerald-300 font-semibold">
            ₹{invariants.totalWalletCash.toLocaleString('en-IN')}
          </span>
          <span className="text-slate-500">==</span>
          <span className="text-slate-300">
            ₹{invariants.initialCash.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      <button
        onClick={onReset}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
        title="Reset Inventory"
      >
        <RefreshCw className="w-3.5 h-3.5" /> Reset
      </button>
    </header>
  );
}
