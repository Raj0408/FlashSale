import { Handle, Position } from '@xyflow/react';
import { Activity, AlertTriangle, CheckCircle2, CircleX } from 'lucide-react';
import { ServiceNodeConfig } from '../types/sandbox';

interface ServiceNodeProps {
  data: { config: ServiceNodeConfig };
  selected?: boolean;
}

export function ServiceNode({ data, selected }: ServiceNodeProps) {
  const { config } = data;
  const status = config.health;
  const statusLabel = status === 'HEALTHY' ? 'Healthy' : status === 'DEGRADED' ? 'Degraded' : 'Failing';
  const StatusIcon = status === 'HEALTHY' ? CheckCircle2 : status === 'DEGRADED' ? AlertTriangle : CircleX;
  const statusClass = status === 'HEALTHY' ? 'text-emerald-300 bg-emerald-400/10 border-emerald-400/25' : status === 'DEGRADED' ? 'text-amber-200 bg-amber-400/10 border-amber-400/30' : 'text-rose-200 bg-rose-400/10 border-rose-400/30';
  const borderClass = selected ? 'border-indigo-300 shadow-[0_0_0_3px_rgba(129,140,248,0.22)]' : status === 'FAILING' ? 'border-rose-400/70' : status === 'DEGRADED' ? 'border-amber-400/60' : 'border-slate-700 hover:border-slate-500';
  return (
    <article className={`w-60 rounded-2xl border bg-slate-900/95 p-4 text-slate-100 shadow-xl transition-colors ${borderClass}`} aria-label={`${config.name}; prototype metrics are simulated`}>
      <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !border-2 !border-slate-950 !bg-indigo-300" />
      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !border-2 !border-slate-950 !bg-indigo-300" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 shrink-0 text-indigo-300" aria-hidden="true" />
            <h3 className="truncate text-sm font-semibold">{config.name}</h3>
          </div>
          <p className="mt-1 truncate text-[11px] text-slate-400">{config.subtitle}</p>
        </div>
        <span className="rounded-full border border-slate-700 px-2 py-1 font-mono text-[9px] text-slate-300">{config.id === 'go-reservation-api' ? 'GO' : config.id === 'spring-reservation-api' ? 'SPRING' : config.mode}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 font-mono text-[10px]">
        <div className="rounded-xl bg-slate-950/70 p-2"><span className="block text-slate-500">SIMULATED RPS</span><strong className="text-slate-100">{config.rps} rps</strong></div>
        <div className="rounded-xl bg-slate-950/70 p-2"><span className="block text-slate-500">SIMULATED P95</span><strong className="text-slate-100">{config.p95LatencyMs} ms</strong></div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3 text-[10px]">
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 font-medium ${statusClass}`}><StatusIcon className="h-3 w-3" aria-hidden="true" /> {statusLabel}</span>
        <span className="font-mono text-slate-400">{config.queueBacklog} queued</span>
      </div>
    </article>
  );
}
