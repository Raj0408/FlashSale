export type ServiceMode = 'CORE' | 'SYNC' | 'ASYNC';

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface ServiceNodeConfig {
  id: string;
  name: string;
  subtitle: string;
  mode: ServiceMode;
  failureRate: number; // 0 - 100
  latencyMs: number;   // 0 - 5000
  concurrency: number; // 1 - 64
  circuitState: CircuitState;
  queueBacklog: number;
  dlqCount: number;
  rps: number;
  p95LatencyMs: number;
  position: { x: number; y: number };
}

export interface TrafficConfig {
  targetRps: number;
  virtualUsers: number;
  botRatio: number; // 0 - 90%
  exchangeBotsEnabled: boolean;
  running: boolean;
}

export interface InvariantState {
  initialStock: number;
  available: number;
  reserved: number;
  sold: number;
  inEscrow: number;
  initialCash: number;
  totalWalletCash: number;
  driftDetected: boolean;
}

export interface OrderBookEntry {
  id: string;
  price: number;
  quantity: number;
  total: number;
}

export interface TradeExecution {
  id: string;
  price: number;
  quantity: number;
  timestamp: string;
  buyer: string;
  seller: string;
}

export interface SandboxLog {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
  source: string;
  message: string;
}
