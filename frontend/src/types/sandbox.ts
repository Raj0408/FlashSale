export type ServiceMode = 'CORE' | 'SYNC' | 'ASYNC';
export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';
export type ServiceHealth = 'HEALTHY' | 'DEGRADED' | 'FAILING';
export type ScenarioPhase = 'BASELINE' | 'INCIDENT' | 'RECOVERY' | 'COMPLETE';
export type OrderSide = 'BID' | 'ASK';
export type TradeStatus = 'ESCROW' | 'SETTLED' | 'CANCELLED';

export interface ServiceNodeConfig {
  id: string;
  name: string;
  subtitle: string;
  mode: ServiceMode;
  failureRate: number;
  latencyMs: number;
  concurrency: number;
  circuitState: CircuitState;
  queueBacklog: number;
  dlqCount: number;
  rps: number;
  p95LatencyMs: number;
  health: ServiceHealth;
  position: { x: number; y: number };
}

export interface TrafficConfig {
  targetRps: number;
  virtualUsers: number;
  botRatio: number;
  running: boolean;
  exchangeBotsEnabled?: boolean;
}

export interface InventoryState {
  resourceId: string;
  initialStock: number;
  available: number;
  reserved: number;
  sold: number;
  escrow: number;
  blocked: number;
  unitPrice: number;
}

export interface MarketOrder {
  id: string;
  side: OrderSide;
  price: number;
  quantity: number;
  remaining: number;
  ownerId: string;
  createdAt: number;
}

export interface TradeExecution {
  id: string;
  bidId: string;
  askId: string;
  price: number;
  quantity: number;
  buyerId: string;
  sellerId: string;
  timestamp: number;
  status: TradeStatus;
}

export interface OwnershipRecord {
  ownerId: string;
  quantity: number;
}

export interface LedgerEntry {
  id: string;
  tradeId?: string;
  account: string;
  direction: 'DEBIT' | 'CREDIT';
  amount: number;
  currency: 'INR';
  description: string;
  timestamp: number;
}

export interface InvariantResult {
  inventoryBalanced: boolean;
  ledgerBalanced: boolean;
  duplicateOwnership: boolean;
  driftDetected: boolean;
  message: string;
}

export interface MetricSnapshot {
  requestedRps: number;
  acceptedRps: number;
  rejectedRps: number;
  p95LatencyMs: number;
  reservations: number;
  completedOrders: number;
  dlqMessages: number;
  requestsTotal: number;
  admittedTotal: number;
  rejectedTotal: number;
  duplicateTotal: number;
  releasedTotal: number;
  adminHoldSuccessTotal: number;
  adminHoldFailureTotal: number;
  resourceBlockedTotal: number;
  stockRejectedTotal: number;
}

export interface SandboxLog {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
  source: string;
  message: string;
}

export interface SimulationEvent {
  id: string;
  kind: 'TRAFFIC' | 'FAILURE' | 'RESERVATION' | 'LEDGER' | 'RECOVERY' | 'SYSTEM';
  title: string;
  detail: string;
  timestamp: number;
  severity: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
}

export interface RequestTrace {
  id: string;
  buyer: string;
  resource: string;
  status: 'WAITING' | 'RESERVED' | 'CONFIRMED' | 'REJECTED' | 'DUPLICATE' | 'RELEASED' | 'BLOCKED';
  reason: string;
  timestamp: number;
}

export interface AdminFeedback {
  tone: 'SUCCESS' | 'FAILURE' | 'INFO';
  title: string;
  detail: string;
  resourceId?: string;
}

export interface ScenarioStep {
  id: 'baseline' | 'incident' | 'recovery';
  eyebrow: string;
  title: string;
  description: string;
  outcome: string;
}

export interface SimulationState {
  services: ServiceNodeConfig[];
  traffic: TrafficConfig;
  inventory: InventoryState;
  orders: MarketOrder[];
  trades: TradeExecution[];
  ownership: OwnershipRecord[];
  ledger: LedgerEntry[];
  events: SimulationEvent[];
  requestTraces: RequestTrace[];
  logs: SandboxLog[];
  metrics: MetricSnapshot;
  invariant: InvariantResult;
  phase: ScenarioPhase;
  scenarioStep: number;
  isScenarioActive: boolean;
  adminHeldResourceIds: string[];
  allResourcesBlocked: boolean;
  adminFeedback: AdminFeedback | null;
  processedRequestIds: string[];
  clock: number;
  soldOutAt: number | null;
  seed: number;
}

export type SimulationAction =
  | { type: 'START' }
  | { type: 'PAUSE' }
  | { type: 'RESET' }
  | { type: 'TICK' }
  | { type: 'RESERVE_REQUEST'; requestId: string; quantity: number }
  | { type: 'SET_STOCK'; quantity: number }
  | { type: 'SET_RESOURCE_ID'; resourceId: string }
  | { type: 'PLACE_TEST_HOLD'; resourceId: string }
  | { type: 'CANCEL_HOLD'; resourceId?: string }
  | { type: 'BLOCK_ALL_RESOURCES' }
  | { type: 'UNBLOCK_ALL_RESOURCES' }
  | { type: 'END_RUN' }
  | { type: 'ADVANCE_SCENARIO' }
  | { type: 'SET_SCENARIO_STEP'; step: number }
  | { type: 'RELEASE_AND_RETRY'; resourceId: string }
  | { type: 'SET_TRAFFIC'; patch: Partial<TrafficConfig> }
  | { type: 'SET_SERVICE'; id: string; patch: Partial<ServiceNodeConfig> }
  | { type: 'INJECT_FAILURE'; id: string; failureRate: number; latencyMs: number }
  | { type: 'REPLAY_DLQ'; id: string }
  | { type: 'PLACE_ORDER'; side: OrderSide; price: number; quantity: number; ownerId: string }
  | { type: 'CANCEL_ORDER'; id: string }
  | { type: 'MATCH_ORDERS' }
  | { type: 'SETTLE_TRADE'; id: string };

export interface ScenarioDefinition {
  steps: ScenarioStep[];
}

export type InvariantState = InventoryState & { inEscrow: number; driftDetected: boolean; initialCash: number; totalWalletCash: number };
export type OrderBookEntry = MarketOrder;
export type HotItem = { id: string; name: string; totalQty: number; remainingQty: number; ordersPlaced: number; isHot: boolean };
