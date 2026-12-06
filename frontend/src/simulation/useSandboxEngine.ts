import { useState, useEffect, useCallback } from 'react';
import {
  ServiceNodeConfig,
  TrafficConfig,
  InvariantState,
  OrderBookEntry,
  TradeExecution,
  SandboxLog,
} from '../types/sandbox';

const INITIAL_STOCK = 1000;
const INITIAL_CASH = 5000000; // ₹50,00,000

const INITIAL_SERVICES: ServiceNodeConfig[] = [
  {
    id: 'traffic-sim',
    name: 'Traffic & Bot Simulator',
    subtitle: 'k6 Virtual Users',
    mode: 'CORE',
    failureRate: 0,
    latencyMs: 5,
    concurrency: 64,
    circuitState: 'CLOSED',
    queueBacklog: 0,
    dlqCount: 0,
    rps: 0,
    p95LatencyMs: 5,
    position: { x: 40, y: 180 },
  },
  {
    id: 'redis-gatekeeper',
    name: 'Redis Gatekeeper',
    subtitle: 'Token Bucket + Lua Stock',
    mode: 'CORE',
    failureRate: 0,
    latencyMs: 2,
    concurrency: 64,
    circuitState: 'CLOSED',
    queueBacklog: 0,
    dlqCount: 0,
    rps: 0,
    p95LatencyMs: 2,
    position: { x: 320, y: 180 },
  },
  {
    id: 'saga-orchestrator',
    name: 'Saga Orchestrator',
    subtitle: 'Flash-Sale Checkout',
    mode: 'CORE',
    failureRate: 0,
    latencyMs: 18,
    concurrency: 32,
    circuitState: 'CLOSED',
    queueBacklog: 0,
    dlqCount: 0,
    rps: 0,
    p95LatencyMs: 18,
    position: { x: 600, y: 180 },
  },
  {
    id: 'postgres-ledger',
    name: 'PostgreSQL Ledger',
    subtitle: 'ACID Double-Entry + Outbox',
    mode: 'CORE',
    failureRate: 0,
    latencyMs: 12,
    concurrency: 32,
    circuitState: 'CLOSED',
    queueBacklog: 0,
    dlqCount: 0,
    rps: 0,
    p95LatencyMs: 12,
    position: { x: 600, y: 380 },
  },
  {
    id: 'secondary-exchange',
    name: 'Secondary Exchange',
    subtitle: 'Price-Time Order Book',
    mode: 'CORE',
    failureRate: 0,
    latencyMs: 8,
    concurrency: 16,
    circuitState: 'CLOSED',
    queueBacklog: 0,
    dlqCount: 0,
    rps: 0,
    p95LatencyMs: 8,
    position: { x: 320, y: 380 },
  },
  {
    id: 'svc-billing',
    name: 'Billing Service',
    subtitle: 'Sync Payment Capture',
    mode: 'SYNC',
    failureRate: 0,
    latencyMs: 45,
    concurrency: 16,
    circuitState: 'CLOSED',
    queueBacklog: 0,
    dlqCount: 0,
    rps: 0,
    p95LatencyMs: 45,
    position: { x: 900, y: 80 },
  },
  {
    id: 'svc-notification',
    name: 'Notification Worker',
    subtitle: 'Redis Streams Consumer',
    mode: 'ASYNC',
    failureRate: 0,
    latencyMs: 30,
    concurrency: 8,
    circuitState: 'CLOSED',
    queueBacklog: 0,
    dlqCount: 0,
    rps: 0,
    p95LatencyMs: 30,
    position: { x: 900, y: 290 },
  },
];

export function useSandboxEngine() {
  const [services, setServices] = useState<ServiceNodeConfig[]>(INITIAL_SERVICES);
  const [traffic, setTraffic] = useState<TrafficConfig>({
    targetRps: 250,
    virtualUsers: 500,
    botRatio: 20,
    exchangeBotsEnabled: true,
    running: true,
  });

  const [invariants, setInvariants] = useState<InvariantState>({
    initialStock: INITIAL_STOCK,
    available: INITIAL_STOCK,
    reserved: 0,
    sold: 0,
    inEscrow: 0,
    initialCash: INITIAL_CASH,
    totalWalletCash: INITIAL_CASH,
    driftDetected: false,
  });

  const [bids, setBids] = useState<OrderBookEntry[]>([
    { id: 'b1', price: 4950, quantity: 3, total: 14850 },
    { id: 'b2', price: 4900, quantity: 5, total: 24500 },
    { id: 'b3', price: 4820, quantity: 2, total: 9640 },
  ]);

  const [asks, setAsks] = useState<OrderBookEntry[]>([
    { id: 'a1', price: 5050, quantity: 2, total: 10100 },
    { id: 'a2', price: 5120, quantity: 4, total: 20480 },
    { id: 'a3', price: 5250, quantity: 6, total: 31500 },
  ]);

  const [trades, setTrades] = useState<TradeExecution[]>([]);
  const [logs, setLogs] = useState<SandboxLog[]>([
    {
      id: 'init-1',
      timestamp: new Date().toLocaleTimeString(),
      level: 'SUCCESS',
      source: 'InvariantAuditor',
      message: 'System initialized. 1,000 items & ₹50,00,000 ledger verified (0 DRIFT).',
    },
  ]);

  const pushLog = useCallback((level: SandboxLog['level'], source: string, message: string) => {
    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString(),
        level,
        source,
        message,
      },
      ...prev.slice(0, 49),
    ]);
  }, []);

  const updateService = useCallback((id: string, patch: Partial<ServiceNodeConfig>) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const addService = useCallback(
    (name: string, mode: 'SYNC' | 'ASYNC') => {
      const id = `svc-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36).slice(-3)}`;
      const count = services.filter((s) => s.mode === mode).length;
      const newNode: ServiceNodeConfig = {
        id,
        name,
        subtitle: mode === 'SYNC' ? 'Sync Saga Step' : 'Redis Streams Consumer',
        mode,
        failureRate: 0,
        latencyMs: mode === 'SYNC' ? 40 : 25,
        concurrency: mode === 'SYNC' ? 16 : 8,
        circuitState: 'CLOSED',
        queueBacklog: 0,
        dlqCount: 0,
        rps: 0,
        p95LatencyMs: mode === 'SYNC' ? 40 : 25,
        position: {
          x: 900 + (count % 2) * 30,
          y: mode === 'SYNC' ? 80 + count * 170 : 290 + count * 170,
        },
      };
      setServices((prev) => [...prev, newNode]);
      pushLog('INFO', 'Topology', `Registered dynamic ${mode} service: ${name} (zero-restart).`);
    },
    [services, pushLog],
  );

  const replayDlq = useCallback(
    (id: string) => {
      setServices((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s;
          pushLog('SUCCESS', s.name, `Replaying ${s.dlqCount} DLQ messages back into stream.`);
          return {
            ...s,
            queueBacklog: s.queueBacklog + s.dlqCount,
            dlqCount: 0,
          };
        }),
      );
    },
    [pushLog],
  );

  const resetInventory = useCallback(() => {
    setInvariants({
      initialStock: INITIAL_STOCK,
      available: INITIAL_STOCK,
      reserved: 0,
      sold: 0,
      inEscrow: 0,
      initialCash: INITIAL_CASH,
      totalWalletCash: INITIAL_CASH,
      driftDetected: false,
    });
    pushLog('INFO', 'System', 'Reset inventory to 1,000 AVAILABLE units.');
  }, [pushLog]);

  // Simulation tick every 500ms
  useEffect(() => {
    if (!traffic.running) return;

    const timer = setInterval(() => {
      setServices((prevServices) => {
        const effectiveRps = Math.round(traffic.targetRps * (1 - traffic.botRatio / 140));
        const syncServices = prevServices.filter((s) => s.mode === 'SYNC');
        const syncFailing = syncServices.some((s) => s.failureRate >= 50 || s.circuitState === 'OPEN');

        return prevServices.map((svc) => {
          if (svc.id === 'traffic-sim') {
            return { ...svc, rps: traffic.targetRps };
          }
          if (svc.id === 'redis-gatekeeper') {
            return { ...svc, rps: effectiveRps, p95LatencyMs: 2 + Math.round(traffic.targetRps / 500) };
          }
          if (svc.id === 'saga-orchestrator') {
            const maxSyncLatency = syncServices.reduce((acc, s) => Math.max(acc, s.latencyMs), 15);
            return {
              ...svc,
              rps: Math.round(effectiveRps * 0.35),
              p95LatencyMs: syncFailing ? 25 : maxSyncLatency + 10,
            };
          }
          if (svc.id === 'postgres-ledger') {
            return { ...svc, rps: Math.round(effectiveRps * 0.35) };
          }
          if (svc.id === 'secondary-exchange') {
            return { ...svc, rps: traffic.exchangeBotsEnabled ? Math.round(traffic.targetRps * 0.15) : 0 };
          }
          if (svc.mode === 'SYNC') {
            const nextCircuit =
              svc.failureRate >= 50 ? 'OPEN' : svc.failureRate >= 25 ? 'HALF_OPEN' : 'CLOSED';
            return {
              ...svc,
              rps: nextCircuit === 'OPEN' ? 0 : Math.round(effectiveRps * 0.35),
              circuitState: nextCircuit,
              p95LatencyMs: svc.latencyMs + Math.round(Math.random() * 8),
            };
          }
          if (svc.mode === 'ASYNC') {
            const incoming = Math.max(1, Math.round(effectiveRps * 0.08));
            const capacity = Math.max(1, Math.round((svc.concurrency * 1000) / Math.max(10, svc.latencyMs)));
            const failCount = Math.round((incoming * svc.failureRate) / 100);
            const succeeded = Math.min(incoming - failCount + svc.queueBacklog, capacity);
            const nextBacklog = Math.max(0, svc.queueBacklog + incoming - failCount - succeeded);
            const nextDlq = svc.dlqCount + Math.floor(failCount * 0.4);

            return {
              ...svc,
              rps: succeeded,
              queueBacklog: nextBacklog,
              dlqCount: nextDlq,
              p95LatencyMs: svc.latencyMs + Math.round(nextBacklog * 1.5),
            };
          }
          return svc;
        });
      });

      // Update inventory state machine while strictly preserving Initial_Stock == Available + Reserved + Sold + In_Escrow
      setInvariants((prev) => {
        if (prev.available <= 0 && prev.reserved <= 0) return prev;
        const reserveDelta = Math.min(prev.available, Math.max(0, Math.round(traffic.targetRps / 120)));
        const settleDelta = Math.min(prev.reserved + reserveDelta, Math.max(0, Math.round(reserveDelta * 0.8)));
        const escrowDelta =
          traffic.exchangeBotsEnabled && prev.sold > 10 ? Math.min(2, Math.floor(Math.random() * 3)) : 0;

        const nextAvailable = prev.available - reserveDelta;
        const nextReserved = prev.reserved + reserveDelta - settleDelta;
        const nextSold = prev.sold + settleDelta - escrowDelta;
        const nextEscrow = prev.inEscrow + escrowDelta;

        const sum = nextAvailable + nextReserved + nextSold + nextEscrow;
        return {
          ...prev,
          available: nextAvailable,
          reserved: nextReserved,
          sold: nextSold,
          inEscrow: nextEscrow,
          driftDetected: sum !== prev.initialStock || prev.totalWalletCash !== prev.initialCash,
        };
      });

      // Simulate secondary exchange trades
      if (traffic.exchangeBotsEnabled && Math.random() > 0.45) {
        const execPrice = 4980 + Math.round(Math.random() * 80);
        const qty = 1 + Math.floor(Math.random() * 2);
        setTrades((prev) => [
          {
            id: `tr-${Date.now().toString(36)}`,
            price: execPrice,
            quantity: qty,
            timestamp: new Date().toLocaleTimeString(),
            buyer: `usr_${Math.floor(100 + Math.random() * 899)}`,
            seller: `usr_${Math.floor(100 + Math.random() * 899)}`,
          },
          ...prev.slice(0, 14),
        ]);
      }
    }, 500);

    return () => clearInterval(timer);
  }, [traffic]);

  return {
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
  };
}
