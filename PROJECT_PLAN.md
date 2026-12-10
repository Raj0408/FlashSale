# FlashSale Systems Lab — Project Plan

## Objective

Build a runnable ticket reservation backend that can be exercised under repeatable load. Go is the primary implementation; Spring Boot implements the same reservation API as a comparison. The UI should help a reviewer understand contention, request outcomes, and inventory correctness, then show benchmark evidence once real services are connected.

## Accepted UI baseline

The UI at commit `24b031f` is accepted for now. Further visual changes are deferred. Backend integration may add authentication, access status, live data, saved reports, and local setup instructions.

The implementation design is in [BACKEND_PLAN.md](BACKEND_PLAN.md). Progress, dependencies, completion evidence, and review questions are tracked in [BACKEND_TASKS.md](BACKEND_TASKS.md). Backend implementation has not started.

- Rework the simulation lab so the first screen explains the experiment: buyers compete for limited tickets, one request gets a reservation, duplicate or over-capacity requests do not, and an expired hold becomes available again.
- Provide clear steps: **Watch normal traffic → Make buyers compete → Release a hold and retry**.
- Put traffic controls beside the experiment and show a request sample with request ID, buyer, ticket, status, and outcome reason.
- Keep simulated rows, counters, events, and topology values visibly labeled. The current UI is not connected to a backend and does not measure throughput.
- Let the reviewer edit starting stock, place or cancel an admin hold, change traffic during a run, and finish early to get a report.
- Explain the admission counters in the UI: offered requests, admitted requests after the simulated filter/capacity gate, and requests turned away at that gate. Keep trace-row counts explicitly identified as a sample.
- Make the final report state the run duration, request totals, admitted/rejected totals, sampled contention examples, cancelled holds, and the stock reconciliation: free + held + sold + escrow + admin-blocked = starting stock.
- Keep terms plain in the reviewer-facing shell. Prefer “reservation flow,” “failed-message queue,” and “stock check” where those are clearer than internal architecture labels.
- Make admin holds target a named resource, show success or failure, prevent repeated holds on the same active resource, and distinguish held, booked, and available resources. Add a whole-pool block/unblock control.
- Make recovery visibly release one held resource and retry it with a fresh request ID. Show the current event and let reviewers expand a scrollable request history.
- Make each scenario step clickable. Step 3 opens a resource picker; if the reviewer has no admin hold yet, let them choose a free resource, hold it, then release and retry it as separate actions.
- Keep live available, held, booked, and blocked stock counts beside the traffic slider so the inventory effect is visible while load runs.
- In the run report, show pool-level tickets booked, whether and when stock ran out, sampled failures by resource ID, duplicate attempts, and admin-blocked examples. Label the resource table as a latest-60 request sample so it is not mistaken for a full backend audit.
- Include simulated response time and failure details in the run report, plus side-by-side Go/Spring measurement fields marked **not measured** until real API load tests are connected.

## Backend milestone

- Implement matching `POST /reservations` contracts in Go and Spring Boot, including request idempotency, bounded stock, and explicit errors.
- Use Postgres as the authority for reservations, ticket ownership, and durable idempotency records. Redis provides admission control and read caching; it cannot independently authorize ownership. This supersedes the earlier Redis-first reservation direction.
- Run both services against equivalent configurations and isolated/reset data. Capture workload settings, throughput, latency percentiles, errors, and inventory reconciliation.
- Use actual request IDs and reservation events to power the UI trace; replace simulated telemetry with run-attributed backend measurements.
- Require explicit owner approval for time-limited hosted execution. Keep previous measured reports public and provide a complete local Docker setup without hosted access requirements.
- Use only a provider-enforced no-charge allowance for hosted execution; disable live access when that allowance ends and retain static reports and local setup instructions.

## Interview proof and counter-questions

Be ready to explain:

- How concurrent requests reserve stock without overselling, and what atomic operation enforces that.
- What an idempotency key protects against and how retries return the original result.
- What happens if Postgres commits a hold but the response is lost, or if Redis restarts before a retry.
- How holds expire, how inventory is released, and how duplicate or delayed events are handled.
- Which load profile, machine, service limits, and data shape produced each benchmark; where the bottleneck appeared.
- Why Go and Spring Boot results are comparable, and what the test does not establish about production capacity.

## Acceptance criteria

- A reviewer can increase request load and immediately see multiple buyers contend for the same ticket, plus confirmed, duplicate, waiting, rejected, and released outcomes.
- The displayed inventory remains internally consistent as requests reserve, confirm, and release stock.
- Both backend implementations pass the same concurrency and idempotency contract tests before performance comparison.
- Benchmark results are reproducible, attributed to the run configuration, and presented as measured results rather than universal capacity claims.
- UI simulation data is never presented as live backend telemetry.
