import { Play, Pause, Flame, Users, Bot, Gauge } from 'lucide-react';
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
  return (
    <aside className="w-80 bg-slate-900/95 border-l border-slate-800 flex flex-col shrink-0 overflow-hidden">
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <Gauge className="w-4 h-4 text-cyan-400" /> Traffic & Chaos Controls
        </h2>
        <button
          onClick={() => setTraffic((t) => ({ ...t, running: !t.running }))}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
            traffic.running
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
          }`}
        >
          {traffic.running ? (
            <>
              <Pause className="w-3 h-3" /> Pause
            </>
          ) : (
            <>
              <Play className="w-3 h-3" /> Resume
            </>
          )}
        </button>
      </div>

      {/* Sliders */}
      <div className="p-4 space-y-4 border-b border-slate-800">
        <div>
          <div className="flex justify-between text-xs mb-1">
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
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-400 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Virtual Users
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
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-400 flex items-center gap-1">
              <Bot className="w-3.5 h-3.5" /> Bot / Duplicate Ratio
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
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
          />
        </div>

        <label className="flex items-center justify-between pt-1 cursor-pointer">
          <span className="text-xs text-slate-300">Secondary Exchange Bots</span>
          <input
            type="checkbox"
            checked={traffic.exchangeBotsEnabled}
            onChange={(e) =>
              setTraffic((t) => ({ ...t, exchangeBotsEnabled: e.target.checked }))
            }
            className="w-4 h-4 rounded accent-cyan-500"
          />
        </label>
      </div>

      {/* Chaos Presets */}
      <div className="p-4 border-b border-slate-800">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 text-rose-400" /> Chaos Presets
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onApplyPreset('SPIKE')}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-cyan-300 font-medium text-left"
          >
            ⚡ Flash Sale Spike
          </button>
          <button
            onClick={() => onApplyPreset('ASYNC_FAIL')}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-amber-300 font-medium text-left"
          >
            🔥 80% Notify Fail
          </button>
          <button
            onClick={() => onApplyPreset('SYNC_TRIP')}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-rose-300 font-medium text-left"
          >
            🛑 Trip Billing CB
          </button>
          <button
            onClick={() => onApplyPreset('CALM')}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-emerald-300 font-medium text-left"
          >
            ✅ Heal All Chaos
          </button>
        </div>
      </div>

      {/* Live Event Log */}
      <div className="flex-1 flex flex-col min-h-0 p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
          Live Audit & Saga Stream
        </div>
        <div className="flex-1 overflow-y-auto space-y-1.5 font-mono text-[11px] pr-1">
          {logs.map((log) => (
            <div
              key={log.id}
              className="p-2 rounded bg-slate-950/80 border border-slate-800/80 leading-relaxed"
            >
              <div className="flex items-center justify-between text-[9px] text-slate-500 mb-0.5">
                <span
                  className={
                    log.level === 'SUCCESS'
                      ? 'text-emerald-400 font-bold'
                      : log.level === 'ERROR'
                        ? 'text-rose-400 font-bold'
                        : log.level === 'WARN'
                          ? 'text-amber-400 font-bold'
                          : 'text-cyan-400 font-bold'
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
