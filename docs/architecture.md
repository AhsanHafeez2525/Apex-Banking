# Architecture

**Status:** Draft · **Last updated:** 2026-11-17

## 1. Context and goals

We build a mobile banking app on top of a partner bank (ADR-0006). The partner holds the licence and the
customer funds, and gives us access to Raast, 1LINK, card processing and the core banking system. We own the
customer experience, onboarding, our own ledger mirror, risk controls and the back-office.

Architecture goals, in priority order:
1. **Correctness of money:** no lost or duplicated funds, ever, including under retries and partial failures.
2. **Security:** device-bound authentication, least privilege, auditability.
3. **Regulatory fit:** traceability, data residency, maker-checker.
4. **Speed of delivery** for a small team.
5. **Ability to scale and split later** without a rewrite.

## 2. High-level design

```
  React Native app (Expo)              Admin web (Next.js)
     |  HTTPS + public-key pinning        |  SSO + RBAC + IP allowlist
     |  JWT + device signature            |
     v                                    v
 +-------------------- Edge: WAF / API gateway / rate limiting --------------------+
 |                         NestJS modular monolith (apps/api)                       |
 |                                                                                  |
 |  auth  devices  challenges  kyc  accounts  LEDGER  payments  beneficiaries       |
 |  limits  bills  cards  insights  notifications  statements  support  audit admin |
 +------+------------------+-------------------+-------------------+----------------+
        |                  |                   |                   |
   PostgreSQL           Redis              BullMQ workers       Outbox relay
   (primary + replica)  (OTP, sessions,    (apps/api worker.ts)  -> internal events
                         cache, limits)     SMS, PDFs, sync,      (insights, notifications,
                                            reconciliation        audit; Kafka in Phase 3)
        |
   S3 + KMS (KYC images, statements)
        |
   Integration adapters --> NADRA | eKYC vendor | Partner core banking | Raast | 1LINK
                            Card processor | Bill aggregator | SMS | FCM/APNs
```

### Why a modular monolith (ADR-0001)
One deployable unit keeps transactions local (the ledger and payment state change in one DB transaction),
operations simple, and the team fast. Module boundaries are enforced in code (see §4) so that `payments`,
`cards` or `notifications` can be extracted into services later if load or team size demands it.

## 3. Components

| Component | Tech | Responsibility |
|---|---|---|
| Mobile app | React Native + Expo | Customer UI, device keys, biometrics, RASP, pinning |
| Admin web | Next.js + shadcn/ui | Back-office for support, operations and compliance |
| API | NestJS (`main.ts`) | REST API, auth, business logic, synchronous adapters |
| Workers | NestJS (`worker.ts`) + BullMQ | SMS, PDFs, schedules, outbox relay, reconciliation, partner sync |
| PostgreSQL | 16+, Drizzle ORM | System of record: ledger, payments, customers, audit |
| Redis | Redis/Valkey | OTP hashes, sessions/denylist, rate limits, card-control cache, BullMQ |
| Object storage | S3 + KMS | KYC documents, statements, receipts |
| Risk service | Python FastAPI (Phase 3) | ML risk and fraud scoring |

## 4. Module boundaries

Every module under `src/apps/api/src/modules/` owns its tables and exposes a service interface.

**Rules**
- A module may only query its own tables. To read another module's data, call its exported service.
- Cross-module side effects (e.g. "payment completed → notify, categorize, audit") go through **outbox events**, not direct calls.
- `ledger` is the only module that writes `journal_entries`, `postings` and `account_balances`.
- External systems are only reached through `src/integrations/*` adapters behind interfaces (easy to mock and swap).

| Module | Owns | Publishes events |
|---|---|---|
| auth | credentials, refresh_tokens | `auth.login_succeeded`, `auth.locked` |
| devices | devices | `device.bound`, `device.revoked` |
| challenges | auth_challenges | `challenge.approved` |
| kyc | kyc_cases, kyc_checks, kyc_documents | `kyc.approved`, `kyc.rejected` |
| accounts | customers, accounts, account_holders | `account.opened` |
| ledger | journal_entries, postings, account_balances | `ledger.posted` |
| payments | payments, payment_events | `payment.completed`, `payment.failed` |
| beneficiaries | beneficiaries | — |
| limits | limit_rules, kyc_tiers | — |
| bills | billers, bill_payments, saved_billers | via payments |
| cards | cards, card_controls | `card.status_changed` |
| insights | transaction_categories, monthly_spend | — |
| notifications | notifications, push_tokens | — |
| statements | statements | `statement.ready` |
| support | complaints, faqs, branches | `complaint.created` |
| audit | audit_logs | — |
| admin | staff_users, approvals (maker-checker) | — |

## 5. Key flows

### 5.1 Outgoing transfer (Raast / IBFT)

```
App                API (payments)                 DB                       Adapter / Network
 | POST /v1/transfers (Idempotency-Key, device sig)
 |------------------>| check idempotency key ------>| (UNIQUE)
 |                   | limits + fraud rules + challenge if needed
 |                   | BEGIN
 |                   |  insert payment(status=initiated)
 |                   |  ledger.hold(customer -> suspense)  (SELECT ... FOR UPDATE balance)
 |                   |  outbox(payment.initiated)
 |                   | COMMIT
 |                   | send to network ---------------------------------------------->|
 |                   |<------------------------------------- success / fail / timeout |
 |                   | BEGIN
 |                   |  success: ledger.settle(suspense -> settlement), status=completed
 |                   |  fail:    ledger.release(suspense -> customer), status=failed
 |                   |  timeout: status=pending (reconciliation job resolves it)
 |                   |  outbox(payment.completed | payment.failed)
 |                   | COMMIT
 |<------------------| 200 {status}
                 outbox relay -> notifications (push+SMS), insights, audit
```

**Failure rules**
- A network timeout is **never** reported as failed. It stays `pending` until a status inquiry or the
  reconciliation file confirms the result.
- The reconciliation job compares our `payments` with the partner's settlement report daily and raises
  exceptions to the operations queue.

### 5.2 Onboarding

`OTP verified → CNIC + selfie (vendor SDK) → KYC case created → NADRA + liveness + sanctions checks (async,
webhooks) → auto-approve / manual review → partner account created → ledger account mirrored →
device bound → PIN set`.

KYC is a state machine: `started → documents_submitted → checks_running → (approved | rejected | manual_review | pending_external)`.

### 5.3 Login

`App signs server nonce with device key (after biometric/PIN) → API verifies signature against devices.public_key
→ verifies PIN hash (if PIN path) → checks integrity token → issues access JWT (10 min) + rotating refresh token`.

## 6. Ledger mirror vs. partner core banking

The partner's core banking system is the **legal book of record**. Our ledger is an **operational mirror** that
gives real-time balances, holds and history in our own UX, without depending on partner latency for every read.

- Every movement we start is written to our ledger first (hold), then confirmed with the partner.
- Movements that start at the partner (incoming Raast, card transactions, branch deposits) arrive via
  webhooks or polling and are posted into our ledger.
- A nightly reconciliation compares balances per account. Any difference raises an alert and blocks outgoing
  payments on that account until resolved.

Depends on open question E1 in [requirements.md](requirements.md) (real-time vs. batch partner APIs).

## 7. Security architecture

| Layer | Controls |
|---|---|
| Device | Hardware-backed key pair, biometric-gated keys, RASP (root/jailbreak/hook/emulator), public-key pinning, screenshot blocking, secure storage only |
| Transport | TLS 1.2+, WAF, rate limits per IP/user/device, bot protection on sign-up |
| Identity | Device-signed login, short-lived JWT, rotating refresh tokens with reuse detection, step-up challenges |
| Application | Input validation (zod/class-validator), RBAC for admin, maker-checker, idempotency, limits engine |
| Data | KMS envelope encryption for PII columns, S3 SSE-KMS, least-privilege DB roles (API role cannot UPDATE/DELETE audit_logs) |
| Operations | Secrets in AWS Secrets Manager, no prod data in lower environments, pen-test before each major release |

## 8. Deployment

- **Environments:** `local` (Docker Compose, mocked adapters) → `dev` → `staging` (partner sandbox) → `prod`.
- **Cloud:** AWS (or Azure) in the region approved under SBP cloud rules (open question Q4).
  ECS Fargate (API and worker as separate services), RDS PostgreSQL multi-AZ + read replica, ElastiCache Redis,
  S3, KMS, WAF, CloudWatch / OpenTelemetry.
- **Infra as code:** Terraform in `src/infra/terraform`.
- **CI/CD:** GitHub Actions: lint → unit → integration (Testcontainers) → build → migrate → deploy (blue/green).
- **Mobile releases:** EAS Build + Submit. EAS Update for JS-only fixes, with the same review as a store release
  (security-sensitive code is never hot-patched without review).

## 9. Observability

- Structured JSON logs with `correlationId` (from the app request header through the worker and adapter calls), PII masked.
- OpenTelemetry traces, RED metrics per endpoint, business metrics (transfer success rate, KYC approval rate,
  pending payments count, ledger imbalance = 0).
- Alerts: payment failure rate > 2% in 5 min, pending payments older than 15 min, reconciliation mismatch,
  error budget burn.
- Sentry for mobile and backend errors.

## 10. Scaling path (what we'd revisit)

| Trigger | Change |
|---|---|
| Read load on history/insights | Read replica for history; materialized rollups; cache hot balances |
| Many event consumers / analytics | Replace in-process outbox relay with Kafka (Phase 3) |
| `postings` table > ~500M rows | Partition by month |
| Card authorization latency | Extract `cards` authorization into a separate low-latency service |
| Team > ~3 squads | Extract modules with the highest change rate into services |

## 11. Phase 2 and Phase 3 architecture

### 11.1 Phase 2: what changes

```
                    +-------------------- NestJS monolith --------------------+
  push approval --> | challenges (device_approval)   pots   scheduler (BullMQ) |
  card processor -->| cards: JIT authorisation endpoint  <-- Redis controls   |
   (webhook, <1 s)  | deposits (accrual jobs)  funds adapter  cases  flags     |
                    +------------------------------+--------------------------+
                                                   |
                         video KYC vendor, AMC APIs, chat vendor
```

| Area | Design |
|---|---|
| In-app approval | `challenges` module + push. The waiting API request is not held open: the client polls `GET /v1/challenges/{id}` or gets a push, then retries the original request with the same Idempotency-Key. Redis pub/sub wakes up waiting servers. |
| Card authorisation (JIT) | A latency-critical endpoint in the `cards` module. It reads only Redis (controls, available balance snapshot), places a hold through `LedgerService`, and answers within the processor's timeout. It runs on its **own ECS service** (same code, different entry point) so API load cannot slow it down. If it times out, the processor's stand-in rules apply (decline above a small amount). |
| Pots | No new infrastructure: pots are ledger accounts (`parent_account_id`). |
| Scheduled payments, round-ups, accruals, bill auto-pay | BullMQ repeatable jobs plus DB-claimed work (`SKIP LOCKED`). Each run has a deterministic idempotency key (e.g. `schedule:{id}:{date}`), so retries and double schedulers are safe. |
| Deposits and funds | `deposits` module posts daily accruals; `funds` adapter is asynchronous (order → end-of-day confirmation webhook → holdings). |
| Video KYC | Vendor-hosted media; our backend issues room tokens and stores outcomes and recordings in S3. |
| Fraud case management | `cases` module in the back-office; monitoring alerts link to cases; STR export job. |
| Feature flags / kill switches | `feature_flags` table cached in Redis (TTL 30 s); evaluated in API guards and returned to the app at startup. |

### 11.2 Phase 3: what changes

```
  App / Admin --> API (NestJS) --+--> PostgreSQL (primary) --CDC/outbox--> Kafka --+--> Warehouse (reports, BI)
                                 |                                                 +--> Insights / notifications consumers
                                 +--> Risk service (Python, FastAPI)  <-- features from Redis + Kafka
                                 +--> Assistant module --> LLM API (read-only tools, PII-masked)
                                 +--> Partners: FX/remittance, bureau, broker, KYB registries
```

| Area | Design |
|---|---|
| Event streaming | The outbox relay publishes to **Kafka** (AWS MSK / Confluent). Topics are `<module>.<event>.v1`, with schemas versioned in a registry. Consumers are idempotent (they store processed event IDs). In-process consumers move to Kafka consumers one at a time. |
| Warehouse | CDC (Debezium) or Kafka sink → BigQuery / Snowflake / Redshift. Regulatory reports and BI read only from here. |
| Risk service | Python FastAPI with an XGBoost-class model, called synchronously by `payments` and `auth` with a 150 ms timeout. If it fails, the rule-based policy decides on its own (fail-safe: step-up, not allow). The model version is stored with every decision. |
| Behavioural biometrics | Vendor SDK in the app and a vendor score fed into the risk service. |
| AI assistant | `assistant` module: retrieval from pgvector (`kb_chunks`) + LLM tool calling over **read-only** internal tools. Guardrails: PII masking, number grounding (numbers in the reply must come from tool output), and money actions returned as deep links for normal confirmation. Responses are streamed by SSE. Conversations are logged for audit. |
| Multi-currency / FX | One ledger account per currency; FX conversion is a single journal entry with four postings (customer from-ccy, FX position from-ccy, FX position to-ccy, customer to-ccy) and the rate stored. |
| Business accounts | `organisations` + `memberships` + an approval workflow. The authorisation context includes `orgId` and the member's role. |
| Lending | `lending` module: loan balance and profit receivable are ledger accounts; repayments are auto-debited by the scheduler; bureau and scoring go through adapters and the risk service. |
| Rules engine | json-rules-engine evaluating events from Kafka; rules versioned in `fraud_rules`; a dry-run replays historical events from the warehouse. |
| Possible service extraction | `cards` authorisation and `notifications` are the first candidates (see §10). The ledger stays in the core until volume requires a dedicated ledger engine (ADR-0002 option D). |

## 12. Related

- Decisions: [decisions/](decisions/)
- Data model: [database.md](database.md)
- API contract: [api.md](api.md)
- External systems: [integrations.md](integrations.md)
