import { useState } from 'react';
import {
  Play,
  Pause,
  Flame,
  Users,
  Bot,
  Gauge,
  PanelRightClose,
  PanelRightOpen,
  Zap,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { TrafficConfig, SandboxLog } from '../types/sandbox';

interface TrafficControlPanelProps {
  traffic: TrafficConfig;
  setTraffic: React.Dispatch<React.SetStateAction<TrafficConfig>>;
  logs: SandboxLog[];
  onApplyPreset: (preset: 'SPIKE' | 'ASYNC_FAIL' | 'SYNC_TRIP' | 'CALM') => void;
}

export function TrafficControlPanel({
  traffic,
  setTraffic,
  logs,
  onApplyPreset,
}: TrafficControlPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [activePreset, setActivePreset] = useState<'SPIKE' | 'ASYNC_FAIL' | 'SYNC_TRIP' | 'CALM' | null>(null);

  const handlePreset = (preset: 'SPIKE' | 'ASYNC_FAIL' | 'SYNC_TRIP' | 'CALM') => {
    setActivePreset(preset);
    onApplyPreset(preset);
  };

  if (collapsed) {
    return (
      <aside className="w-11 bg-[#0b0f19] border-l border-slate-800/90 flex flex-col items-center py-3 gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Expand Traffic & Chaos Controls"
          title="Expand Traffic & Chaos Controls"
          className="cursor-pointer p-1.5 rounded-sm bg-slate-800/80 hover:bg-slate-700/80 text-cyan-400 border border-slate-700/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
        >
          <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setTraffic((t) => ({ ...t, running: !t.running }))}
          aria-label={traffic.running ? 'Pause simulation' : 'Resume simulation'}
          title={traffic.running ? 'Pause simulation' : 'Resume simulation'}
          className={`cursor-pointer p-1.5 rounded-sm border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${
            traffic.running
              ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
          }`}
        >
          {traffic.running ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
        </button>
      </aside>
    );
  }

  return (
    <aside className="w-72 md:w-80 bg-[#0b0f19] border-l border-slate-800/90 flex flex-col shrink-0 overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-slate-800/90 flex items-center justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 truncate">
          <Gauge className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" /> Traffic &amp; Chaos
        </h2>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setTraffic((t) => ({ ...t, running: !t.running }))}
            className={`cursor-pointer flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${
              traffic.running
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
            }`}
          >
            {traffic.running ? (
              <>
                <Pause className="w-3 h-3" aria-hidden="true" /> Pause
              </>
            ) : (
              <>
                <Play className="w-3 h-3" aria-hidden="true" /> Resume
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse Traffic & Chaos Controls"
            title="Collapse panel"
            className="cursor-pointer p-1 rounded-sm text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
          >
            <PanelRightClose className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Sliders */}
      <div className="p-3.5 space-y-3.5 border-b border-slate-800/90">
        <div>
          <div className="flex justify-between text-[11px] mb-1.5">
            <span className="text-slate-400">Target Traffic (RPS)</span>
            <span className="font-mono text-cyan-300 font-semibold">{traffic.targetRps} req/s</span>
          </div>
          <input
            type="range"
            min={0}
            max={2500}
            step={50}
            value={traffic.targetRps}
            onChange={(e) => setTraffic((t) => ({ ...t, targetRps: Number(e.target.value) }))}
            className="w-full terminal-slider"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1.5">
            <span className="text-slate-400 flex items-center gap-1">
              <Users className="w-3 h-3" aria-hidden="true" /> Virtual Users
            </span>
            <span className="font-mono text-slate-200">{traffic.virtualUsers}</span>
          </div>
          <input
            type="range"
            min={10}
            max={5000}
            step={50}
            value={traffic.virtualUsers}
            onChange={(e) => setTraffic((t) => ({ ...t, virtualUsers: Number(e.target.value) }))}
            className="w-full terminal-slider"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1.5">
            <span className="text-slate-400 flex items-center gap-1">
              <Bot className="w-3 h-3" aria-hidden="true" /> Bot / Duplicate Ratio
            </span>
            <span className="font-mono text-amber-300">{traffic.botRatio}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={90}
            step={5}
            value={traffic.botRatio}
            onChange={(e) => setTraffic((t) => ({ ...t, botRatio: Number(e.target.value) }))}
            className="w-full terminal-slider slider-amber"
          />
        </div>

        <label className="flex items-center justify-between pt-1 cursor-pointer select-none">
          <span className="text-[11px] text-slate-300">Secondary Exchange Bots</span>
          <input
            type="checkbox"
            checked={traffic.exchangeBotsEnabled}
            onChange={(e) =>
              setTraffic((t) => ({ ...t, exchangeBotsEnabled: e.target.checked }))
            }
            className="w-3.5 h-3.5 rounded-sm accent-cyan-500 cursor-pointer"
          />
        </label>
      </div>

      {/* Chaos Presets */}
      <div className="p-3.5 border-b border-slate-800/90">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
          <Flame className="w-3 h-3 text-rose-400" aria-hidden="true" /> Chaos Presets
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => handlePreset('SPIKE')}
            className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-[#0e1424] hover:bg-slate-800/90 border text-[11px] text-cyan-300 font-medium text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${
              activePreset === 'SPIKE' ? 'border-cyan-400/70 bg-cyan-500/10' : 'border-slate-800'
            }`}
          >
            <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="truncate">Flash Spike</span>
          </button>
          <button
            type="button"
            onClick={() => handlePreset('ASYNC_FAIL')}
            className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-[#0e1424] hover:bg-slate-800/90 border text-[11px] text-amber-300 font-medium text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 ${
              activePreset === 'ASYNC_FAIL' ? 'border-amber-400/70 bg-amber-500/10' : 'border-slate-800'
            }`}
          >
            <Flame className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="truncate">80% Notify Fail</span>
          </button>
          <button
            type="button"
            onClick={() => handlePreset('SYNC_TRIP')}
            className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-[#0e1424] hover:bg-slate-800/90 border text-[11px] text-rose-300 font-medium text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 ${
              activePreset === 'SYNC_TRIP' ? 'border-rose-400/70 bg-rose-500/10' : 'border-slate-800'
            }`}
          >
            <ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="truncate">Trip Billing CB</span>
          </button>
          <button
            type="button"
            onClick={() => handlePreset('CALM')}
            className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-[#0e1424] hover:bg-slate-800/90 border text-[11px] text-emerald-300 font-medium text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${
              activePreset === 'CALM' ? 'border-emerald-400/70 bg-emerald-500/10' : 'border-slate-800'
            }`}
          >
            <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="truncate">Heal All</span>
          </button>
        </div>
      </div>

      {/* Live Event Log */}
      <div className="flex-1 flex flex-col min-h-0 p-3.5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          Live Audit &amp; Saga Stream
        </div>
        <div className="flex-1 overflow-y-auto space-y-1 font-mono text-[11px] pr-1">
          {logs.map((log) => (
            <div
              key={log.id}
              className="px-2 py-1.5 rounded-sm bg-[#020617] border border-slate-800/80 leading-snug"
            >
              <div className="flex items-center justify-between text-[9px] text-slate-500 mb-0.5">
                <span
                  className={
                    log.level === 'SUCCESS'
                      ? 'text-emerald-400 font-semibold'
                      : log.level === 'ERROR'
                        ? 'text-rose-400 font-semibold'
                        : log.level === 'WARN'
                          ? 'text-amber-400 font-semibold'
                          : 'text-cyan-400 font-semibold'
                  }
                >
                  [{log.source}]
                </span>
                <span>{log.timestamp}</span>
              </div>
              <div className="text-slate-300">{log.message}</div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
