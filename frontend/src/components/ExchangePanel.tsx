import { ArrowRightLeft, TrendingUp } from 'lucide-react';
import { InvariantState, OrderBookEntry, TradeExecution } from '../types/sandbox';

interface ExchangePanelProps {
  invariants: InvariantState;
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  trades: TradeExecution[];
}

export function ExchangePanel({ invariants, bids, asks, trades }: ExchangePanelProps) {
  return (
    <div className="w-full h-full bg-slate-950 p-6 overflow-y-auto space-y-6">
      {/* Inventory State Machine */}
      <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-5">
        <h3 className="text-sm font-semibold text-slate-100 mb-4 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cyan-400" /> Auditable Inventory State Machine
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
          <div className="p-3 rounded-lg bg-slate-950 border border-cyan-500/30">
            <div className="text-[10px] text-slate-400 uppercase">1. AVAILABLE</div>
            <div className="text-2xl font-bold text-cyan-300 mt-1">{invariants.available}</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-950 border border-amber-500/30">
            <div className="text-[10px] text-slate-400 uppercase">2. RESERVED (TTL)</div>
            <div className="text-2xl font-bold text-amber-300 mt-1">{invariants.reserved}</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-950 border border-emerald-500/30">
            <div className="text-[10px] text-slate-400 uppercase">3. SOLD</div>
            <div className="text-2xl font-bold text-emerald-300 mt-1">{invariants.sold}</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-950 border border-indigo-500/30">
            <div className="text-[10px] text-slate-400 uppercase">4. IN_ESCROW (EXCHANGE)</div>
            <div className="text-2xl font-bold text-indigo-300 mt-1">{invariants.inEscrow}</div>
          </div>
        </div>
      </div>

      {/* Order Book & Recent Trades */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bids */}
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3">
            Buy Orders (Bids)
          </h4>
          <div className="space-y-1.5 font-mono text-xs">
            <div className="grid grid-cols-3 text-slate-500 text-[10px] pb-1 border-b border-slate-800">
              <span>Price (₹)</span>
              <span className="text-right">Qty</span>
              <span className="text-right">Total</span>
            </div>
            {bids.map((b) => (
              <div key={b.id} className="grid grid-cols-3 text-emerald-300 py-1">
                <span>₹{b.price.toLocaleString('en-IN')}</span>
                <span className="text-right text-slate-200">{b.quantity}</span>
                <span className="text-right text-slate-400">₹{b.total.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Asks */}
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400 mb-3">
            Sell Orders (Asks)
          </h4>
          <div className="space-y-1.5 font-mono text-xs">
            <div className="grid grid-cols-3 text-slate-500 text-[10px] pb-1 border-b border-slate-800">
              <span>Price (₹)</span>
              <span className="text-right">Qty</span>
              <span className="text-right">Total</span>
            </div>
            {asks.map((a) => (
              <div key={a.id} className="grid grid-cols-3 text-rose-300 py-1">
                <span>₹{a.price.toLocaleString('en-IN')}</span>
                <span className="text-right text-slate-200">{a.quantity}</span>
                <span className="text-right text-slate-400">₹{a.total.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Executed Trades */}
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-3 flex items-center gap-1.5">
            <ArrowRightLeft className="w-3.5 h-3.5" /> Live Executed Trades
          </h4>
          <div className="space-y-2 font-mono text-xs max-h-64 overflow-y-auto">
            {trades.length === 0 ? (
              <div className="text-slate-500 text-center py-6">Waiting for matching engine...</div>
            ) : (
              trades.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800/80"
                >
                  <div>
                    <span className="text-cyan-300 font-semibold">
                      ₹{t.price.toLocaleString('en-IN')}
                    </span>{' '}
                    <span className="text-slate-400">× {t.quantity}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {t.buyer} ↔ {t.seller}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
