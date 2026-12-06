import { useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Edge,
  Node,
  BackgroundVariant,
} from '@xyflow/react';
import { Plus, X } from 'lucide-react';
import { ServiceNodeConfig } from '../types/sandbox';
import { ServiceNode } from './ServiceNode';

interface TopologyCanvasProps {
  services: ServiceNodeConfig[];
  running: boolean;
  onUpdateService: (id: string, patch: Partial<ServiceNodeConfig>) => void;
  onAddService: (name: string, mode: 'SYNC' | 'ASYNC') => void;
  onReplayDlq: (id: string) => void;
}

const nodeTypes = {
  serviceNode: ServiceNode,
};

export function TopologyCanvas({
  services,
  running,
  onUpdateService,
  onAddService,
  onReplayDlq,
}: TopologyCanvasProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMode, setNewMode] = useState<'SYNC' | 'ASYNC'>('ASYNC');

  const nodes: Node[] = useMemo(
    () =>
      services.map((svc) => ({
        id: svc.id,
        type: 'serviceNode',
        position: svc.position,
        data: {
          config: svc,
          onUpdate: onUpdateService,
          onReplayDlq,
        },
      })),
    [services, onUpdateService, onReplayDlq],
  );

  const edges: Edge[] = useMemo(() => {
    const baseEdges: Edge[] = [
      {
        id: 'e-traffic-redis',
        source: 'traffic-sim',
        target: 'redis-gatekeeper',
        animated: running,
        style: { stroke: '#22d3ee', strokeWidth: 2 },
      },
      {
        id: 'e-redis-saga',
        source: 'redis-gatekeeper',
        target: 'saga-orchestrator',
        animated: running,
        style: { stroke: '#22d3ee', strokeWidth: 2 },
      },
      {
        id: 'e-saga-pg',
        source: 'saga-orchestrator',
        target: 'postgres-ledger',
        animated: running,
        style: { stroke: '#38bdf8', strokeWidth: 2 },
      },
      {
        id: 'e-pg-exchange',
        source: 'postgres-ledger',
        target: 'secondary-exchange',
        animated: running,
        style: { stroke: '#818cf8', strokeWidth: 2 },
      },
    ];

    const dynamicEdges: Edge[] = services
      .filter((s) => s.mode !== 'CORE')
      .map((s) => ({
        id: `e-saga-${s.id}`,
        source: s.mode === 'SYNC' ? 'saga-orchestrator' : 'postgres-ledger',
        target: s.id,
        animated: running && s.circuitState !== 'OPEN',
        label: s.mode === 'SYNC' ? 'SYNC (Circuit)' : 'ASYNC (Stream)',
        labelStyle: { fill: '#94a3b8', fontSize: 10, fontFamily: 'monospace' },
        labelBgStyle: { fill: '#0f172a', fillOpacity: 0.85 },
        style: {
          stroke: s.circuitState === 'OPEN' ? '#f43f5e' : s.mode === 'SYNC' ? '#818cf8' : '#34d399',
          strokeWidth: 2,
          strokeDasharray: s.mode === 'ASYNC' ? '5 5' : undefined,
        },
      }));

    return [...baseEdges, ...dynamicEdges];
  }, [services, running]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddService(newName.trim(), newMode);
    setNewName('');
    setModalOpen(false);
  };

  return (
    <div className="relative w-full h-full bg-slate-950">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#1e293b" />
        <Controls />
        <MiniMap nodeColor="#0ea5e9" maskColor="rgba(2, 6, 23, 0.75)" />
      </ReactFlow>

      {/* Floating + Add Service Button */}
      <button
        onClick={() => setModalOpen(true)}
        className="absolute top-4 left-4 z-10 flex items-center gap-2 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs shadow-lg shadow-cyan-500/20 transition-all"
      >
        <Plus className="w-4 h-4" /> Add Service
      </button>

      {/* Add Service Modal */}
      {modalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm">
          <form
            onSubmit={handleCreate}
            className="w-96 rounded-xl bg-slate-900 border border-slate-700 p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">Register Dynamic Service</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Service Name</label>
              <input
                type="text"
                placeholder="e.g. Fraud Check, Transport, Customs"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                autoFocus
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Execution Mode</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewMode('SYNC')}
                  className={`p-2.5 rounded-lg border text-left transition-colors ${
                    newMode === 'SYNC'
                      ? 'bg-indigo-500/20 border-indigo-500 text-indigo-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold">SYNCHRONOUS</div>
                  <div className="text-[10px] opacity-80 mt-0.5">Saga step + Circuit Breaker</div>
                </button>
                <button
                  type="button"
                  onClick={() => setNewMode('ASYNC')}
                  className={`p-2.5 rounded-lg border text-left transition-colors ${
                    newMode === 'ASYNC'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold">ASYNCHRONOUS</div>
                  <div className="text-[10px] opacity-80 mt-0.5">Outbox + Redis Streams</div>
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs"
              >
                Deploy Node
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
