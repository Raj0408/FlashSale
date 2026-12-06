import { useState } from 'react';
import { Network, CandlestickChart } from 'lucide-react';
import { useSandboxEngine } from './simulation/useSandboxEngine';
import { InvariantBanner } from './components/InvariantBanner';
import { TopologyCanvas } from './components/TopologyCanvas';
import { TrafficControlPanel } from './components/TrafficControlPanel';
import { ExchangePanel } from './components/ExchangePanel';

export default function App() {
  const [activeTab, setActiveTab] = useState<'TOPOLOGY' | 'EXCHANGE'>('TOPOLOGY');
  const {
    services,
    traffic,
    setTraffic,
    invariants,
    bids,
    asks,
    trades,
    logs,
    updateService,
    addService,
    replayDlq,
    resetInventory,
  } = useSandboxEngine();

  const handleApplyPreset = (preset: 'SPIKE' | 'ASYNC_FAIL' | 'SYNC_TRIP' | 'CALM') => {
    if (preset === 'SPIKE') {
      setTraffic((t) => ({ ...t, targetRps: 2000, virtualUsers: 3500, botRatio: 45, running: true }));
    } else if (preset === 'ASYNC_FAIL') {
      updateService('svc-notification', { failureRate: 80, latencyMs: 1500 });
    } else if (preset === 'SYNC_TRIP') {
      updateService('svc-billing', { failureRate: 70, latencyMs: 2500 });
    } else if (preset === 'CALM') {
      services.forEach((s) => {
        if (s.mode !== 'CORE') {
          updateService(s.id, { failureRate: 0, latencyMs: s.mode === 'SYNC' ? 45 : 30 });
        }
      });
      setTraffic((t) => ({ ...t, targetRps: 250, virtualUsers: 500, botRatio: 20 }));
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      <InvariantBanner invariants={invariants} onReset={resetInventory} />

      {/* Sub-navigation bar */}
      <div className="h-10 px-4 bg-slate-900/60 border-b border-slate-800 flex items-center gap-2 shrink-0">
        <button
          onClick={() => setActiveTab('TOPOLOGY')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
            activeTab === 'TOPOLOGY'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Network className="w-3.5 h-3.5" /> Live Topology & Chaos Canvas
        </button>
        <button
          onClick={() => setActiveTab('EXCHANGE')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
            activeTab === 'EXCHANGE'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <CandlestickChart className="w-3.5 h-3.5" /> Secondary Exchange & Order Book
        </button>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex min-h-0">
        <main className="flex-1 min-w-0 relative">
          {activeTab === 'TOPOLOGY' ? (
            <TopologyCanvas
              services={services}
              running={traffic.running}
              onUpdateService={updateService}
              onAddService={addService}
              onReplayDlq={replayDlq}
            />
          ) : (
            <ExchangePanel
              invariants={invariants}
              bids={bids}
              asks={asks}
              trades={trades}
            />
          )}
        </main>

        <TrafficControlPanel
          traffic={traffic}
          setTraffic={setTraffic}
          logs={logs}
          onApplyPreset={handleApplyPreset}
        />
      </div>
    </div>
  );
}
