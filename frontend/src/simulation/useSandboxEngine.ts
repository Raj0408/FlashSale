import { useCallback, useEffect, useMemo, useReducer } from 'react';
import {
  CircuitState,
  InvariantResult,
  LedgerEntry,
  MarketOrder,
  OwnershipRecord,
  SandboxLog,
  ServiceNodeConfig,
  SimulationAction,
  SimulationEvent,
  SimulationState,
  RequestTrace,
  TradeExecution,
} from '../types/sandbox';

export const SCENARIO_STEPS = [
  {
    id: 'baseline' as const,
    eyebrow: 'STEP 1 · WATCH NORMAL TRAFFIC',
    title: 'A few buyers request seats',
    description: 'Start the run and watch each request claim a short stock hold before checkout confirms it.',
    outcome: 'Choose starting stock and run a short baseline.',
  },
  {
    id: 'incident' as const,
    eyebrow: 'STEP 2 · MAKE THEM COMPETE',
    title: 'Thousands hit the same seats',
    description: 'Raise traffic. Many buyers now contend for one seat; one request gets the hold, duplicates are rejected, and capacity pressure is visible.',
    outcome: 'See who got the hold, who was rejected, and why.',
  },
  {
    id: 'recovery' as const,
    eyebrow: 'STEP 3 · RELEASE AND TRY AGAIN',
    title: 'An expired hold frees the seat',
    description: 'Release one hold and immediately retry with a fresh request ID. Check whether the next buyer claims the same resource.',
    outcome: 'See the release and retry result, then read the run report.',
  },
];

const INITIAL_STOCK = 1000;
const INITIAL_CASH = 5000000;
const INITIAL_SEED = 1447;

const service = (
  id: string,
  name: string,
  subtitle: string,
  mode: ServiceNodeConfig['mode'],
  position: { x: number; y: number },
  latencyMs: number,
  concurrency: number,
): ServiceNodeConfig => ({
  id,
  name,
  subtitle,
  mode,
  failureRate: 0,
  latencyMs,
  concurrency,
  circuitState: 'CLOSED',
  queueBacklog: 0,
  dlqCount: 0,
  rps: 0,
  p95LatencyMs: latencyMs,
  health: 'HEALTHY',
  position,
});

const initialServices = (): ServiceNodeConfig[] => [
  service('traffic-sim', 'Traffic simulator', 'Virtual users + bot pressure', 'CORE', { x: 30, y: 180 }, 5, 64),
  service('redis-gatekeeper', 'Redis gatekeeper', 'Token bucket + atomic stock', 'CORE', { x: 300, y: 180 }, 8, 64),
  service('saga-orchestrator', 'Saga checkout', 'Reserve → pay → confirm', 'CORE', { x: 570, y: 180 }, 24, 32),
  service('postgres-ledger', 'Inventory ledger', 'ACID ownership + audit', 'CORE', { x: 840, y: 180 }, 18, 32),
  service('payment-authorizer', 'Payment authorizer', 'Sync circuit-protected step', 'SYNC', { x: 570, y: 500 }, 85, 16),
  service('ticket-notifier', 'Ticket notifier', 'Async stream consumer', 'ASYNC', { x: 840, y: 500 }, 160, 12),
];

const makeLog = (clock: number, level: SandboxLog['level'], source: string, message: string): SandboxLog => ({
  id: `${clock}-${source}-${message.slice(0, 8)}`,
  timestamp: `T+${String(Math.floor(clock / 1000)).padStart(2, '0')}s`,
  level,
  source,
  message,
});

const makeEvent = (
  clock: number,
  kind: SimulationEvent['kind'],
  title: string,
  detail: string,
  severity: SimulationEvent['severity'],
): SimulationEvent => ({
  id: `${clock}-${kind}-${title}`,
  kind,
  title,
  detail,
  timestamp: clock,
  severity,
});

const invariantFor = (state: Pick<SimulationState, 'inventory' | 'ledger' | 'ownership'>): InvariantResult => {
  const { inventory, ledger, ownership } = state;
  const inventoryBalanced = inventory.initialStock === inventory.available + inventory.reserved + inventory.sold + inventory.escrow + inventory.blocked;
  const ledgerTotal = ledger.reduce((sum, entry) => sum + (entry.direction === 'CREDIT' ? entry.amount : -entry.amount), 0);
  const ledgerBalanced = ledgerTotal === 0;
  const duplicateOwnership = ownership.some((record) => record.quantity < 0);
  const driftDetected = !inventoryBalanced || !ledgerBalanced || duplicateOwnership;
  return {
    inventoryBalanced,
    ledgerBalanced,
    duplicateOwnership,
    driftDetected,
    message: driftDetected ? 'Invariant drift detected — inspect the audit trail.' : 'Inventory and ledger invariants verified.',
  };
};

const baseLedger = (): LedgerEntry[] => [
  { id: 'seed-debit', account: 'system-reserve', direction: 'DEBIT', amount: 0, currency: 'INR', description: 'Simulation ledger opened', timestamp: 0 },
  { id: 'seed-credit', account: 'system-reserve', direction: 'CREDIT', amount: 0, currency: 'INR', description: 'Simulation ledger opened', timestamp: 0 },
];

const baseOrders = (): MarketOrder[] => [
  { id: 'bid-demo-01', side: 'BID', price: 5100, quantity: 4, remaining: 4, ownerId: 'buyer-01', createdAt: 1 },
  { id: 'bid-demo-02', side: 'BID', price: 5050, quantity: 3, remaining: 3, ownerId: 'buyer-02', createdAt: 2 },
  { id: 'ask-demo-01', side: 'ASK', price: 4950, quantity: 2, remaining: 2, ownerId: 'seller-01', createdAt: 3 },
  { id: 'ask-demo-02', side: 'ASK', price: 5000, quantity: 2, remaining: 2, ownerId: 'seller-02', createdAt: 4 },
];

const baseOwnership = (): OwnershipRecord[] => [
  { ownerId: 'seller-01', quantity: 14 },
  { ownerId: 'seller-02', quantity: 10 },
  { ownerId: 'buyer-01', quantity: 0 },
  { ownerId: 'buyer-02', quantity: 0 },
];

export const createInitialState = (): SimulationState => {
  const state = {
    services: initialServices(),
    traffic: { targetRps: 240, virtualUsers: 480, botRatio: 8, running: false },
    inventory: { resourceId: 'EVT-2026-A12', initialStock: INITIAL_STOCK, available: INITIAL_STOCK, reserved: 0, sold: 0, escrow: 0, blocked: 0, unitPrice: 5000 },
    orders: baseOrders(),
    trades: [],
    ownership: baseOwnership(),
    ledger: baseLedger(),
    events: [makeEvent(0, 'SYSTEM', 'Simulation ready', '1,000 tickets loaded. No tickets are held or sold yet.', 'SUCCESS')],
    requestTraces: [],
    logs: [makeLog(0, 'SUCCESS', 'Stock check', '1,000 tickets available · stock total verified.')],
    metrics: { requestedRps: 0, acceptedRps: 0, rejectedRps: 0, p95LatencyMs: 24, reservations: 0, completedOrders: 0, dlqMessages: 0, requestsTotal: 0, admittedTotal: 0, rejectedTotal: 0, duplicateTotal: 0, releasedTotal: 0, adminHoldSuccessTotal: 0, adminHoldFailureTotal: 0, resourceBlockedTotal: 0, stockRejectedTotal: 0 },
    invariant: { inventoryBalanced: true, ledgerBalanced: true, duplicateOwnership: false, driftDetected: false, message: 'Inventory and ledger invariants verified.' },
    phase: 'BASELINE' as const,
    scenarioStep: 0,
    isScenarioActive: false,
    adminHeldResourceIds: [],
    allResourcesBlocked: false,
    adminFeedback: null,
    processedRequestIds: [],
    clock: 0,
    soldOutAt: null,
    seed: INITIAL_SEED,
  } satisfies SimulationState;
  return state;
};

const nextSeed = (seed: number) => (Math.imul(seed, 1664525) + 1013904223) >>> 0;

const append = <T,>(items: T[], next: T, limit = 80) => [next, ...items].slice(0, limit);

const withAudit = (state: SimulationState, event: SimulationEvent, log: SandboxLog): SimulationState => ({
  ...state,
  events: append(state.events, event),
  logs: append(state.logs, log, 100),
});

const serviceHealth = (svc: ServiceNodeConfig): ServiceNodeConfig['health'] => {
  if (svc.circuitState === 'OPEN' || svc.failureRate >= 50 || svc.rps > svc.concurrency * 24) return 'FAILING';
  if (svc.failureRate > 10 || svc.queueBacklog > 10 || svc.dlqCount > 0) return 'DEGRADED';
  return 'HEALTHY';
};

export const tickSimulation = (input: SimulationState): SimulationState => {
  if (!input.traffic.running) return input;
  const clock = input.clock + 500;
  const seed = nextSeed(input.seed);
  const requested = input.traffic.targetRps;
  const botRejects = Math.round(requested * (input.traffic.botRatio / 100) * 0.45);
  const capacity = 860;
  const accepted = Math.min(Math.max(0, requested - botRejects), capacity);
  const rejected = Math.max(0, requested - accepted);
  const traceCount = requested >= 1000 ? 10 : Math.max(4, Math.min(8, Math.ceil(requested / 80)));
  const resources = [input.inventory.resourceId, input.inventory.resourceId, input.inventory.resourceId, input.inventory.resourceId, `${input.inventory.resourceId}-13`, `${input.inventory.resourceId}-B04`, `${input.inventory.resourceId}-A12`, `${input.inventory.resourceId}-C08`, `${input.inventory.resourceId}-A12`, `${input.inventory.resourceId}-B04`];
  const requestTraces: RequestTrace[] = Array.from({ length: traceCount }, (_, index) => {
    const resource = resources[index];
    const isContended = resource === input.inventory.resourceId;
    const isWinner = index === 0 || !isContended && index % 3 === 0;
    const isDuplicate = isContended && !isWinner;
    const isCapacityReject = !isWinner && !isDuplicate && rejected > 0;
    const adminBlocked = input.allResourcesBlocked || input.adminHeldResourceIds.includes(resource);
    const status: RequestTrace['status'] = adminBlocked ? 'BLOCKED' : isWinner && input.inventory.available < 1 ? 'REJECTED' : isWinner ? input.phase === 'INCIDENT' && index === 0 && seed % 4 === 0 ? 'WAITING' : 'CONFIRMED'
        : isDuplicate ? 'DUPLICATE' : isCapacityReject ? 'REJECTED' : 'RESERVED';
    const reason = status === 'BLOCKED' ? input.allResourcesBlocked ? 'Admin blocked the full stock pool' : 'Admin hold is active for this resource'
      : status === 'CONFIRMED' ? 'Reservation won · checkout completed'
      : status === 'WAITING' ? 'Payment step waiting · stock hold active'
          : status === 'DUPLICATE' ? 'Seat already held by an earlier request'
            : status === 'REJECTED' ? input.inventory.available < 1 ? 'No free tickets remain in the stock pool' : 'Admission limit reached · retry after backoff'
              : 'Request queued for stock check';
    return { id: `req-${clock}-${index + 1}`, buyer: `buyer-${String((seed + index * 17) % 999).padStart(3, '0')}`, resource, status, reason, timestamp: clock - index * 18 };
  });
  const reserveDelta = input.allResourcesBlocked ? 0 : Math.min(input.inventory.available, Math.max(0, Math.floor(accepted / 90)));
  const trafficHolds = Math.max(0, input.inventory.reserved - input.adminHeldResourceIds.length);
  const settleDelta = Math.min(trafficHolds + reserveDelta, Math.max(0, Math.floor(accepted / 150)));
  const inventory = {
    ...input.inventory,
    available: input.inventory.available - reserveDelta,
    reserved: input.inventory.reserved + reserveDelta - settleDelta,
    sold: input.inventory.sold + settleDelta,
  };
  const soldOutAt = input.soldOutAt ?? (input.inventory.available > 0 && inventory.available === 0 && inventory.sold > input.inventory.sold ? clock : null);
  const services = input.services.map((svc) => {
    if (svc.id === 'traffic-sim') return { ...svc, rps: requested, p95LatencyMs: 5, health: 'HEALTHY' as const };
    if (svc.id === 'redis-gatekeeper') return { ...svc, rps: accepted, p95LatencyMs: 8 + Math.round(rejected / 80), health: rejected > 0 ? 'DEGRADED' as const : 'HEALTHY' as const };
    if (svc.id === 'saga-orchestrator') return { ...svc, rps: Math.round(accepted * 0.72), p95LatencyMs: 28 + Math.round(rejected / 25), health: rejected > 80 ? 'DEGRADED' as const : 'HEALTHY' as const };
    if (svc.id === 'postgres-ledger') return { ...svc, rps: Math.round(accepted * 0.48), p95LatencyMs: 22 + Math.round(rejected / 35), health: rejected > 150 ? 'DEGRADED' as const : 'HEALTHY' as const };
    if (svc.mode === 'SYNC') {
      const circuitState: CircuitState = svc.failureRate >= 50 ? 'OPEN' : svc.failureRate >= 25 ? 'HALF_OPEN' : 'CLOSED';
      return { ...svc, rps: circuitState === 'OPEN' ? 0 : Math.round(accepted * 0.34), circuitState, p95LatencyMs: svc.latencyMs + Math.round((seed % 13)), health: serviceHealth({ ...svc, circuitState }) };
    }
    const incoming = Math.max(0, Math.round(accepted * 0.1));
    const capacityPerTick = Math.max(1, Math.round((svc.concurrency * 1000) / Math.max(25, svc.latencyMs)));
    const failures = Math.round((incoming * svc.failureRate) / 100);
    const completed = Math.min(incoming - failures + svc.queueBacklog, capacityPerTick);
    const queueBacklog = Math.max(0, svc.queueBacklog + incoming - failures - completed);
    const dlqCount = svc.dlqCount + Math.floor(failures * 0.35);
    return { ...svc, rps: completed, queueBacklog, dlqCount, p95LatencyMs: svc.latencyMs + queueBacklog * 2, health: serviceHealth({ ...svc, queueBacklog, dlqCount }) };
  });
  const dlqMessages = services.reduce((sum, svc) => sum + svc.dlqCount, 0);
  const metrics = {
    requestedRps: requested,
    acceptedRps: accepted,
    rejectedRps: rejected,
    p95LatencyMs: Math.max(...services.map((svc) => svc.p95LatencyMs)),
    reservations: input.metrics.reservations + reserveDelta,
    completedOrders: input.metrics.completedOrders + settleDelta,
    dlqMessages,
    requestsTotal: input.metrics.requestsTotal + Math.round(requested / 2),
    admittedTotal: input.metrics.admittedTotal + Math.round(accepted / 2),
    rejectedTotal: input.metrics.rejectedTotal + Math.max(0, Math.round(requested / 2) - Math.round(accepted / 2)),
    duplicateTotal: input.metrics.duplicateTotal + requestTraces.filter((trace) => trace.status === 'DUPLICATE').length,
    releasedTotal: input.metrics.releasedTotal,
    adminHoldSuccessTotal: input.metrics.adminHoldSuccessTotal,
    adminHoldFailureTotal: input.metrics.adminHoldFailureTotal,
    resourceBlockedTotal: input.metrics.resourceBlockedTotal + requestTraces.filter((trace) => trace.status === 'BLOCKED').length,
    stockRejectedTotal: input.metrics.stockRejectedTotal + requestTraces.filter((trace) => trace.status === 'REJECTED' && trace.reason.includes('No free tickets')).length,
  };
  let state: SimulationState = { ...input, services, inventory, metrics, requestTraces: [...requestTraces, ...input.requestTraces].slice(0, 60), clock, soldOutAt, seed };
  if (rejected > 0) {
    state = withAudit(
      state,
      makeEvent(clock, 'TRAFFIC', 'Gatekeeper applied backpressure', `${rejected} requests rejected or rate-limited before checkout.`, rejected > 200 ? 'ERROR' : 'WARN'),
      makeLog(clock, rejected > 200 ? 'ERROR' : 'WARN', 'Redis gatekeeper', `${rejected} requests rejected · capacity protected.`),
    );
  }
  if (reserveDelta > 0) {
    state = withAudit(state, makeEvent(clock, 'RESERVATION', 'Atomic reservation committed', `${reserveDelta} tickets moved from available to reserved.`, 'SUCCESS'), makeLog(clock, 'SUCCESS', 'Inventory ledger', `${reserveDelta} ticket reservations committed.`));
  }
  if (services.some((svc) => svc.circuitState === 'OPEN')) {
    state = withAudit(state, makeEvent(clock, 'FAILURE', 'Circuit protection active', 'A failing synchronous dependency is isolated from the checkout saga.', 'ERROR'), makeLog(clock, 'ERROR', 'Payment authorizer', '503 circuit OPEN · checkout protected.'));
  }
  if (dlqMessages > 0) {
    state = withAudit(state, makeEvent(clock, 'FAILURE', 'Async work moved to DLQ', `${dlqMessages} messages await replay after downstream failure.`, 'WARN'), makeLog(clock, 'WARN', 'Ticket notifier', `${dlqMessages} messages waiting in DLQ.`));
  }
  return { ...state, invariant: invariantFor(state) };
};

const matchOrders = (input: SimulationState): SimulationState => {
  const bids = input.orders.filter((order) => order.side === 'BID' && order.remaining > 0).sort((a, b) => b.price - a.price || a.createdAt - b.createdAt);
  const asks = input.orders.filter((order) => order.side === 'ASK' && order.remaining > 0).sort((a, b) => a.price - b.price || a.createdAt - b.createdAt);
  const trades = [...input.trades];
  let orders = input.orders.map((order) => ({ ...order }));
  let inventory = { ...input.inventory };
  let ownership = input.ownership.map((record) => ({ ...record }));
  let ledger = [...input.ledger];
  let clock = input.clock;
  for (const bid of bids) {
    const ask = asks.find((candidate) => candidate.remaining > 0 && candidate.price <= bid.price && candidate.ownerId !== bid.ownerId);
    if (!ask) continue;
    const quantity = Math.min(bid.remaining, ask.remaining);
    if (quantity <= 0) continue;
    const tradeId = `trade-${clock + trades.length + 1}`;
    const trade: TradeExecution = { id: tradeId, bidId: bid.id, askId: ask.id, price: ask.price, quantity, buyerId: bid.ownerId, sellerId: ask.ownerId, timestamp: clock, status: 'ESCROW' };
    trades.unshift(trade);
    orders = orders.map((order) => order.id === bid.id || order.id === ask.id ? { ...order, remaining: order.remaining - quantity } : order);
    ownership = ownership.map((record) => record.ownerId === ask.ownerId ? { ...record, quantity: record.quantity - quantity } : record);
    inventory = { ...inventory, sold: inventory.sold - quantity, escrow: inventory.escrow + quantity };
    const amount = trade.price * quantity;
    ledger = [
      { id: `${tradeId}-buyer`, tradeId, account: bid.ownerId, direction: 'DEBIT', amount, currency: 'INR', description: `Escrow for ${quantity} ticket(s)`, timestamp: clock },
      { id: `${tradeId}-seller`, tradeId, account: ask.ownerId, direction: 'CREDIT', amount, currency: 'INR', description: `Escrow for ${quantity} ticket(s)`, timestamp: clock },
      ...ledger,
    ];
    clock += 1;
  }
  if (trades.length === input.trades.length) return input;
  const state = { ...input, orders, trades: trades.slice(0, 20), inventory, ownership, ledger, clock };
  return withAudit(state, makeEvent(clock, 'LEDGER', 'Order book matched', `${trades.length - input.trades.length} trade(s) moved into escrow.`, 'SUCCESS'), makeLog(clock, 'SUCCESS', 'Exchange matcher', 'Price-time priority matched compatible orders.'));
};

export const reduceSimulation = (input: SimulationState, action: SimulationAction): SimulationState => {
  switch (action.type) {
    case 'RESET': return createInitialState();
    case 'START': return { ...input, traffic: { ...input.traffic, running: true }, isScenarioActive: true };
    case 'PAUSE': return { ...input, traffic: { ...input.traffic, running: false } };
    case 'TICK': return tickSimulation(input);
    case 'SET_STOCK': {
      const committed = input.inventory.sold + input.inventory.reserved + input.inventory.escrow + input.inventory.blocked;
      const quantity = Math.max(committed, Math.min(5000, Math.max(1, Math.floor(action.quantity))));
      const available = quantity - committed;
      const blocked = input.allResourcesBlocked ? input.inventory.blocked + available : input.inventory.blocked;
      const state = { ...input, inventory: { ...input.inventory, initialStock: quantity, available: input.allResourcesBlocked ? 0 : available, blocked } };
      return { ...state, invariant: invariantFor(state) };
    }
    case 'SET_RESOURCE_ID': {
      const resourceId = action.resourceId.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40);
      if (!resourceId || resourceId === input.inventory.resourceId) return input;
      const state = { ...input, inventory: { ...input.inventory, resourceId }, adminFeedback: { tone: 'INFO' as const, title: 'Target resource updated', detail: `Admin controls now target ${resourceId}.`, resourceId } };
      return withAudit(state, makeEvent(input.clock, 'SYSTEM', 'Target resource changed', `Admin controls now target ${resourceId}.`, 'INFO'), makeLog(input.clock, 'INFO', 'Admin controls', `Target resource changed to ${resourceId}.`));
    }
    case 'PLACE_TEST_HOLD': {
      const resourceId = action.resourceId.trim();
      const alreadyBooked = input.requestTraces.some((trace) => trace.resource === resourceId && trace.status === 'CONFIRMED');
      const alreadyHeld = input.adminHeldResourceIds.includes(resourceId);
      const reason = input.allResourcesBlocked ? 'All resources are blocked by admin.' : alreadyHeld ? 'This resource already has an admin hold.' : alreadyBooked ? 'This resource is already booked and cannot be held.' : input.inventory.available < 1 ? 'No free tickets remain in the pool.' : '';
      if (reason) {
        const failed = { ...input, metrics: { ...input.metrics, adminHoldFailureTotal: input.metrics.adminHoldFailureTotal + 1 }, adminFeedback: { tone: 'FAILURE' as const, title: 'Hold failed', detail: `${resourceId}: ${reason}`, resourceId } };
        return withAudit(failed, makeEvent(input.clock, 'FAILURE', 'Admin hold failed', `${resourceId}: ${reason}`, 'WARN'), makeLog(input.clock, 'WARN', 'Admin controls', `Hold failed for ${resourceId}: ${reason}`));
      }
      const trace: RequestTrace = { id: `admin-hold-${input.clock}-${input.metrics.adminHoldSuccessTotal + 1}`, buyer: 'admin', resource: resourceId, status: 'WAITING', reason: 'Admin hold active · reservation traffic cannot claim this resource', timestamp: input.clock };
      const state: SimulationState = { ...input, adminHeldResourceIds: [...input.adminHeldResourceIds, resourceId], inventory: { ...input.inventory, available: input.inventory.available - 1, reserved: input.inventory.reserved + 1 }, metrics: { ...input.metrics, adminHoldSuccessTotal: input.metrics.adminHoldSuccessTotal + 1 }, requestTraces: [trace, ...input.requestTraces].slice(0, 60), adminFeedback: { tone: 'SUCCESS', title: 'Resource held', detail: `${resourceId} is held by admin. Requests for it will be blocked until you release it.`, resourceId } };
      return { ...withAudit(state, makeEvent(input.clock, 'RESERVATION', 'Resource held by admin', `${resourceId} moved to held stock. Requests for this resource will be blocked until released.`, 'SUCCESS'), makeLog(input.clock, 'SUCCESS', 'Admin controls', `${resourceId} held; one unit removed from free stock.`)), invariant: invariantFor(state) };
    }
    case 'CANCEL_HOLD': {
      const heldResource = action.resourceId ?? input.adminHeldResourceIds[0];
      if (action.resourceId && !input.adminHeldResourceIds.includes(action.resourceId)) {
        const failed = { ...input, metrics: { ...input.metrics, adminHoldFailureTotal: input.metrics.adminHoldFailureTotal + 1 }, adminFeedback: { tone: 'FAILURE' as const, title: 'Release failed', detail: `${action.resourceId} has no active admin hold.` } };
        return withAudit(failed, makeEvent(input.clock, 'FAILURE', 'Hold release failed', `${action.resourceId} has no active admin hold.`, 'WARN'), makeLog(input.clock, 'WARN', 'Admin controls', `No active admin hold on ${action.resourceId}.`));
      }
      if (input.inventory.reserved < 1) return input;
      const releaseResult = input.allResourcesBlocked ? 'Hold released · resource remains blocked until the pool is reopened' : 'Admin released the hold · returned to free stock';
      const feedbackDetail = input.allResourcesBlocked ? `${heldResource ?? input.inventory.resourceId} is no longer held, but remains blocked until the pool is reopened.` : `${heldResource ?? input.inventory.resourceId} returned to free stock.`;
      const trace = input.requestTraces.find((item) => item.resource === heldResource && (item.status === 'WAITING' || item.status === 'RESERVED'));
      const requestTraces = trace ? input.requestTraces.map((item) => item.id === trace.id ? { ...item, status: 'RELEASED' as const, reason: releaseResult } : item) : [{ id: `admin-release-${input.clock}`, buyer: 'admin', resource: heldResource ?? input.inventory.resourceId, status: 'RELEASED' as const, reason: releaseResult, timestamp: input.clock }, ...input.requestTraces].slice(0, 60);
      const state = { ...input, adminHeldResourceIds: heldResource ? input.adminHeldResourceIds.filter((id) => id !== heldResource) : input.adminHeldResourceIds, inventory: { ...input.inventory, reserved: input.inventory.reserved - 1, available: input.allResourcesBlocked ? input.inventory.available : input.inventory.available + 1, blocked: input.allResourcesBlocked ? input.inventory.blocked + 1 : input.inventory.blocked }, requestTraces, adminFeedback: { tone: 'SUCCESS' as const, title: 'Hold released', detail: feedbackDetail, resourceId: heldResource } };
      const released = { ...state, metrics: { ...state.metrics, releasedTotal: state.metrics.releasedTotal + 1 } };
      return { ...withAudit(released, makeEvent(input.clock, 'RECOVERY', 'Hold released', feedbackDetail, 'SUCCESS'), makeLog(input.clock, 'SUCCESS', 'Admin controls', `Hold released for ${heldResource ?? input.inventory.resourceId}.`)), invariant: invariantFor(released) };
    }
    case 'BLOCK_ALL_RESOURCES': {
      if (input.allResourcesBlocked) return input;
      const state = { ...input, allResourcesBlocked: true, inventory: { ...input.inventory, available: 0, blocked: input.inventory.blocked + input.inventory.available }, adminFeedback: { tone: 'INFO' as const, title: 'Resource pool blocked', detail: 'All free tickets moved to blocked stock. Existing holds remain held.' } };
      return { ...withAudit(state, makeEvent(input.clock, 'FAILURE', 'All resources blocked', `${state.inventory.blocked} units removed from sale. Incoming reservation attempts will be denied.`, 'WARN'), makeLog(input.clock, 'WARN', 'Admin controls', 'All free resources blocked from reservation.')), invariant: invariantFor(state) };
    }
    case 'UNBLOCK_ALL_RESOURCES': {
      if (!input.allResourcesBlocked) return input;
      const state = { ...input, allResourcesBlocked: false, inventory: { ...input.inventory, available: input.inventory.available + input.inventory.blocked, blocked: 0 }, adminFeedback: { tone: 'SUCCESS' as const, title: 'Resource pool reopened', detail: `${input.inventory.blocked} blocked tickets returned to free stock.` } };
      return { ...withAudit(state, makeEvent(input.clock, 'RECOVERY', 'Resource pool unblocked', `${state.inventory.available} units returned to sale.`, 'SUCCESS'), makeLog(input.clock, 'SUCCESS', 'Admin controls', 'Resource pool reopened.')), invariant: invariantFor(state) };
    }
    case 'END_RUN': return { ...input, traffic: { ...input.traffic, running: false }, phase: 'COMPLETE' };
    case 'RESERVE_REQUEST': {
      if (input.processedRequestIds.includes(action.requestId)) return input;
      const quantity = Math.max(1, Math.floor(action.quantity));
      if (input.allResourcesBlocked) return withAudit(input, makeEvent(input.clock, 'FAILURE', 'Retry denied', `Request ${action.requestId} reached the stock pool while all resources were blocked.`, 'WARN'), makeLog(input.clock, 'WARN', 'Redis stock', `Request ${action.requestId} denied by the admin block.`));
      if (quantity > input.inventory.available) {
        return withAudit(input, makeEvent(input.clock, 'RESERVATION', 'Reservation rejected', `Request ${action.requestId} exceeded available stock.`, 'WARN'), makeLog(input.clock, 'WARN', 'Redis gatekeeper', `Request ${action.requestId} rejected · insufficient stock.`));
      }
      const state = { ...input, processedRequestIds: [...input.processedRequestIds, action.requestId], inventory: { ...input.inventory, available: input.inventory.available - quantity, reserved: input.inventory.reserved + quantity }, metrics: { ...input.metrics, reservations: input.metrics.reservations + quantity } };
      return { ...withAudit(state, makeEvent(input.clock, 'RESERVATION', 'Reservation accepted once', `${quantity} ticket(s) reserved for request ${action.requestId}.`, 'SUCCESS'), makeLog(input.clock, 'SUCCESS', 'Redis gatekeeper', `Request ${action.requestId} reserved atomically.`)), invariant: invariantFor(state) };
    }
    case 'SET_TRAFFIC': return { ...input, traffic: { ...input.traffic, ...action.patch } };
    case 'SET_SERVICE': return { ...input, services: input.services.map((svc) => svc.id === action.id ? { ...svc, ...action.patch } : svc) };
    case 'INJECT_FAILURE': return withAudit({ ...input, services: input.services.map((svc) => svc.id === action.id ? { ...svc, failureRate: action.failureRate, latencyMs: action.latencyMs } : svc) }, makeEvent(input.clock, 'FAILURE', 'Failure injected', `${action.id} configured at ${action.failureRate}% failure and ${action.latencyMs}ms latency.`, 'WARN'), makeLog(input.clock, 'WARN', 'Chaos controls', `Injected failure into ${action.id}.`));
    case 'REPLAY_DLQ': return withAudit({ ...input, services: input.services.map((svc) => svc.id === action.id ? { ...svc, queueBacklog: svc.queueBacklog + svc.dlqCount, dlqCount: 0 } : svc) }, makeEvent(input.clock, 'RECOVERY', 'DLQ replay started', 'Failed messages returned to the async stream for another attempt.', 'SUCCESS'), makeLog(input.clock, 'SUCCESS', 'Recovery worker', `Replayed DLQ for ${action.id}.`));
    case 'ADVANCE_SCENARIO': {
      const next = Math.min(2, input.scenarioStep + 1);
      if (next === input.scenarioStep) return input;
      const incident = next === 1;
      let state: SimulationState = { ...input, scenarioStep: next, phase: incident ? 'INCIDENT' : 'RECOVERY', isScenarioActive: true, traffic: { ...input.traffic, running: incident || input.traffic.running } };
      state = {
        ...state,
        traffic: incident ? { ...state.traffic, targetRps: 1900, virtualUsers: 3600, botRatio: 42 } : { ...state.traffic, targetRps: 300, virtualUsers: 600, botRatio: 6 },
        services: state.services.map((svc) => svc.id === 'payment-authorizer' ? { ...svc, failureRate: incident ? 72 : 0, latencyMs: incident ? 2200 : 85 } : svc),
      };
      return withAudit(state, makeEvent(input.clock, incident ? 'FAILURE' : 'RECOVERY', incident ? 'Flash-sale pressure enabled' : 'Recovery step opened', incident ? 'The incident now exercises request limits and resource contention.' : 'Choose an available ticket, hold it, then release and retry it with a fresh request ID.', incident ? 'WARN' : 'INFO'), makeLog(input.clock, 'INFO', 'Scenario runner', incident ? 'Step 2: flash-sale spike enabled.' : 'Step 3: recovery controls opened.'));
    }
    case 'SET_SCENARIO_STEP': {
      const step = Math.max(0, Math.min(2, Math.floor(action.step)));
      if (step === input.scenarioStep) return input;
      const phase = step === 0 ? 'BASELINE' : step === 1 ? 'INCIDENT' : 'RECOVERY';
      const traffic = step === 1
        ? { ...input.traffic, targetRps: 1900, virtualUsers: 3600, botRatio: 42, running: true }
        : step === 0
          ? { ...input.traffic, targetRps: 240, virtualUsers: 480, botRatio: 8, running: false }
          : input.traffic;
      const services = input.services.map((svc) => svc.id === 'payment-authorizer'
        ? { ...svc, failureRate: step === 1 ? 72 : 0, latencyMs: step === 1 ? 2200 : 85 }
        : svc);
      return withAudit({ ...input, scenarioStep: step, phase, traffic, services, isScenarioActive: step > 0 }, makeEvent(input.clock, 'SYSTEM', `Step ${step + 1} selected`, step === 0 ? 'Configure stock and watch normal requests.' : step === 1 ? 'Traffic spike selected. Watch ticket and request totals change.' : 'Recovery selected. Choose an available resource, hold it, then release and retry.', 'INFO'), makeLog(input.clock, 'INFO', 'Scenario runner', `Step ${step + 1} selected.`));
    }
    case 'RELEASE_AND_RETRY': {
      const resourceId = action.resourceId.trim();
      if (!input.adminHeldResourceIds.includes(resourceId)) return input;
      let state = reduceSimulation(input, { type: 'CANCEL_HOLD', resourceId });
      const retryId = `retry-${state.clock}-${state.metrics.requestsTotal + 1}`;
      const canRetry = !state.allResourcesBlocked && state.inventory.available > 0;
      const status: RequestTrace['status'] = canRetry ? 'RESERVED' : state.allResourcesBlocked ? 'BLOCKED' : 'REJECTED';
      const reason = canRetry ? 'Admin hold released; a fresh request ID claimed the returned ticket.' : state.allResourcesBlocked ? 'Retry stopped because the full stock pool is blocked.' : 'Retry stopped because no free ticket remains.';
      if (canRetry) {
        state = { ...state, inventory: { ...state.inventory, available: state.inventory.available - 1, reserved: state.inventory.reserved + 1 }, processedRequestIds: [...state.processedRequestIds, retryId], metrics: { ...state.metrics, requestsTotal: state.metrics.requestsTotal + 1, admittedTotal: state.metrics.admittedTotal + 1, reservations: state.metrics.reservations + 1 } };
      }
      const retryTrace: RequestTrace = { id: retryId, buyer: `buyer-retry-${state.metrics.releasedTotal}`, resource: resourceId, status, reason, timestamp: state.clock };
      const metrics = { ...state.metrics, requestsTotal: canRetry ? state.metrics.requestsTotal : state.metrics.requestsTotal + 1, admittedTotal: canRetry ? state.metrics.admittedTotal : state.metrics.admittedTotal + 1, resourceBlockedTotal: state.metrics.resourceBlockedTotal + (status === 'BLOCKED' ? 1 : 0), stockRejectedTotal: state.metrics.stockRejectedTotal + (status === 'REJECTED' ? 1 : 0) };
      state = { ...state, metrics, requestTraces: [retryTrace, ...state.requestTraces].slice(0, 60), adminFeedback: { tone: canRetry ? 'SUCCESS' : 'FAILURE', title: canRetry ? 'Released ticket claimed' : 'Retry could not claim ticket', detail: `${resourceId}: ${reason}`, resourceId } };
      return { ...withAudit(state, makeEvent(state.clock, canRetry ? 'RECOVERY' : 'FAILURE', canRetry ? 'Buyer claimed released ticket' : 'Retry could not claim ticket', reason, canRetry ? 'SUCCESS' : 'WARN'), makeLog(state.clock, canRetry ? 'SUCCESS' : 'WARN', 'Recovery test', `${retryId}: ${reason}`)), invariant: invariantFor(state) };
    }
    case 'PLACE_ORDER': {
      const quantity = Math.max(1, Math.floor(action.quantity));
      const order: MarketOrder = { id: `${action.side.toLowerCase()}-${input.clock}-${input.orders.length + 1}`, side: action.side, price: Math.max(1, Math.floor(action.price)), quantity, remaining: quantity, ownerId: action.ownerId || 'demo-user', createdAt: input.clock };
      return withAudit({ ...input, orders: [order, ...input.orders] }, makeEvent(input.clock, 'LEDGER', `${action.side === 'BID' ? 'Bid' : 'Ask'} placed`, `${quantity} ticket(s) at ₹${order.price.toLocaleString('en-IN')} by ${order.ownerId}.`, 'INFO'), makeLog(input.clock, 'INFO', 'Exchange UI', `${action.side} placed for ${quantity} ticket(s).`));
    }
    case 'CANCEL_ORDER': return { ...input, orders: input.orders.map((order) => order.id === action.id ? { ...order, remaining: 0 } : order) };
    case 'MATCH_ORDERS': {
      const state = matchOrders(input);
      return { ...state, invariant: invariantFor(state) };
    }
    case 'SETTLE_TRADE': {
      const target = input.trades.find((trade) => trade.id === action.id && trade.status === 'ESCROW');
      if (!target) return input;
      const inventory = { ...input.inventory, escrow: input.inventory.escrow - target.quantity, sold: input.inventory.sold + target.quantity };
      const ownership = input.ownership.map((record) => record.ownerId === target.buyerId ? { ...record, quantity: record.quantity + target.quantity } : record);
      const state = { ...input, inventory, ownership, trades: input.trades.map((trade) => trade.id === target.id ? { ...trade, status: 'SETTLED' as const } : trade) };
      return { ...withAudit(state, makeEvent(input.clock, 'LEDGER', 'Trade settled', `${target.quantity} ticket(s) transferred to ${target.buyerId}.`, 'SUCCESS'), makeLog(input.clock, 'SUCCESS', 'Settlement ledger', `Trade ${target.id} settled.`)), invariant: invariantFor(state) };
    }
    default: return input;
  }
};

export function useSandboxEngine() {
  const [state, dispatch] = useReducer(reduceSimulation, undefined, createInitialState);

  useEffect(() => {
    if (!state.traffic.running) return undefined;
    const timer = window.setInterval(() => dispatch({ type: 'TICK' }), 500);
    return () => window.clearInterval(timer);
  }, [state.traffic.running]);

  const startScenario = useCallback(() => dispatch({ type: 'START' }), []);
  const pauseSimulation = useCallback(() => dispatch({ type: 'PAUSE' }), []);
  const resetSimulation = useCallback(() => dispatch({ type: 'RESET' }), []);
  const advanceStep = useCallback(() => dispatch({ type: 'ADVANCE_SCENARIO' }), []);
  const setScenarioStep = useCallback((step: number) => dispatch({ type: 'SET_SCENARIO_STEP', step }), []);
  const releaseAndRetry = useCallback((resourceId: string) => dispatch({ type: 'RELEASE_AND_RETRY', resourceId }), []);
  const setTrafficConfig = useCallback((patch: Partial<SimulationState['traffic']>) => dispatch({ type: 'SET_TRAFFIC', patch }), []);
  const setService = useCallback((id: string, patch: Partial<ServiceNodeConfig>) => dispatch({ type: 'SET_SERVICE', id, patch }), []);
  const injectFailure = useCallback((id: string, failureRate: number, latencyMs: number) => dispatch({ type: 'INJECT_FAILURE', id, failureRate, latencyMs }), []);
  const replayDlq = useCallback((id: string) => dispatch({ type: 'REPLAY_DLQ', id }), []);
  const setStock = useCallback((quantity: number) => dispatch({ type: 'SET_STOCK', quantity }), []);
  const setResourceId = useCallback((resourceId: string) => dispatch({ type: 'SET_RESOURCE_ID', resourceId }), []);
  const placeTestHold = useCallback((resourceId: string) => dispatch({ type: 'PLACE_TEST_HOLD', resourceId }), []);
  const cancelHold = useCallback((resourceId: string) => dispatch({ type: 'CANCEL_HOLD', resourceId }), []);
  const blockAllResources = useCallback(() => dispatch({ type: 'BLOCK_ALL_RESOURCES' }), []);
  const unblockAllResources = useCallback(() => dispatch({ type: 'UNBLOCK_ALL_RESOURCES' }), []);
  const endRun = useCallback(() => dispatch({ type: 'END_RUN' }), []);
  const placeOrder = useCallback((side: 'BID' | 'ASK', price: number, quantity: number, ownerId: string) => dispatch({ type: 'PLACE_ORDER', side, price, quantity, ownerId }), []);
  const cancelOrder = useCallback((id: string) => dispatch({ type: 'CANCEL_ORDER', id }), []);
  const matchOrders = useCallback(() => dispatch({ type: 'MATCH_ORDERS' }), []);
  const settleTrade = useCallback((id: string) => dispatch({ type: 'SETTLE_TRADE', id }), []);

  const derived = useMemo(() => ({
    bids: state.orders.filter((order) => order.side === 'BID' && order.remaining > 0),
    asks: state.orders.filter((order) => order.side === 'ASK' && order.remaining > 0),
    totalDlq: state.services.reduce((sum, svc) => sum + svc.dlqCount, 0),
  }), [state.orders, state.services]);

  return { state, ...derived, startScenario, pauseSimulation, resetSimulation, advanceStep, setScenarioStep, releaseAndRetry, setTrafficConfig, setService, injectFailure, replayDlq, setStock, setResourceId, placeTestHold, cancelHold, blockAllResources, unblockAllResources, endRun, placeOrder, cancelOrder, matchOrders, settleTrade, dispatch };
}
