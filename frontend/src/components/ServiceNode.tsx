import { Handle, Position } from '@xyflow/react';
import { Activity, AlertTriangle, Cpu, Database, Flame, RotateCcw, ShieldAlert, Zap } from 'lucide-react';
import { ServiceNodeConfig } from '../types/sandbox';

interface ServiceNodeProps {
  data: {
    config: ServiceNodeConfig;
    onUpdate: (id: string, patch: Partial<ServiceNodeConfig>) => void;
    onReplayDlq: (id: string) => void;
  };
}

export function ServiceNode({ data }: ServiceNodeProps) {
  const { config, onUpdate, onReplayDlq } = data;
  const isDynamic = config.mode !== 'CORE';
  const isOpen = config.circuitState === 'OPEN';
  const hasBacklog = config.queueBacklog > 0 || config.dlqCount > 0;

  const borderColor = isOpen
    ? 'border-rose-500/80 shadow-rose-500/20'
    : config.failureRate > 20 || hasBacklog
      ? 'border-amber-500/70 shadow-amber-500/15'
      : config.mode === 'CORE'
        ? 'border-cyan-500/40 shadow-cyan-500/10'
        : config.mode === 'SYNC'
          ? 'border-indigo-500/50 shadow-indigo-500/10'
          : 'border-emerald-500/50 shadow-emerald-500/10';

  const badgeStyle =
    config.mode === 'CORE'
      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
      : config.mode === 'SYNC'
        ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';

  return (
    <div
      className={`w-64 rounded-xl bg-slate-900/95 backdrop-blur-md border ${borderColor} shadow-lg p-3 text-xs text-slate-200 transition-colors`}
    >
      <Handle type="target" position={Position.Left} className="!bg-cyan-400 !w-2.5 !h-2.5 !border-slate-950" />
      <Handle type="source" position={Position.Right} className="!bg-cyan-400 !w-2.5 !h-2.5 !border-slate-950" />

      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-slate-800/90 text-cyan-400 shrink-0">
            {config.id.includes('postgres') ? (
              <Database className="w-3.5 h-3.5" />
            ) : config.id.includes('redis') ? (
              <Zap className="w-3.5 h-3.5" />
            ) : (
              <Cpu className="w-3.5 h-3.5" />
            )}
          </div>
          <div className="truncate">
            <div className="font-semibold text-slate-100 truncate">{config.name}</div>
            <div className="text-[10px] text-slate-400 truncate">{config.subtitle}</div>
          </div>
        </div>
        <span className={`px-1.5 py-0.5 text-[9px] font-mono font-semibold rounded border shrink-0 ${badgeStyle}`}>
          {config.mode}
        </span>
      </div>

      {/* Live Telemetry Row */}
      <div className="grid grid-cols-2 gap-1.5 mb-2 bg-slate-950/70 rounded-lg p-2 border border-slate-800/80 font-mono">
        <div>
          <div className="text-[9px] text-slate-500 uppercase">Throughput</div>
          <div className="text-slate-100 font-semibold flex items-center gap-1">
            <Activity className="w-3 h-3 text-cyan-400" />
            {config.rps} <span className="text-[9px] text-slate-500">req/s</span>
          </div>
        </div>
        <div>
          <div className="text-[9px] text-slate-500 uppercase">p95 Latency</div>
          <div className={`font-semibold ${config.p95LatencyMs > 500 ? 'text-amber-400' : 'text-slate-100'}`}>
            {config.p95LatencyMs} <span className="text-[9px] text-slate-500">ms</span>
          </div>
        </div>
      </div>

      {/* Circuit Breaker Status for SYNC */}
      {config.mode === 'SYNC' && (
        <div className="flex items-center justify-between mb-2 px-2 py-1 rounded bg-slate-950/60 border border-slate-800/80">
          <span className="text-[10px] text-slate-400 flex items-center gap-1">
            <ShieldAlert className="w-3 h-3" /> Circuit Breaker
          </span>
          <span
            className={`text-[10px] font-mono font-bold ${
              config.circuitState === 'OPEN'
                ? 'text-rose-400'
                : config.circuitState === 'HALF_OPEN'
                  ? 'text-amber-400'
                  : 'text-emerald-400'
            }`}
          >
            {config.circuitState}
          </span>
        </div>
      )}

      {/* Queue Backlog & DLQ for ASYNC */}
      {config.mode === 'ASYNC' && (
        <div className="mb-2 space-y-1.5 bg-slate-950/60 rounded-lg p-2 border border-slate-800/80">
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className="text-slate-400">Stream Backlog:</span>
            <span className={config.queueBacklog > 10 ? 'text-amber-400 font-bold' : 'text-slate-200'}>
              {config.queueBacklog} msgs
            </span>
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className="text-slate-400 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-rose-400" /> DLQ:
            </span>
            <span className={config.dlqCount > 0 ? 'text-rose-400 font-bold' : 'text-slate-400'}>
              {config.dlqCount} msgs
            </span>
          </div>
          {config.dlqCount > 0 && (
            <button
              onClick={() => onReplayDlq(config.id)}
              className="w-full mt-1 py-1 px-2 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-semibold text-[10px] flex items-center justify-center gap-1 transition-colors nodrag"
            >
              <RotateCcw className="w-3 h-3" /> Replay DLQ
            </button>
          )}
        </div>
      )}

      {/* Chaos Controls for Dynamic Services */}
      {isDynamic && (
        <div className="space-y-2 pt-2 border-t border-slate-800/80 nodrag">
          <div>
            <div className="flex justify-between text-[10px] mb-0.5">
              <span className="text-slate-400 flex items-center gap-1">
                <Flame className="w-3 h-3 text-rose-400" /> Failure Rate
              </span>
              <span className="font-mono text-rose-300">{config.failureRate}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={config.failureRate}
              onChange={(e) => onUpdate(config.id, { failureRate: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-[10px] mb-0.5">
              <span className="text-slate-400">Injected Latency</span>
              <span className="font-mono text-amber-300">{config.latencyMs}ms</span>
            </div>
            <input
              type="range"
              min={0}
              max={5000}
              step={50}
              value={config.latencyMs}
              onChange={(e) => onUpdate(config.id, { latencyMs: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
          </div>
        </div>
      )}
    </div>
  );
}
