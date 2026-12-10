# Backend plan

Status: agreed direction, saved 2026-12-11. Backend implementation has not started.

UI baseline: `24b031f`. Implementation progress: [BACKEND_TASKS.md](BACKEND_TASKS.md).

## Objective and boundaries

Build a real ticket reservation service whose concurrency, retries, expiry, and recovery can be demonstrated with reproducible evidence. Go is primary; Spring Boot implements the same contract for comparison. Capacity claims must identify workload, environment, and observed limits.

The public site provides the case study, previous measured reports, and Docker instructions. Hosted execution requires explicit owner approval and an expiring session. GitHub login alone never authorizes execution. The full local lab works without hosted access or GitHub credentials.

Defer the exchange, real payments, Kubernetes, and extra microservices until the reservation flow is proven. A confirmation endpoint models checkout completion; it does not claim payment processing. Existing simulated exchange state is outside the first backend milestone.

## Architecture

| Component | Responsibility |
| --- | --- |
| Go application | HTTP API, authentication, access coordination, bounded experiment execution, recovery workers |
| Postgres | Authoritative ticket ownership, reservations, idempotency, grants, quotas, run metadata, durable audit |
| Redis | Admission limits and short-lived read caches; never authoritative for ownership |
| Spring Boot | Separate Java reservation implementation using the same API contract and correctness rules |
| Static frontend and reports | Public browsing without application/database calls |
| Docker Compose | Reproducible local services and optional comparison/load-generator profiles |

Keep Go as one modular deployable application initially. Keep database ports internal in release deployments and expose only the application through HTTPS. Supply secrets outside Git. Pin application images and dependencies in the implementation release.

## Reservation rules

- Start with one specific ticket per reservation. Each ticket belongs to an experiment and has a stable ID. States are available, held, confirmed, and admin-blocked.
- A short Postgres transaction locks the ticket row, checks availability, creates the reservation, and records its idempotency result. Database constraints enforce one current holder/owner per ticket. Process-local mutexes are insufficient across Go/Spring instances.
- Database row locks last for the transaction. A checkout hold is stored business state with an expiry, not a long-running database transaction. Start with a configurable 60-second hold in the local lab.
- Scope idempotency keys to run, actor, and operation. Store the canonical request fingerprint and original result in Postgres in the same transaction as the reservation. Concurrent requests with the same key produce one committed operation. A changed payload with the same key is rejected.
- A successful retry returns the original reservation ID and expiry, not an already-booked error. A hold is not a confirmed booking. A separate read returns current reservation status if the original result has since become historical.
- Confirm only the correct actor's current, unexpired hold. Check the deadline using database time after acquiring the relevant lock. A delayed expiry worker cannot extend the deadline.
- Confirmation, cancellation, and expiry serialize against the same reservation/ticket state. Recovery workers only release matching expired holds; they cannot release a newer hold or a confirmed booking.
- Run-scoped admin controls may hold/release available resources and block the remaining stock. Blocking prevents new holds; existing holds retain their lifecycle. Confirmed ownership cannot be overwritten.
- Reconcile actual ticket rows: total = available + held + confirmed + admin-blocked. Do not infer ownership from UI samples or aggregate counters alone.
- Postgres failures must not report reservation success. Redis failures suspend new hosted experiments; Postgres remains the authority for existing reservations and recovery.

First proof: A reserves A12, the response is lost, Redis restarts, and A retries the same key while B requests A12. A receives the original successful hold; B receives a resource-conflict response while that hold is valid. Postgres supplies both answers.

## Interfaces and real reports

Define shared OpenAPI contracts before implementing reservation handlers. Interfaces cover authentication/eligibility, access requests/session status, run creation/status/stop/report, reservation create/read/confirm/cancel, run-scoped controls, and server-sent events.

Use explicit machine-readable reasons for ticket conflicts, expired holds, invalid idempotency reuse, admission limits, unavailable dependencies, denied access, and exhausted quotas. A run request reports queued, running, denied, or previous-report availability; a saved report is never described as a new execution.

Reports record implementation, source commit, image/tool versions, machine and resource limits, workload, warm-up, stock, duration, interventions, and completion reason. Count actual attempts, successes, business rejections, throttling, timeouts, and server errors. Measure latency instead of estimating it from request rate. Preserve complete totals even when only a bounded request sample is displayed.

Publish owner-selected completed reports as immutable static JSON with one-year cache headers; cache the report index for five minutes. Match historical reports by code revision, implementation, environment, workload, and stock settings, while retaining timestamps and provenance. Prioritize viewing an existing result before offering a new live run.

Cache read-only views and reports. New mutations execute their correctness checks; idempotency replays the original committed result. Do not share-cache sessions, approval status, or personal controls. Batch live telemetry at most once per second and cap retained trace examples.

## Hosted approval and work limits

Use GitHub OAuth with server-side identity verification, state validation, secure HTTP-only session cookies, and CSRF protection for mutations. Require account age of at least 90 days, using GitHub's creation timestamp. Store only needed identity metadata; no repository or email access is required. Stable GitHub IDs identify users and the owner.

Allow one pending access request per user. Owner-only CLI commands list, approve, reject, and revoke requests. Requesting access does not provision infrastructure, start experiments, or send automatic messages.

An approval defaults to a 10-minute session, two experiments, and a 24-hour activation deadline. The owner chooses duration when approving. Activate the session atomically on the first accepted live execution action; merely viewing a report does not activate it. Queueing counts as activation. Refreshing or opening another tab cannot extend access. Further access requires another approval.

Initial hosted ceilings:

| Limit | Default |
| --- | --- |
| Active experiments globally | 1 |
| Queued experiments | 5; at most 1 per user |
| Duration per experiment | 30 seconds |
| Generated requests per experiment | 600 |
| Rate | 20 requests/second |
| Outstanding generated requests | 10 |
| Experiments per approval | 2 |
| Experiments per UTC day globally | 10 |
| Generated requests per UTC day globally | 6,000 |

These are administrative ceilings, not measured capacity. Lower them if deployment measurements require it. Bound manual controls and authentication/run-creation endpoints independently; manual requests cannot bypass reservation-work budgets.

Reserve grants and global quota atomically in Postgres when accepting work. Persist usage and worker leases across restarts. Charge accepted runs conservatively; do not automatically restore their allowance after a crash. Bound execution with leases and the earlier of its run deadline, session expiry, and hosting expiry. On revocation or expiry, stop new generated requests within one second, finish bounded cleanup, and record an incomplete report when appropriate. Queued work cannot outlive the session.

Approved viewers may join an identical unmodified active preset as observers without creating load jobs. Joining still requires a valid session. Only the initiating user controls an interactive run. Different configurations queue; interventions become part of the report. No visitor-supplied target URLs or executable load scripts.

## Local delivery, comparisons, and hosting

Provide prebuilt AMD64 and ARM64 application images and versioned Compose configuration. `docker compose up -d` starts UI, Go, Redis, Postgres, migrations, and sample tickets. Optional `spring` and `benchmark` profiles enable comparison and load generation. Document source builds, resource requirements, health checks, start/stop, logs, report export, and explicit data reset.

Local mode uses a demo identity and localhost-bound application ports. It requires no GitHub/cloud secrets, sends no traffic to hosted APIs, consumes no hosted quotas, and uploads no results automatically. Hosted startup must reject local authentication mode.

Benchmark Go and Spring sequentially with equivalent limits, isolated/reset data, defined warm-up, and the same workload. Use a separate load-generator process and record whether it shares the host. Public experiments demonstrate behavior; maximum-throughput evidence comes from controlled benchmark runs. Only owner-reviewed reports become published project evidence.

Target zero ongoing charges. Deploy live services only under a provider-enforced no-charge allowance, with no paid-plan upgrade or paid-only service activation. Check AWS Free account eligibility first; otherwise consider an eligible GCP no-charge trial. If neither is available, ship static reports and the local lab. Recheck provider terms and service eligibility before any provisioning.

Application quotas conserve credits but cannot independently guarantee a cloud bill. Keep an owner kill switch and configured hosting expiry. Export selected reports and disable hosted execution before the allowance ends. Preserve static reports and local setup instructions afterward. Approval never overrides the no-charge hosting boundary.

## Review process

Codex implements each milestone; the user reviews it and discusses failure scenarios. Start with Go/Postgres correctness, then recovery/admission, local delivery and reports, Spring comparison, access controls, and finally deployment. Track actual completion evidence in [BACKEND_TASKS.md](BACKEND_TASKS.md); planned behavior is not proof of an implemented guarantee.
