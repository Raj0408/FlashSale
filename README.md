# FlashSale Systems Lab

FlashSale Systems Lab is a resume-grade interactive case study for designing a high-concurrency ticket drop. It models the parts that become difficult under pressure: admission control, atomic reservation, saga-style checkout, circuit protection, asynchronous recovery, inventory conservation, and a bounded secondary market.

## What the demo proves

- A flash-sale spike can be applied without allowing inventory drift.
- Duplicate reservation requests are idempotent.
- Backpressure and circuit breakers contain downstream failures.
- Async failures move to a DLQ and can be replayed during recovery.
- A price-time order book can match, escrow, and settle tickets without duplicating ownership.

The UI is intentionally labeled as a deterministic simulation. The Docker Compose file documents the production-shaped Redis/Postgres boundary, but the first deliverable does not claim to be connected to live infrastructure.

## Run locally

```bash
cd frontend
npm install
npm run dev
```

Build and verify:

```bash
npm run build
npm test
```

## Reviewer path

1. Read the short architecture overview.
2. Select **Run the incident**.
3. Run the baseline, advance to the flash-sale spike, and inspect the gatekeeper/payment nodes.
4. Advance to recovery, replay a DLQ when present, and watch the audit stream.
5. Open the exchange tab, match seeded orders, and settle the trade.
6. Confirm the inventory invariant remains at `0 drift`.

## Production evolution

The simulation is structured around pure state transitions so a production version could replace the local clock with Redis streams, a real reservation API, Postgres transactions, and an event-driven settlement worker without changing the reviewer-facing story.
