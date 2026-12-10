# Backend implementation checklist

Design: [BACKEND_PLAN.md](BACKEND_PLAN.md). UI baseline: `24b031f`.

Status: planning documents saved; all implementation tasks below remain open.

Work one milestone at a time. Mark a checkbox only after its acceptance evidence exists. Add the implementation commit and relevant test/report links beneath each milestone. Codex implements; the user reviews behavior and explains the failure cases before moving on.

## M1 — Go/Postgres: one ticket and competing buyers

Dependencies: none. Start here.

- [ ] B01: Define the shared reservation API contract, statuses, error reasons, and idempotency behavior.
- [ ] B02: Create the Go application skeleton with configuration, health/readiness endpoints, structured logs, and graceful shutdown.
- [ ] B03: Add versioned migrations and deterministic seed data for experiments, actors, tickets, reservations, and idempotency records; enforce current ownership in the database.
- [ ] B04: Implement one-ticket reservation with a short row-lock transaction and an atomically stored idempotency result.
- [ ] B05: Implement reservation lookup; distinguish original operation results from current reservation status.
- [ ] B06: Add meaningful Postgres integration tests for competing buyers, concurrent same-key requests, changed payloads, and retry after a committed response is lost.

Done when: many buyers competing for A12 produce one active hold; retries return the original reservation ID; other buyers receive a conflict. The result survives application restart and does not depend on Redis.

Review: Why does a process-local mutex fail across instances? Which database constraint protects ownership? Why is a lost HTTP response not evidence that the transaction failed?

Evidence: pending.

## M2 — Confirmation, release, expiry, and reconciliation

Dependencies: M1.

- [ ] B07: Implement confirmation, cancellation, actor checks, and database-time expiry validation.
- [ ] B08: Implement bounded, restart-safe expiry processing that cannot release newer or confirmed reservations.
- [ ] B09: Implement run-scoped admin holds, release, pool block/unblock, and inventory reconciliation from actual ticket rows.
- [ ] B10: Test confirm-versus-expiry and cancel-versus-confirm races, delayed workers, repeated controls, exhaustion, and ownership after restart.

Done when: expired holds cannot confirm even with a stopped worker; confirmed bookings are never freed by cleanup; every tested transition reconciles all tickets.

Review: What ends a database lock versus a checkout hold? What happens if the expiry worker is ten minutes late?

Evidence: pending.

## M3 — Bounded admission and dependency failures

Dependencies: M2.

- [ ] B11: Add Redis admission controls and read caching without making Redis authoritative for ticket ownership.
- [ ] B12: Set bounded connection pools, in-flight request limits, timeouts, retry behavior, and explicit overload responses.
- [ ] B13: Exercise Redis restart/unavailability, Postgres unavailability, worker restart, and lost-response retries; verify no false success or duplicated ownership.
- [ ] B14: Measure a baseline under controlled load and document the first bottleneck and resource limits.

Done when: excess work is rejected predictably, failures have distinct reasons, and committed reservations remain explainable after recovery.

Review: Which operations can continue if Redis fails? What protects correctness if an availability cache is stale?

Evidence: pending.

## M4 — Local Docker lab and measured reports

Dependencies: M3.

- [ ] B15: Package UI, Go, migrations, seed data, Redis and Postgres with readiness checks and localhost-safe defaults.
- [ ] B16: Add an explicitly local identity mode; reject that mode in hosted configuration and prevent local clients from calling hosted APIs.
- [ ] B17: Implement bounded experiment execution, durable run status, stop/cleanup, and batched live telemetry; connect actual backend data to the UI.
- [ ] B18: Persist actual request/latency/failure totals, bounded request samples, interventions, environment metadata, completion reason and reconciliation reports.
- [ ] B19: Add load-generator scripts, local report export, and start/stop/log/reset instructions; publish pinned AMD64/ARM64 release images and source-build instructions.
- [ ] B20: Verify a clean local setup without GitHub/cloud credentials, and verify incomplete runs produce honest reports.

Done when: another developer can run the lab with `docker compose up -d`, observe real reservations, and export a report without hosted services.

Review: Which counters describe actual attempts versus sampled rows? Can a passing inventory sum alone prove no duplicate ownership?

Evidence: pending.

## M5 — Spring implementation and fair comparison

Dependencies: M4; use the same contract established in M1.

- [ ] B21: Implement the Spring Boot reservation lifecycle and idempotency rules against the shared contract.
- [ ] B22: Run the same behavioral/concurrency acceptance suite against Go and Spring.
- [ ] B23: Add optional Spring and benchmark Compose profiles with sequential runs, equivalent limits, isolated data, defined warm-up, and measured generator capacity.
- [ ] B24: Publish owner-reviewed comparison reports including commit, versions, environment, limits, workload, latency distributions, rejection reasons and reconciliation.

Done when: both implementations pass the same correctness tests and comparison results can be reproduced with documented commands. No unqualified claim that one language is universally faster.

Review: What is being compared: language, framework, connection settings, or hardware? How can the load generator become the bottleneck?

Evidence: pending.

## M6 — Static evidence and approved hosted sessions

Dependencies: M4 for telemetry/reports; M5 for publishing comparison evidence.

- [ ] B25: Export immutable static reports and a cached report index; distinguish previous measured runs from new execution and simulation.
- [ ] B26: Add GitHub OAuth, server-side 90-day eligibility, secure sessions, CSRF checks, and stable owner/user identity.
- [ ] B27: Add access requests and owner-only list/approve/reject/revoke CLI commands; requesting access must not start compute or send messages.
- [ ] B28: Implement atomic grant activation, chosen session duration, activation deadline, remaining-run limits, and visible expiry status.
- [ ] B29: Implement durable global quotas, bounded queueing, worker leases, shared approved observers, and run-owner-only controls.
- [ ] B30: Stop execution on expiry/revocation, enforce hosting expiry, and record cleanup/completion reasons.
- [ ] B31: Test concurrent quota admission, multiple tabs, stale cached permissions, unapproved access, expired queued work, revocation during execution, and restart behavior.

Done when: only explicitly approved sessions can execute; no cached state, extra tab, second process, or restart bypasses the limits in BACKEND_PLAN.md. Public report reads require no backend call.

Review: Why doesn't GitHub account age prevent abuse? Which transaction prevents two concurrent run requests from consuming the same final allowance?

Evidence: pending.

## M7 — No-charge deployment and graceful closure

Dependencies: M6; M5 before claiming published Go/Spring evidence.

- [ ] B32: Verify provider-enforced no-charge eligibility and service restrictions. If unavailable, retain static/local delivery without provisioning usage-billed services.
- [ ] B33: Prepare isolated deployment configuration, HTTPS, secret handling, private databases, bounded logs/retention, and resource-health checks.
- [ ] B34: Measure memory/CPU behavior on the candidate host and lower public work ceilings if necessary.
- [ ] B35: Configure owner kill switch, hosting expiry, report export, and disabling live sessions before the allowance ends.
- [ ] B36: Verify expired hosting preserves static reports and local setup instructions; record deploy/rollback/closure procedures and update the README's claims to match evidence.

Done when: hosted access operates inside a verified no-charge provider boundary, has no automatic paid upgrade, and closes safely without losing published evidence.

Review: Why are application quotas different from a billing guarantee? What remains usable after hosted execution stops?

Evidence: pending.
