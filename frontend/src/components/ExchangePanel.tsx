import { FormEvent, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, BadgeIndianRupee, Check, CircleDollarSign, LockKeyhole, RefreshCw, ShoppingCart } from 'lucide-react';
import { MarketOrder, TradeExecution } from '../types/sandbox';

interface ExchangePanelProps {
  bids: MarketOrder[];
  asks: MarketOrder[];
  trades: TradeExecution[];
  onPlaceOrder: (side: 'BID' | 'ASK', price: number, quantity: number, ownerId: string) => void;
  onMatch: () => void;
  onSettle: (id: string) => void;
}

const money = (value: number) => `₹${value.toLocaleString('en-IN')}`;

export function ExchangePanel({ bids, asks, trades, onPlaceOrder, onMatch, onSettle }: ExchangePanelProps) {
  const [side, setSide] = useState<'BID' | 'ASK'>('BID');
  const [price, setPrice] = useState(5000);
  const [quantity, setQuantity] = useState(1);
  const [owner, setOwner] = useState('demo-user');
  const submit = (event: FormEvent) => { event.preventDefault(); onPlaceOrder(side, price, quantity, owner); };
  return (
    <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-5">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow text-indigo-600">Bounded exchange</p><h2 className="mt-1 text-xl font-semibold text-slate-950">Secondary market handoff</h2><p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">Orders match with price-time priority. A match enters escrow first; settlement transfers ownership and keeps the ledger balanced.</p></div><button className="button-secondary" onClick={onMatch}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Match orders</button></div>
          <div className="mt-5 grid gap-4 md:grid-cols-2"><Book title="Bids / buy pressure" orders={bids} tone="emerald" /><Book title="Asks / sell supply" orders={asks} tone="rose" /></div>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><CircleDollarSign className="h-4 w-4 text-indigo-600" aria-hidden="true" /><h3 className="font-semibold text-slate-950">Trade lifecycle</h3></div><div className="mt-4 space-y-3">{trades.length === 0 ? <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">No matched trades yet. Use the seeded book or place a compatible order.</p> : trades.slice(0, 6).map((trade) => <div key={trade.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3"><div><div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><LockKeyhole className="h-4 w-4 text-amber-500" aria-hidden="true" />{trade.quantity} ticket(s) · {money(trade.price)}</div><p className="mt-1 text-xs text-slate-500">{trade.sellerId} → {trade.buyerId} · {trade.status.toLowerCase()}</p></div>{trade.status === 'ESCROW' && <button className="button-small" onClick={() => onSettle(trade.id)}><Check className="h-3.5 w-3.5" aria-hidden="true" /> Settle</button>}</div>)}</div></div>
      </div>
      <form onSubmit={submit} className="h-fit rounded-3xl border border-slate-800 bg-slate-950 p-5 text-white shadow-2xl"><p className="eyebrow text-indigo-300">Order entry</p><h2 className="mt-1 text-xl font-semibold">Add a controlled market event</h2><p className="mt-2 text-sm leading-6 text-slate-400">This is intentionally bounded: the exchange is evidence for ownership and settlement correctness, not a production trading venue.</p><div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-slate-900 p-1"><button type="button" className={side === 'BID' ? 'tab-active' : 'tab'} onClick={() => setSide('BID')}><ArrowDownToLine className="h-4 w-4" aria-hidden="true" /> Place bid</button><button type="button" className={side === 'ASK' ? 'tab-active' : 'tab'} onClick={() => setSide('ASK')}><ArrowUpFromLine className="h-4 w-4" aria-hidden="true" /> Place ask</button></div><label className="field-label">Owner<input className="field-dark" value={owner} onChange={(e) => setOwner(e.target.value)} /></label><div className="grid grid-cols-2 gap-3"><label className="field-label">Price (INR)<input className="field-dark" type="number" min="1" step="50" value={price} onChange={(e) => setPrice(Number(e.target.value))} /></label><label className="field-label">Quantity<input className="field-dark" type="number" min="1" max="20" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /></label></div><button className="button-primary mt-5 w-full" type="submit"><ShoppingCart className="h-4 w-4" aria-hidden="true" /> Add {side === 'BID' ? 'bid' : 'ask'}</button><div className="mt-6 space-y-3 border-t border-slate-800 pt-5 text-sm text-slate-400"><div className="flex items-center gap-2"><BadgeIndianRupee className="h-4 w-4 text-amber-300" aria-hidden="true" /> INR-denominated ledger</div><div className="flex items-center gap-2"><LockKeyhole className="h-4 w-4 text-emerald-300" aria-hidden="true" /> Match → escrow → settle</div></div></form>
    </section>
  );
}

function Book({ title, orders, tone }: { title: string; orders: MarketOrder[]; tone: 'emerald' | 'rose' }) {
  return <div className="rounded-2xl bg-slate-50 p-4"><div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-800">{title}</span><span className={`font-mono text-xs ${tone === 'emerald' ? 'text-emerald-600' : 'text-rose-600'}`}>{orders.length} live</span></div><div className="mt-3 space-y-2">{orders.slice(0, 5).map((order) => <div key={order.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"><span className="text-slate-500">{order.ownerId}</span><span className="font-semibold text-slate-900">{money(order.price)}</span><span className="text-slate-500">× {order.remaining}</span></div>)}</div></div>;
}
