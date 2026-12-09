import { useMemo } from 'react';
import { Background, BackgroundVariant, Controls, Edge, MiniMap, Node, ReactFlow } from '@xyflow/react';
import { ServiceNode } from './ServiceNode';
import { ServiceNodeConfig } from '../types/sandbox';

export type BackendProfile = 'go' | 'spring';

interface TopologyCanvasProps {
  services: ServiceNodeConfig[];
  running: boolean;
  profile: BackendProfile;
  onSelectService: (id: string) => void;
}

const nodeTypes = { serviceNode: ServiceNode };

export function TopologyCanvas({ services, running, profile, onSelectService }: TopologyCanvasProps) {
  const byId = (id: string) => services.find((service) => service.id === id);
  const load = byId('traffic-sim');
  const redis = byId('redis-gatekeeper');
  const postgres = byId('postgres-ledger');
  const checkout = byId('saga-orchestrator');
  const active = profile === 'go' ? 'go-reservation-api' : 'spring-reservation-api';
  const nodes: Node[] = useMemo(() => {
    const make = (id: string, name: string, subtitle: string, source: ServiceNodeConfig | undefined, position: { x: number; y: number }): Node | undefined => source ? ({
      id, type: 'serviceNode', position,
      selected: id === active,
      data: { config: { ...source, id, name, subtitle, health: 'HEALTHY' } },
      className: id.includes('reservation-api') && id !== active ? 'opacity-55' : '',
    }) : undefined;
    return [
      make('load-test', 'Load Test', 'Traffic profile · simulated', load, { x: 40, y: 250 }),
      make('go-reservation-api', 'Go Reservation API', 'Primary implementation', checkout, { x: 340, y: 120 }),
      make('spring-reservation-api', 'Spring Reservation API', 'Comparison implementation', checkout, { x: 340, y: 390 }),
      make('redis-stock', 'Redis Stock', 'Shared stock and request keys', redis, { x: 700, y: 250 }),
      make('postgres', 'Postgres', 'Durable orders and audit', postgres, { x: 1030, y: 250 }),
    ].filter((node): node is Node => Boolean(node));
  }, [load, checkout, redis, postgres, active]);
  const edges: Edge[] = useMemo(() => {
    const path = profile === 'go' ? 'go-reservation-api' : 'spring-reservation-api';
    const inactive = profile === 'go' ? 'spring-reservation-api' : 'go-reservation-api';
    return [
      { id: 'load-active', source: 'load-test', target: path, animated: running, label: 'same request workload', style: { stroke: '#818cf8', strokeWidth: 2 } },
      { id: 'active-redis', source: path, target: 'redis-stock', animated: running, label: 'atomic reserve', style: { stroke: '#34d399', strokeWidth: 2 } },
      { id: 'redis-postgres', source: 'redis-stock', target: 'postgres', animated: running, label: 'order record', style: { stroke: '#818cf8', strokeWidth: 2 } },
      { id: 'load-inactive', source: 'load-test', target: inactive, label: 'select profile to compare', style: { stroke: '#475569', strokeWidth: 1, strokeDasharray: '5 5' } },
    ].map((edge) => ({ ...edge, labelStyle: { fill: '#cbd5e1', fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }, labelBgStyle: { fill: '#0f172a', fillOpacity: 0.9 } }));
  }, [profile, running]);

  return <div className="relative h-full min-h-[520px] overflow-hidden rounded-[28px] border border-slate-800 bg-slate-950 shadow-2xl">
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-5"><div><p className="eyebrow text-indigo-300">Architecture preview · UI prototype</p><h2 className="mt-1 text-lg font-semibold text-white">One contract, two implementations</h2><p className="mt-1 max-w-md text-xs leading-5 text-slate-400">The selected API is highlighted. Both profiles are planned to use the same request contract and data stores.</p></div><span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-2 font-mono text-[10px] text-amber-200">No live benchmark yet</span></div>
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.2 }} proOptions={{ hideAttribution: true }} onNodeClick={(_, node) => onSelectService(node.id)}>
      <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#25304a" />
      <Controls className="!bottom-5 !left-5" />
      <MiniMap nodeColor={(node) => node.id === active ? '#818cf8' : node.id.includes('reservation-api') ? '#64748b' : '#475569'} maskColor="rgba(2, 6, 23, 0.75)" className="!bottom-5 !right-5" />
    </ReactFlow>
  </div>;
}
