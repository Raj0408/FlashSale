import { equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialState, reduceSimulation, tickSimulation } from '../src/simulation/useSandboxEngine';

test('initial state satisfies inventory and ledger invariants', () => {
  const state = createInitialState();
  equal(state.invariant.driftDetected, false);
  equal(state.inventory.initialStock, state.inventory.available + state.inventory.reserved + state.inventory.sold + state.inventory.escrow);
});

test('duplicate reservation requests are idempotent', () => {
  const initial = createInitialState();
  const reservedOnce = reduceSimulation(initial, { type: 'RESERVE_REQUEST', requestId: 'checkout-001', quantity: 3 });
  const reservedTwice = reduceSimulation(reservedOnce, { type: 'RESERVE_REQUEST', requestId: 'checkout-001', quantity: 3 });
  equal(reservedTwice.inventory.reserved, reservedOnce.inventory.reserved);
  equal(reservedTwice.inventory.available, reservedOnce.inventory.available);
  equal(reservedTwice.metrics.reservations, reservedOnce.metrics.reservations);
  equal(reservedTwice.invariant.driftDetected, false);
});

test('traffic ticks preserve the conservation invariant under load', () => {
  let state = reduceSimulation(createInitialState(), { type: 'START' });
  state = reduceSimulation(state, { type: 'SET_TRAFFIC', patch: { targetRps: 1900, botRatio: 42 } });
  for (let index = 0; index < 24; index += 1) state = tickSimulation(state);
  ok(state.metrics.rejectedRps > 0);
  equal(state.invariant.driftDetected, false);
  equal(state.inventory.initialStock, state.inventory.available + state.inventory.reserved + state.inventory.sold + state.inventory.escrow);
});

test('price-time matching moves compatible orders into escrow', () => {
  let state = createInitialState();
  state = reduceSimulation(state, { type: 'MATCH_ORDERS' });
  ok(state.trades.length > 0);
  equal(state.trades[0].status, 'ESCROW');
  ok(state.inventory.escrow > 0);
  equal(state.invariant.driftDetected, false);
});

test('settlement returns escrow to sold ownership without drift', () => {
  let state = reduceSimulation(createInitialState(), { type: 'MATCH_ORDERS' });
  const trades = [...state.trades];
  const trade = trades[0];
  for (const matchedTrade of trades) state = reduceSimulation(state, { type: 'SETTLE_TRADE', id: matchedTrade.id });
  equal(state.trades.every((matchedTrade) => matchedTrade.status === 'SETTLED'), true);
  equal(state.inventory.escrow, 0);
  equal(state.invariant.driftDetected, false);
  ok(state.ownership.find((record) => record.ownerId === trade.buyerId)?.quantity);
});

test('scenario acts move from baseline to incident to recovery', () => {
  let state = createInitialState();
  state = reduceSimulation(state, { type: 'ADVANCE_SCENARIO' });
  equal(state.phase, 'INCIDENT');
  equal(state.traffic.targetRps, 1900);
  state = reduceSimulation(state, { type: 'ADVANCE_SCENARIO' });
  equal(state.phase, 'RECOVERY');
  equal(state.traffic.targetRps, 300);
});
