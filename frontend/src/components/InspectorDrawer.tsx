import { useState } from 'react';
import { Flame, Gauge, Plus, Trash2, X } from 'lucide-react';
import { HotItem, SandboxLog, ServiceNodeConfig } from '../types/sandbox';

interface InspectorDrawerProps {
  service: ServiceNodeConfig;
  logs?: SandboxLog[];
  upstreamServices?: string[];
  downstreamServices?: string[];
  hotItems?: HotItem[];
  targetRps?: number;
  onSetTargetRps?: (rps: number) => void;
  onToggleHotItem?: (id: string) => void;
  onUpdateItemQty?: (id: string, totalQty: number) => void;
  onAddItem?: (name: string, totalQty: number) => void;
  onRemoveItem?: (id: string) => void;
  onUpdate: (id: string, patch: Partial<ServiceNodeConfig>) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function InspectorDrawer({
  service,
  logs = [],
  upstreamServices = [],
  downstreamServices = [],
  hotItems = [],
  targetRps = 250,
  onSetTargetRps,
  onToggleHotItem,
  onUpdateItemQty,
  onAddItem,
  onRemoveItem,
  onUpdate,
  onDelete,
  onClose,
}: InspectorDrawerProps) {
  const isCore = service.mode === 'CORE';
  const isSimulator = service.id === 'traffic-sim';
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState(200);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim() || !onAddItem) return;
    onAddItem(newItemName.trim(), newItemQty);
    setNewItemName('');
    setNewItemQty(200);
  };

  return (
    <aside
      aria-label="Service Inspector"
      className="nodrag absolute top-0 right-0 h-full w-80 z-30 bg-[#0b1120]/95 backdrop-blur-md border-l border-slate-800 shadow-2xl flex flex-col text-xs text-slate-200"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-semibold">
            Inspector
          </span>
          <span className="text-slate-600">/</span>
          <span className="font-semibold text-slate-100 truncate">{service.name}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="nodrag cursor-pointer p-1 rounded-sm text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Detailed Telemetry & Dependencies */}
        <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
          <div className="p-2 rounded bg-zinc-950 border border-zinc-800">
            <div className="text-[10px] text-zinc-500">THROUGHPUT</div>
            <div className="text-zinc-100 font-semibold tabular-nums">{service.rps} req/s</div>
          </div>
          <div className="p-2 rounded bg-zinc-950 border border-zinc-800">
            <div className="text-[10px] text-zinc-500">P95 LATENCY</div>
            <div className="text-zinc-100 font-semibold tabular-nums">{service.p95LatencyMs} ms</div>
          </div>
          <div className="p-2 rounded bg-zinc-950 border border-zinc-800">
            <div className="text-[10px] text-zinc-500">CIRCUIT</div>
            <div className="text-cyan-300 font-semibold">{service.circuitState}</div>
          </div>
          <div className="p-2 rounded bg-zinc-950 border border-zinc-800">
            <div className="text-[10px] text-zinc-500">BACKLOG / DLQ</div>
            <div className="text-zinc-100 font-semibold tabular-nums">
              {service.queueBacklog} / {service.dlqCount}
            </div>
          </div>
        </div>

        <div className="space-y-1.5 text-[11px]">
          <div className="text-zinc-400 font-mono uppercase tracking-wider text-[10px]">
            Dependencies
          </div>
          <div className="flex flex-wrap gap-1">
            <span className="text-zinc-500 mr-1">In:</span>
            {upstreamServices.length === 0 ? (
              <span className="text-zinc-600">None</span>
            ) : (
              upstreamServices.map((name) => (
                <span key={name} className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                  {name}
                </span>
              ))
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            <span className="text-zinc-500 mr-1">Out:</span>
            {downstreamServices.length === 0 ? (
              <span className="text-zinc-600">None</span>
            ) : (
              downstreamServices.map((name) => (
                <span key={name} className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-cyan-300">
                  {name}
                </span>
              ))
            )}
          </div>
        </div>

        {isSimulator && (
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-[11px] mb-1.5">
                <span className="text-zinc-400">Target Traffic (RPS)</span>
                <span className="font-mono tabular-nums text-cyan-300 font-semibold">
                  {targetRps} req/s
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={2500}
                step={50}
                value={targetRps}
                onChange={(e) => onSetTargetRps?.(Number(e.target.value))}
                className="nodrag terminal-slider w-full cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="pt-3 border-t border-zinc-800 space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                Inventory Items
              </div>
              {hotItems.map((item) => (
                <div
                  key={item.id}
                  className="p-2 rounded bg-zinc-900 border border-zinc-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-200 font-medium truncate">{item.name}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleHotItem?.(item.id)}
                        className={`nodrag cursor-pointer px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                          item.isHot
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                            : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                        }`}
                      >
                        {item.isHot ? 'HOT' : 'STD'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem?.(item.id)}
                        className="nodrag cursor-pointer text-zinc-500 hover:text-rose-400"
                        title="Remove item"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                    <span className="text-emerald-400">{item.ordersPlaced} sold</span>
                    <span>
                      Qty:
                      <input
                        type="number"
                        min={10}
                        max={5000}
                        value={item.totalQty}
                        onChange={(e) => onUpdateItemQty?.(item.id, Number(e.target.value))}
                        className="nodrag w-14 ml-1 bg-zinc-950 border border-zinc-700 rounded px-1 text-zinc-200 text-right"
                      />
                    </span>
                  </div>
                </div>
              ))}

              <form onSubmit={handleAddItem} className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  placeholder="New item..."
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="nodrag flex-1 min-w-0 px-2 py-1 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-cyan-400"
                />
                <input
                  type="number"
                  min={10}
                  max={5000}
                  value={newItemQty}
                  onChange={(e) => setNewItemQty(Number(e.target.value))}
                  className="nodrag w-14 px-1.5 py-1 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 text-right"
                />
                <button
                  type="submit"
                  className="nodrag cursor-pointer p-1.5 rounded bg-cyan-400 text-zinc-950 hover:bg-cyan-300"
                  title="Add item"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Service Name */}
        <div className="space-y-1.5">
          <label htmlFor="inspector-service-name" className="block text-[11px] font-medium text-slate-400">
            Service Name
          </label>
          <input
            id="inspector-service-name"
            type="text"
            value={service.name}
            onChange={(e) => onUpdate(service.id, { name: e.target.value })}
            className="nodrag w-full px-2.5 py-1.5 rounded-sm bg-[#020617] border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-400 transition-colors"
            placeholder="Service name"
          />
        </div>

        {/* Mode Toggle */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-medium text-slate-400">Execution Mode</span>
          {isCore ? (
            <div className="px-2.5 py-1.5 rounded-sm bg-[#020617] border border-slate-800 text-cyan-300 font-mono text-[11px] flex items-center justify-between">
              <span>CORE</span>
              <span className="text-[10px] text-slate-500">System Invariant</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-sm bg-[#020617] border border-slate-800">
              <button
                type="button"
                onClick={() => onUpdate(service.id, { mode: 'SYNC' })}
                className={`nodrag cursor-pointer py-1.5 rounded-sm font-mono text-[11px] font-semibold transition-colors ${
                  service.mode === 'SYNC'
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                SYNC
              </button>
              <button
                type="button"
                onClick={() => onUpdate(service.id, { mode: 'ASYNC' })}
                className={`nodrag cursor-pointer py-1.5 rounded-sm font-mono text-[11px] font-semibold transition-colors ${
                  service.mode === 'ASYNC'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                ASYNC
              </button>
            </div>
          )}
        </div>

        {/* Failure Rate */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="inspector-failure-rate" className="text-slate-400 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
              Failure Rate
            </label>
            <span className="font-mono tabular-nums text-rose-300 font-semibold">{service.failureRate}%</span>
          </div>
          <input
            id="inspector-failure-rate"
            type="range"
            min={0}
            max={100}
            value={service.failureRate}
            onChange={(e) => onUpdate(service.id, { failureRate: Number(e.target.value) })}
            className="nodrag w-full terminal-slider slider-rose cursor-pointer"
          />
        </div>

        {/* Latency */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="inspector-latency" className="text-slate-400 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              Injected Latency
            </label>
            <span className="font-mono tabular-nums text-amber-300 font-semibold">{service.latencyMs}ms</span>
          </div>
          <input
            id="inspector-latency"
            type="range"
            min={0}
            max={5000}
            step={50}
            value={service.latencyMs}
            onChange={(e) => onUpdate(service.id, { latencyMs: Number(e.target.value) })}
            className="nodrag w-full terminal-slider slider-amber cursor-pointer"
          />
        </div>

        {/* Per-Service Request Logs */}
        <div className="pt-3 border-t border-zinc-800 space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
            Request Logs
          </div>
          <div className="max-h-44 overflow-y-auto space-y-1 font-mono text-[11px] bg-zinc-950 border border-zinc-800 rounded p-2">
            {logs.filter((l) => l.source === service.id).length === 0 ? (
              <div className="text-zinc-600 text-center py-3">No requests yet...</div>
            ) : (
              logs
                .filter((l) => l.source === service.id)
                .slice(0, 15)
                .map((log) => (
                  <div key={log.id} className="flex items-start gap-1.5 leading-snug">
                    <span className="text-zinc-600 shrink-0">{log.timestamp}</span>
                    <span
                      className={
                        log.level === 'ERROR' ? 'text-rose-400' : 'text-emerald-400'
                      }
                    >
                      {log.message}
                    </span>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-zinc-800">
        <button
          type="button"
          onClick={() => onDelete(service.id)}
          className="nodrag cursor-pointer w-full py-2 px-3 rounded-sm bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          Delete Service
        </button>
      </div>
    </aside>
  );
}
