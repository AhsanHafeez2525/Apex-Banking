# Backend 08 — Transfers (own account, intra-bank, Raast, IBFT) and receipts

**Phase:** 1 (P0) · **Requirements:** TRF-1, TRF-2, TRF-3, TRF-4, TRF-5, TRF-6, TRF-8 · **Module:** `payments` (+ `ledger`, `limits`, `challenges`, `beneficiaries`)
**Related:** [15-ledger-and-money-core.md](15-ledger-and-money-core.md) · [07-beneficiaries.md](07-beneficiaries.md) · [../frontend/08-transfers.md](../frontend/08-transfers.md) · [../design-issues.md](../design-issues.md) · [../../api.md](../../api.md) · [../../architecture.md §5.1](../../architecture.md#51-outgoing-transfer-raast--ibft)

---

## 1. What

The `payments` module moves money out of a customer account on four rails:

| Rail | `rail` value | Path | Finality |
|---|---|---|---|
| Own account (between the customer's own accounts) | `own` | Ledger only | Synchronous, < 2 s |
| Intra-bank (another customer of the partner bank) | `intra` | Ledger + partner core posting | Synchronous, < 2 s |
| Raast (by Raast ID / IBAN) | `raast` | Hold → `PaymentRailAdapter.send` → settle/release | Usually synchronous; `pending` on timeout |
| IBFT through 1LINK | `ibft` | Same as Raast | Same as Raast |

It owns `payments` and `payment_events`. It never writes balances itself — every money movement goes through `LedgerService` (CLAUDE.md rule 2). Each transfer is idempotent (rule 3), writes its event to the outbox in the same transaction (rule 4) and follows the shared payment state machine (rule 5).

The backend also returns everything the corrected design needs (see design issues):
- **DI-14:** the list of rails, the fee for the chosen rail and the remaining limits come from the API (`GET /v1/transfers/quote`, `GET /v1/limits`); nothing is hard-coded in the app.
- **DI-15:** confirmation requires a device signature produced after biometric/PIN; above the OTP threshold the API returns `428 CHALLENGE_REQUIRED`.
- **DI-16:** receipts exist for `completed`, `pending` and `failed`, and counterparties are masked.
- **DI-32:** limit figures always come from `limit_rules`, returned by `GET /v1/limits`.

## 2. Use cases

| # | Actor | Scenario | Result |
|---|---|---|---|
| UC-1 | Customer | Sends PKR 5,000 by Raast to a saved beneficiary | `completed` with `networkRef`; push + SMS |
| UC-2 | Customer | Moves money to own second account | `completed` in < 2 s, ledger only |
| UC-3 | Customer | Network drops after tapping Confirm; app retries with the same `Idempotency-Key` | Original result returned; exactly one debit |
| UC-4 | Customer | Sends PKR 80,000 above the OTP threshold | `428` → OTP challenge → retry with `X-Challenge-Id` completes |
| UC-5 | Customer | Exceeds daily limit | `422 LIMIT_EXCEEDED` with remaining amount |
| UC-6 | Customer | Pays a new beneficiary in cooling-off above the reduced limit | `422 BENEFICIARY_COOLING_OFF` |
| UC-7 | System | Raast times out | `pending`; status job resolves; push on final status |
| UC-8 | Customer | Shares a receipt | Receipt DTO with masked parties and reference |
| UC-9 | Operations | Reconciliation finds payment completed at partner but `failed` locally (should not happen) | Exception raised to ops queue; no automatic money move |

## 3. Life cycle

### 3.1 Payment state machine (shared with bills, see [15 §8](15-ledger-and-money-core.md#8-payment-state-machine))

```
            create (hold placed)
 (none) ───────────────────────────▶ initiated
                                        │ send to rail
          ┌─────────────────────────────┼────────────────────────────┐
          ▼ success                     ▼ unknown (timeout/5xx)       ▼ failed
      completed ◀──── status=success ── pending ── status=failed ──▶ failed
          │                                                         (hold released)
          ▼ reversal (ops, maker-checker)
       reversed
```

| From | To | Trigger | Ledger action | Outbox event |
|---|---|---|---|---|
| — | `initiated` | Validated request, limits OK | `ledger.hold(customer → suspense:<rail>)` | `payment.initiated` |
| `initiated` | `completed` | Rail `success` / ledger-only rails | `ledger.settle(suspense → settlement:<rail>)` (own/intra: single direct entry) | `payment.completed` |
| `initiated` | `failed` | Rail `failed` | `ledger.release(suspense → customer)` | `payment.failed` |
| `initiated` | `pending` | Rail `unknown` | none (hold stays) | `payment.pending` |
| `pending` | `completed` | Status inquiry / recon = success | settle | `payment.completed` |
| `pending` | `failed` | Status inquiry / recon = failed | release | `payment.failed` |
| `completed` | `reversed` | Ops reversal after partner return (maker-checker) | reversal entry | `payment.reversed` |

Any other transition throws `StateConflictError` → `409 STATE_CONFLICT`. Every transition inserts a `payment_events` row in the same DB transaction.

### 3.2 Sequence — Raast / IBFT

```
App            API payments            limits/challenges     LedgerService     DB            RaastAdapter
 | POST /v1/transfers (Idempotency-Key, X-Device-Signature)
 |------------->| DeviceSignatureGuard, JwtGuard
 |              | IdempotencyInterceptor: key seen? -> replay stored response
 |              | load beneficiary (BeneficiariesService.getOwned)
 |              | limits.check(customer, rail, amount) ----->|
 |              | challenge needed? (amount > otpThreshold, no X-Challenge-Id) -> 428
 |              | BEGIN
 |              |  insert payments(status=initiated)
 |              |  ledger.hold(...) -------------------------------->| SELECT ... FOR UPDATE
 |              |  limits.consume(daily_usage) (same tx)
 |              |  outbox(payment.initiated)
 |              | COMMIT
 |              | send({paymentId, from, to, amount, purposeCode}) ---------------------------->|
 |              |<------------------------------------------------ success | failed | unknown
 |              | BEGIN  settle / release / mark pending; payment_events; outbox  COMMIT
 |              | IdempotencyInterceptor stores response
 |<-------------| 201 { id, status, networkRef, fee, ... }
                outbox relay -> notifications (push+SMS), insights, audit
```

`send` is called **outside** the DB transaction (never hold a row lock across a network call). If the process crashes between the first COMMIT and `send`, the payment stays `initiated`; the `payments.stuck-initiated` job (runs every minute) moves rows older than 60 s to `pending` and calls `status()` — it never calls `send` again.

## 4. UI contract

| Screen (frontend spec) | Needs from backend |
|---|---|
| Rail chooser / Send money (DI-14) | `GET /v1/transfers/rails` — enabled rails, per-rail fee, purpose codes; `GET /v1/limits` remaining |
| Amount entry | Fee + limits via `POST /v1/transfers/quote`; amount strings, 2 dp |
| Review sheet | Masked counterparty, title, fee, total debit from quote |
| Confirm (DI-15) | Biometric/PIN → device signature; handle `428` → OTP screen |
| Result / receipt (DI-16) | `status ∈ completed/pending/failed`; `GET /v1/transfers/{id}/receipt`; push on final status |
| Errors | Stable `code` → localised text on device |

## 5. API

Base `/v1`, JSON camelCase, problem+json errors. Headers on all write calls: `Authorization`, `X-Device-Id`, `X-Device-Signature`, `X-Timestamp`, `X-Nonce`, `Idempotency-Key`, optional `X-Challenge-Id`, `X-Request-Id`.

| Method | Path | Purpose | Notes |
|---|---|---|---|
| GET | `/v1/transfers/rails` | Enabled rails, fee rules, purpose code list | Cached 5 min; kill switch aware |
| POST | `/v1/transfers/quote` | Fee, total debit, remaining limits, challenge requirement | No side effects, no idempotency key |
| POST | `/v1/transfers` | Create transfer | Idempotent, signed, rate-limited 30/h |
| GET | `/v1/transfers/{id}` | Status + timeline | Owner only, else 404 |
| GET | `/v1/transfers?idempotencyKey=` | Recovery lookup after an app kill | Returns `{ data: [transfer] }` or `{ data: [] }`; scoped to the caller; key must be a UUID |
| GET | `/v1/transfers/{id}/receipt` | Receipt data | Masked parties |
| GET | `/v1/limits` | Remaining per channel / period | See [15 §6](15-ledger-and-money-core.md#6-limits-engine) |

### 5.1 `POST /v1/transfers` request DTO

```ts
class CreateTransferDto {
  @IsUUID(7) fromAccountId: string;
  @IsIn(['own', 'intra', 'raast', 'ibft']) rail: Rail;
  @ValidateIf(o => o.rail !== 'own') @IsUUID(7) beneficiaryId?: string;
  @ValidateIf(o => o.rail === 'own') @IsUUID(7) toAccountId?: string;
  @ValidateNested() @Type(() => MoneyDto) amount: MoneyDto;   // { amount: "5000.00", currency: "PKR" }
  @IsIn(PURPOSE_CODES) purposeCode: string;                    // SBP purpose codes, e.g. "0350"
  @IsOptional() @MaxLength(140) @Matches(SAFE_TEXT) note?: string;
}
```

Global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` — unknown fields (`status`, `customerId`, `fee`) return `400 VALIDATION_FAILED` (TC-SEC-11). `MoneyDto.amount` must match `^\d{1,15}(\.\d{1,2})?$`, be > 0, currency `PKR` in Phase 1. Ad-hoc account entry is not allowed: non-own transfers must reference a beneficiary (title fetch already done in [07](07-beneficiaries.md)). The app's "new payee" screen therefore saves the beneficiary first (feature 07) and then opens the amount screen, so title fetch and cooling-off always apply.

### 5.2 Response

```json
{
  "id": "0193f3c0-…",
  "status": "completed",
  "rail": "raast",
  "amount": { "amount": "5000.00", "currency": "PKR" },
  "fee": { "amount": "0.00", "currency": "PKR" },
  "totalDebit": { "amount": "5000.00", "currency": "PKR" },
  "counterparty": { "title": "MUHAMMAD USMAN KHAN", "bankName": "HBL", "maskedAccount": "PK** **** **** 6543" },
  "networkRef": "RRN602614857302",
  "createdAt": "2026-11-17T10:15:02Z",
  "completedAt": "2026-11-17T10:15:03Z"
}
```

HTTP 201 for `completed`/`failed`, 202 for `pending` / `initiated`. Same body shape always.

### 5.3 Receipt (`GET /v1/transfers/{id}/receipt`)

```json
{
  "paymentId": "0193f3c0-…", "status": "completed",
  "amount": {...}, "fee": {...},
  "from": { "name": "HAMZA TARIQ", "maskedAccount": "PK** **** **** 4829" },
  "to": { "title": "MUHAMMAD USMAN KHAN", "bankName": "HBL", "maskedAccount": "0300 ***6543" },
  "rail": "raast", "networkRef": "RRN602614857302", "stan": "849102",
  "purpose": "Family support", "createdAt": "…", "completedAt": "…",
  "statusNote": null
}
```

For `pending`: `statusNote: "PENDING_CONFIRMATION"`; for `failed`: `failureCode` (`ACCOUNT_CLOSED`, `RAIL_REJECTED`, …). Masking rule: show last 4 of IBAN/account and last 4 of Raast ID; never the full value (DI-16, rule 7).

### 5.4 Errors

| HTTP | code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Bad amount, unknown fields, bad purpose code |
| 401 | `INVALID_SIGNATURE`, `TOKEN_EXPIRED` | Missing/forged signature, expired JWT, replayed nonce |
| 403 | `ACCOUNT_BLOCKED`, `RAIL_DISABLED` | Account frozen / reconciliation block / kill switch |
| 404 | `NOT_FOUND` | Account, beneficiary or payment not owned |
| 409 | `IDEMPOTENCY_CONFLICT` | Same key, different body hash |
| 409 | `IDEMPOTENCY_IN_PROGRESS` | Same key still processing (client retries after 1 s) |
| 422 | `INSUFFICIENT_FUNDS` | Available < total debit |
| 422 | `LIMIT_EXCEEDED` | `meta.remaining`, `meta.period` |
| 422 | `BENEFICIARY_COOLING_OFF` | `meta.coolingUntil`, `meta.maxAmount` |
| 422 | `NEW_DEVICE_COOLING_OFF` | 24 h after new device, cap PKR 25,000 |
| 428 | `CHALLENGE_REQUIRED` | `meta.challengeId`, `meta.methods: ["otp"]` |
| 429 | `RATE_LIMITED` | > 30 transfers/hour, `Retry-After` |
| 502/504 | — | Never for transfer create: upstream problems become `pending` |

### 5.5 Rate limits

- 30 `POST /v1/transfers` per customer per hour (Redis sliding window `rl:trf:{customerId}`).
- 120 req/min/device global.
- Quote endpoint 60/min/customer.

## 6. Data model

```sql
CREATE TYPE payment_status AS ENUM ('initiated','pending','completed','failed','reversed');

CREATE TABLE payments (
  id               uuid PRIMARY KEY,                 -- UUIDv7
  customer_id      uuid NOT NULL,
  from_account_id  uuid NOT NULL,
  type             text NOT NULL CHECK (type IN ('transfer','bill','topup')),
  rail             text NOT NULL CHECK (rail IN ('own','intra','raast','ibft','bill_aggregator')),
  amount           numeric(19,4) NOT NULL CHECK (amount > 0),
  fee_amount       numeric(19,4) NOT NULL DEFAULT 0 CHECK (fee_amount >= 0),
  currency         char(3) NOT NULL,
  status           payment_status NOT NULL,
  idempotency_key  uuid NOT NULL,
  request_hash     bytea NOT NULL,                   -- sha256 of canonical body
  beneficiary_id   uuid,
  to_account_id    uuid,
  counterparty     jsonb NOT NULL,                   -- title, bank, masked account (no full numbers)
  purpose_code     text,
  note             text,
  network_ref      text,
  stan             text,
  failure_code     text,
  hold_entry_id    uuid,                             -- journal entry of the hold
  challenge_id     uuid,
  device_id        uuid NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  completed_at     timestamptz,
  CONSTRAINT payments_idem_uq UNIQUE (customer_id, idempotency_key)
);
CREATE INDEX payments_customer_time_idx ON payments (customer_id, created_at DESC);
CREATE INDEX payments_pending_idx ON payments (created_at) WHERE status IN ('pending','initiated');
CREATE UNIQUE INDEX payments_network_ref_uq ON payments (rail, network_ref) WHERE network_ref IS NOT NULL;

CREATE TABLE payment_events (
  id           uuid PRIMARY KEY,
  payment_id   uuid NOT NULL REFERENCES payments(id),
  from_status  payment_status,
  to_status    payment_status NOT NULL,
  data         jsonb NOT NULL DEFAULT '{}',          -- adapter outcome, failure code (no PII)
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payment_events_payment_idx ON payment_events (payment_id, created_at);
```

- The beneficiary's full account number lives encrypted in `beneficiaries`; `payments.counterparty` holds masked data only. The adapter gets the full number by calling `BeneficiariesService.resolveForPayment(id)` at send time.
- `payments` and `payment_events` are never deleted; the app DB role has no DELETE on them.

**Redis keys**

| Key | TTL | Purpose |
|---|---|---|
| `rl:trf:{customerId}` | 1 h | Transfer rate limit |
| `idem:lock:{customerId}:{key}` | 30 s | In-flight lock for idempotency |
| `rails:config` | 5 min | Enabled rails, fees, kill-switch state |
| `nonce:{deviceId}:{nonce}` | 5 min | Replay protection (shared guard) |

## 7. Module internals

```
src/apps/api/src/modules/payments/
  payments.module.ts
  transfers.controller.ts            # /v1/transfers (+ ?idempotencyKey= lookup via UNIQUE(customer_id, idempotency_key)), /rails, /quote
  receipts.controller.ts
  transfers.service.ts               # orchestrates create/quote
  payment-processor.service.ts       # send + outcome handling (shared with bills)
  payments.repository.ts             # always WHERE customer_id = :me
  payment.state-machine.ts           # shared, see 15 §8
  fee.service.ts                     # fee rules per rail (config table / constants)
  receipt.mapper.ts                  # masking
  dto/ create-transfer.dto.ts, transfer-quote.dto.ts, transfer.response.ts, receipt.response.ts
  events/ payment-initiated.event.ts, payment-completed.event.ts, payment-failed.event.ts, payment-pending.event.ts
  jobs/
    status-inquiry.processor.ts      # BullMQ, delays 1, 5, 15 min
    stuck-initiated.processor.ts     # every minute
    reconciliation.processor.ts      # daily partner settlement file
  adapters/ rail-adapter.registry.ts # maps rail -> PaymentRailAdapter
src/apps/api/src/integrations/raast/   raast.adapter.ts, raast.mock.ts
src/apps/api/src/integrations/ibft/    ibft.adapter.ts, ibft.mock.ts
```

- Injection token `PAYMENT_RAIL_ADAPTERS` (`di-use-interfaces-tokens`); the registry selects by `rail`.
- `TransfersService` depends on `LedgerService`, `LimitsService`, `ChallengesService`, `BeneficiariesService`, `AccountsService` (exported services only — rule 9).
- Mock adapter behaviour (local/CI), chosen by amount suffix so tests are deterministic: `.01` → `failed (RAIL_REJECTED)`, `.02` → `unknown` then `status()` → success on 2nd call, `.03` → `unknown` forever, otherwise `success`. Latency 50 ms.
- Config (zod-validated): `TRANSFER_OTP_THRESHOLD=50000.00`, `NEW_DEVICE_CAP=25000.00`, `STATUS_INQUIRY_DELAYS=60,300,900`, `RAIL_TIMEOUT_MS=8000`.

**Jobs**
- `status-inquiry`: enqueued on `pending`; calls `adapter.status(paymentId)` at +1, +5, +15 min; on success/failure applies the transition; after the third `unknown` it flags `needs_recon=true` in `payment_events.data`.
- `reconciliation`: daily, reads partner settlement file via `CoreBankingAdapter.getStatementFile(date)`, matches by `paymentId`/`network_ref`, resolves remaining `pending`, writes mismatches to `monitoring_alerts` (type `RECON_MISMATCH`) for ops. Never auto-moves money for a `completed`↔`failed` conflict.

## 8. Failure handling

| Failure | Behaviour |
|---|---|
| Rail timeout / 5xx / connection reset | `pending`, never `failed` (TRF-3). User sees "pending, we'll notify you". |
| Crash after hold commit, before send | `stuck-initiated` job → `pending` → `status()`; never re-send |
| Duplicate request in parallel | Unique `(customer_id, idempotency_key)` + Redis in-flight lock; second gets `409 IDEMPOTENCY_IN_PROGRESS` or the stored response |
| Same key, different body | `409 IDEMPOTENCY_CONFLICT` |
| Deadlock / serialization failure in hold | Retry tx up to 3× with jitter (only DB tx, never the rail call) |
| Rail kill switch on | `403 RAIL_DISABLED` before hold |
| Account reconciliation block | `403 ACCOUNT_BLOCKED` |
| Partner circuit breaker open | Raast/IBFT create returns `503 UPSTREAM_UNAVAILABLE` **before** hold; app shows banner |
| Outbox relay down | Events stay unpublished and drain later; payment result unaffected |

## 9. Observability & audit

- Metrics: `payments_created_total{rail}`, `payments_final_total{rail,status}`, `payments_pending_age_seconds`, `rail_latency_ms{rail}`, `transfer_e2e_ms`. Alerts: failure rate > 2 % / 5 min; pending older than 15 min; recon mismatch > 0.
- Logs: `paymentId`, `rail`, `status`, `correlationId`; amounts allowed; no account numbers, titles masked.
- Audit (`audit` module via outbox consumer): `transfer.created`, `transfer.completed|failed|pending`, `transfer.reversed` (with staff actor).
- Trace spans: controller → limits → ledger.hold → adapter.send → ledger.settle.

## 10. Acceptance checklist

- [ ] Own/intra complete in < 2 s p95 (TC-TRF-01, TC-PERF-03)
- [ ] Raast success/failure/timeout behave as §3 (TC-TRF-02, TC-TRF-03, TC-TRF-04)
- [ ] Insufficient funds → 422, no ledger rows (TC-TRF-05)
- [ ] Daily limit error includes remaining (TC-TRF-06)
- [ ] Parallel duplicate key → one debit (TC-TRF-07); different body → 409 (TC-TRF-08)
- [ ] Concurrent overspend never negative (TC-TRF-09)
- [ ] OTP step-up and retry with same key (TC-TRF-10)
- [ ] Cooling-off enforced (TC-TRF-11)
- [ ] Receipt masked, has reference (TC-TRF-13); retry after network drop (TC-TRF-15)
- [ ] BOLA 404 on `/transfers/{id}` (TC-SEC-01); signature/replay (TC-SEC-03/04); rate limit (TC-SEC-12)
- [ ] Ledger balanced after load test (TC-PERF-02); worker kill mid-payment (TC-RES-01)

## 11. Open questions

- Fees per rail (partner pricing) — currently configurable, default 0 for Raast.
- Does the partner provide a real-time status API for IBFT, or only the daily file (E1)?
- Intra-bank: does the partner post synchronously, or must we treat it like a rail with `pending`?
- Exact OTP threshold and new-device cap need compliance sign-off.
