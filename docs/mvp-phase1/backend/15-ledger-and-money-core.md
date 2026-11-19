# Backend 15 — Ledger and money core (ledger, limits, idempotency, outbox, step-up, payment state machine)

**Phase:** 1 (P0) · **Requirements:** TRF-1…TRF-6, BIL-3, ONB-6, ACC-1, NFR data integrity · **Modules / infra:** `ledger`, `limits`, `challenges`, `common/money`, `common/interceptors/idempotency`, `infrastructure/outbox`, shared `payment.state-machine`
**Related:** [08-transfers.md](08-transfers.md) · [09-bills-topup.md](09-bills-topup.md) · [../../database.md §3](../../database.md#3-ledger-model-core) · [../../architecture.md §6](../../architecture.md#6-ledger-mirror-vs-partner-core-banking) · [ADR-0002](../../decisions/0002-postgresql-double-entry-ledger.md) · [../design-issues.md](../design-issues.md) (DI-15, DI-32)

---

## 1. What

The shared core that every money-moving feature uses. It enforces CLAUDE.md rules 1–5:

| Component | Responsibility |
|---|---|
| `Money` value object | Exact decimal arithmetic + currency; no floats anywhere |
| `LedgerService` | The **only** writer of `journal_entries`, `postings`, `account_balances`; hold / settle / release / post / reverse |
| Deferred zero-sum trigger | DB-level guarantee every entry sums to zero per currency |
| Nightly recompute + partner reconciliation | Detect drift between postings, balances and the partner's book |
| `LimitsService` | Data-driven per-transaction / daily / monthly limits by channel, KYC tier, product, customer override; `GET /v1/limits` (DI-32) |
| `IdempotencyInterceptor` | `Idempotency-Key` storage, replay, conflict detection |
| Transactional outbox + relay | Events written in the same transaction as the business change; published at-least-once |
| `ChallengesService` | Phase 1 OTP step-up: `428 CHALLENGE_REQUIRED` → OTP → retry (DI-15) |
| `PaymentStateMachine` | Shared transitions for transfers, bills and top-ups |

## 2. Use cases

| # | Scenario | Component |
|---|---|---|
| UC-1 | Raast transfer holds funds, then settles | Ledger hold/settle |
| UC-2 | Rail rejects, funds return | Ledger release |
| UC-3 | Two transfers race for the same balance | Row locks, available-balance check |
| UC-4 | Incoming Raast credit from the partner webhook | Ledger post (external origin) |
| UC-5 | Ops reverses a completed payment after a partner return | Ledger reverse (maker-checker) |
| UC-6 | Same request sent twice in parallel | Idempotency |
| UC-7 | Amount above OTP threshold | Challenge 428 flow |
| UC-8 | Daily limit nearly used | Limits remaining in error + `GET /v1/limits` |
| UC-9 | Nightly job finds balance ≠ sum(postings) | SEV1 alert, account outgoing block |
| UC-10 | Partner balance differs from ours | Reconciliation exception, outgoing block |
| UC-11 | Notifications/insights/audit react to a payment | Outbox relay |

## 3. Life cycle

### 3.1 Ledger operations

| Operation | Postings (signed; liability accounts: credit +, debit −) | Balance effect on customer |
|---|---|---|
| `hold(customer, amount, rail)` | customer −A, `suspense:<rail>` +A | ledger −A, available −A |
| `settle(holdEntry)` | `suspense:<rail>` −A, `settlement:<rail>` +A | none (already moved) |
| `release(holdEntry)` | `suspense:<rail>` −A, customer +A | ledger +A, available +A |
| `transferInternal(from, to)` | from −A, to +A | both, single entry |
| `postExternal(kind, account, amount)` | e.g. `settlement:raast` −A, customer +A | credit |
| `fee(customer, fee)` | customer −F, `income:fees` +F | debit |
| `reverse(entryId)` | mirror of original postings, `kind='reversal'`, `reverses_entry_id` set | restores |

Design note: Phase 1 uses **posting-based holds** (money actually moves to a suspense account) instead of a separate holds table. That keeps `available_balance = ledger_balance` for customer accounts except for card authorisation holds (Phase 2), and every movement is a real double entry. `account_balances.available_balance` still exists for Phase 2 auth holds.

### 3.2 Entry life (immutable)

```
created (entry + postings + balance updates in ONE tx) ──▶ committed (deferred trigger checks Σ=0)
corrections: never UPDATE/DELETE → new reversal entry referencing the original
```

### 3.3 Payment state machine (shared) — see §8.

### 3.4 Step-up challenge state machine

```
pending (OTP sent) ──verify ok──▶ approved ──consumed by retried request──▶ consumed
     │                  └── 3 wrong ──▶ failed (locked 15 min)
     └── 5 min ──▶ expired
```

### 3.5 Sequence — hold with locking

```
PaymentsService ── ledger.hold(cmd) ─▶ LedgerService (inside caller's tx: db.transaction(tx => …))
  1. resolve ledger_account ids: customer + suspense:<rail>
  2. SELECT … FROM account_balances WHERE ledger_account_id IN (a, b)
     ORDER BY ledger_account_id FOR UPDATE           -- consistent lock order prevents deadlocks
  3. if customer.available_balance < amount → throw InsufficientFunds (tx rolls back)
  4. INSERT journal_entries(kind='transfer_hold', reference_type='payment', reference_id=paymentId)
  5. INSERT postings (−A customer, +A suspense)
  6. UPDATE account_balances SET ledger_balance = …, available_balance = …, version = version + 1
  7. outbox.write(ledger.posted {entryId, postings[], customerId, …})
  COMMIT → deferred trigger verifies Σ amount = 0 per currency
```

Internal accounts that are hot (e.g. `suspense:raast`) would serialise all customers; to avoid a global hotspot, internal accounts are **sharded** (`suspense:raast:00…15`, chosen by `hash(paymentId) % 16`) and internal balances are not checked for negativity.

## 4. UI contract

| UI element | Backed by |
|---|---|
| Available + ledger balance (Home) | `account_balances` via `AccountsService` (`GET /v1/accounts`) |
| "Remaining today" on Send Money and Profile limits (DI-32: no hard-coded SBP numbers) | `GET /v1/limits` |
| Limit error text "You can send up to Rs 12,500.00 more today" | `422 LIMIT_EXCEEDED` `meta.remaining` |
| OTP step-up screen (DI-15) | `428` → `POST /v1/challenges/{id}/otp` → retry with `X-Challenge-Id` |
| Pending state on network loss | Idempotent retry returns the stored response |

## 5. API

### 5.1 Idempotency contract (all money-moving and resource-creating POSTs)

| Case | Result |
|---|---|
| New key | Process; store `(customer_id, key, request_hash, status_code, response_body)` |
| Same key + same body, completed | Replay stored status + body, header `Idempotent-Replayed: true` |
| Same key + same body, still processing | `409 IDEMPOTENCY_IN_PROGRESS`, `Retry-After: 1` |
| Same key + different body | `409 IDEMPOTENCY_CONFLICT` |
| Key older than 24 h | Treated as new for the idempotency table, **but** `payments UNIQUE (customer_id, idempotency_key)` still blocks a second payment → `409 IDEMPOTENCY_CONFLICT` |
| Missing key on a required route | `400 IDEMPOTENCY_KEY_REQUIRED` |

`request_hash = sha256(method + path + canonical JSON body)`. Errors from validation (4xx before any side effect) are **not** stored, so a corrected request can reuse the key; business errors after the transaction started (e.g. `422 INSUFFICIENT_FUNDS`) are stored and replayed.

### 5.2 Step-up challenge

| Method | Path | Notes |
|---|---|---|
| (any money POST) | — | Returns `428 { code: "CHALLENGE_REQUIRED", meta: { challengeId, methods: ["otp"], expiresAt } }` |
| POST | `/v1/challenges/{id}/otp/resend` | Max 3/h |
| POST | `/v1/challenges/{id}/otp` | `{ code: "123456" }` → `{ status: "approved" }` (owned by [04 §5.7](04-login-session.md#57-step-up-challenges)) |

Challenge binds `customer_id`, `action` (`transfer`, `bill_pay`, `beneficiary_add`, …), and `payload_hash` = hash of the original request body. The retried request must carry `X-Challenge-Id`, the same `Idempotency-Key` and a body whose hash equals `payload_hash`; the challenge is consumed atomically (`UPDATE … SET status='consumed' WHERE id=$1 AND status='approved' RETURNING`).

### 5.3 Limits

`GET /v1/limits?accountId=`:

```json
{
  "currency": "PKR",
  "channels": [
    { "channel": "raast", "perTransaction": "500000.00",
      "daily": { "limit": "500000.00", "used": "120000.00", "remaining": "380000.00", "resetsAt": "2026-11-18T00:00:00+05:00" },
      "monthly": { "limit": "2000000.00", "used": "640000.00", "remaining": "1360000.00" } },
    { "channel": "ibft", "…": "…" },
    { "channel": "bills", "…": "…" }
  ],
  "restrictions": [ { "type": "new_device", "maxPerTransaction": "25000.00", "until": "2026-11-18T09:00:00Z" } ]
}
```

Values come from `limit_rules` resolved by precedence: **customer override (lower only unless maker-checker) → product → KYC tier → channel default**; the most restrictive wins. Day/month boundaries are Asia/Karachi.

Errors: `422 LIMIT_EXCEEDED` with `meta: { channel, period, remaining, resetsAt }`.

## 6. Data model

```sql
-- ledger (database.md §3, extended)
CREATE TABLE ledger_accounts (
  id uuid PRIMARY KEY, account_id uuid UNIQUE, code text UNIQUE,
  type text NOT NULL CHECK (type IN ('asset','liability','income','expense')),
  currency char(3) NOT NULL, allow_negative boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','blocked','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((account_id IS NULL) <> (code IS NULL))
);
CREATE TABLE journal_entries (
  id uuid PRIMARY KEY, kind text NOT NULL, reference_type text NOT NULL, reference_id uuid NOT NULL,
  reverses_entry_id uuid UNIQUE REFERENCES journal_entries(id),   -- an entry can be reversed once
  description text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX journal_ref_idx ON journal_entries (reference_type, reference_id);
CREATE UNIQUE INDEX journal_one_kind_per_ref ON journal_entries (reference_type, reference_id, kind)
  WHERE kind IN ('transfer_hold','transfer_settle','transfer_release','bill_hold','bill_settle','bill_release');
CREATE TABLE postings (
  id uuid PRIMARY KEY, journal_entry_id uuid NOT NULL REFERENCES journal_entries(id),
  ledger_account_id uuid NOT NULL REFERENCES ledger_accounts(id),
  amount numeric(19,4) NOT NULL CHECK (amount <> 0), currency char(3) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX postings_account_time_idx ON postings (ledger_account_id, created_at DESC);
CREATE TABLE account_balances (
  ledger_account_id uuid PRIMARY KEY REFERENCES ledger_accounts(id),
  ledger_balance numeric(19,4) NOT NULL DEFAULT 0, available_balance numeric(19,4) NOT NULL DEFAULT 0,
  version bigint NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now()
);

-- zero-sum, checked at COMMIT
CREATE FUNCTION check_entry_balanced() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM postings WHERE journal_entry_id = NEW.journal_entry_id
             GROUP BY currency HAVING SUM(amount) <> 0)
     OR (SELECT count(*) FROM postings WHERE journal_entry_id = NEW.journal_entry_id) < 2 THEN
    RAISE EXCEPTION 'journal entry % is not balanced', NEW.journal_entry_id USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER postings_balanced AFTER INSERT ON postings
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_entry_balanced();

-- immutability: app roles get INSERT/SELECT only
REVOKE UPDATE, DELETE, TRUNCATE ON journal_entries, postings FROM app_api, app_worker;

-- limits
CREATE TABLE limit_rules (
  id uuid PRIMARY KEY,
  scope_type text NOT NULL CHECK (scope_type IN ('default','kyc_tier','product','customer')),
  scope_value text NOT NULL,             -- 'all', '1', 'savings_std', customer uuid
  channel text NOT NULL CHECK (channel IN ('raast','ibft','intra','own','bills','topup','all_outgoing')),
  period text NOT NULL CHECK (period IN ('transaction','daily','monthly')),
  max_amount numeric(19,4) NOT NULL CHECK (max_amount >= 0), currency char(3) NOT NULL,
  approved_by uuid, effective_from timestamptz NOT NULL DEFAULT now(), effective_to timestamptz,
  UNIQUE (scope_type, scope_value, channel, period, effective_from)
);
CREATE TABLE limit_usage (               -- locked per customer/channel/period row
  customer_id uuid NOT NULL, channel text NOT NULL, period text NOT NULL, period_start date NOT NULL,
  used_amount numeric(19,4) NOT NULL DEFAULT 0, txn_count int NOT NULL DEFAULT 0,
  PRIMARY KEY (customer_id, channel, period, period_start)
);

-- idempotency
CREATE TABLE idempotency_keys (
  customer_id uuid NOT NULL, key uuid NOT NULL, route text NOT NULL, request_hash bytea NOT NULL,
  status text NOT NULL CHECK (status IN ('processing','completed')),
  response_status int, response_body jsonb, created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL, PRIMARY KEY (customer_id, key)
);
CREATE INDEX idempotency_expiry_idx ON idempotency_keys (expires_at);

-- outbox
CREATE TABLE outbox_events (
  id uuid PRIMARY KEY, aggregate_type text NOT NULL, aggregate_id uuid NOT NULL, type text NOT NULL,
  payload jsonb NOT NULL, occurred_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz, attempts int NOT NULL DEFAULT 0, last_error text
);
CREATE INDEX outbox_unpublished_idx ON outbox_events (occurred_at) WHERE published_at IS NULL;

-- challenges: table owned by the challenges/auth module; canonical DDL in 04-login-session.md §6
-- (status pending | approved | consumed | expired | failed; action incl. transfer, bill_pay, beneficiary_add).
CREATE TABLE reconciliation_runs (
  id uuid PRIMARY KEY, kind text NOT NULL CHECK (kind IN ('balance_recompute','partner_balance','partner_settlement')),
  business_date date NOT NULL, status text NOT NULL, mismatches int NOT NULL DEFAULT 0, details jsonb,
  started_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz, UNIQUE (kind, business_date)
);
```

**Redis:** `otp:chl:{challengeId}` (argon2/HMAC hash of OTP, TTL 300 s), `otp:chl:attempts:{id}`, `idem:lock:{customerId}:{key}` (30 s), `limits:rules` cache (60 s; invalidated on rule change). Redis is never the source of truth for limits or balances (if Redis is down, limit checks read Postgres; TC-RES-03).

**Limit concurrency:** `limits.consume()` runs inside the payment transaction: `INSERT … ON CONFLICT DO NOTHING` then `SELECT … FOR UPDATE` on the `limit_usage` rows (ordered by channel, period), check `used + amount ≤ max`, update. Release on `failed` decrements in the release transaction.

## 7. Module internals

```
src/apps/api/src/
  common/money/ money.ts (decimal.js-light, 4 dp storage, 2 dp display, banker's rounding), money.dto.ts, money.transformer.ts
  common/interceptors/ idempotency.interceptor.ts  (decorator @Idempotent())
  common/guards/ device-signature.guard.ts  challenge.guard.ts
  infrastructure/outbox/ outbox.writer.ts (takes tx)  outbox.relay.ts (worker)  event-bus.ts (in-process EventBus interface; Kafka in Phase 3)
  infrastructure/database/ transaction.helper.ts (withTransaction, retry on 40001/40P01 up to 3×)
  modules/ledger/ ledger.module.ts  ledger.service.ts  ledger.repository.ts  internal-accounts.ts
                  jobs/ balance-recompute.processor.ts  partner-reconciliation.processor.ts
                  consumers/ partner-transactions.consumer.ts (webhook → postExternal)
  modules/limits/ limits.module.ts  limits.controller.ts  limits.service.ts  limits.repository.ts  rule-resolver.ts
  modules/challenges/ challenges.module.ts  challenges.controller.ts  challenges.service.ts  challenges.repository.ts
  modules/payments/ payment.state-machine.ts (shared)
```

### 7.1 `Money`

```ts
export class Money {
  private constructor(readonly amount: Decimal, readonly currency: Currency) {}
  static of(value: string, currency: Currency): Money        // rejects floats, NaN, > 4 dp
  add(o: Money): Money; subtract(o: Money): Money; negate(): Money
  isNegative(): boolean; compare(o: Money): -1 | 0 | 1
  toDbString(): string   // "5000.0000"
  toApi(): { amount: string; currency: Currency }   // "5000.00"
}
```
Mixing currencies throws. Drizzle `numeric` columns map to `string` and are wrapped in `Money` at the repository boundary; `number` is never used for amounts (lint rule bans `parseFloat`/`Number()` on money fields).

### 7.2 `LedgerService` interface

```ts
interface LedgerService {
  hold(tx: Tx, cmd: { paymentId: string; customerAccountId: string; amount: Money; rail: Rail }): Promise<EntryRef>;
  settle(tx: Tx, cmd: { paymentId: string; holdEntryId: string }): Promise<EntryRef>;
  release(tx: Tx, cmd: { paymentId: string; holdEntryId: string }): Promise<EntryRef>;
  transferInternal(tx: Tx, cmd: { paymentId: string; from: string; to: string; amount: Money }): Promise<EntryRef>;
  postExternal(tx: Tx, cmd: { externalRef: string; kind: ExternalKind; accountId: string; amount: Money; meta: object }): Promise<EntryRef>;
  reverse(tx: Tx, cmd: { entryId: string; reason: string; approvalId: string }): Promise<EntryRef>;
  getBalances(accountIds: string[]): Promise<Balance[]>;
}
```

Every method requires the caller's `tx` so the business row, the entry and the outbox event commit together. `journal_one_kind_per_ref` makes hold/settle/release idempotent per payment (a retried settle hits the unique index and is treated as already done).

### 7.3 Outbox relay

- Worker loop every 200 ms: `SELECT … FROM outbox_events WHERE published_at IS NULL ORDER BY occurred_at LIMIT 200 FOR UPDATE SKIP LOCKED`, dispatch to in-process subscribers through `EventBus`, set `published_at`.
- At-least-once: consumers dedupe on `event.id` (each consumer has a processed-events table).
- Failed dispatch increments `attempts`; after 10 attempts the event is parked and alerts.
- Published rows deleted after 7 days (database.md §11).
- Event envelope: `{ id, type, version: 1, occurredAt, aggregateType, aggregateId, correlationId, payload }` — payloads carry masked data only.

### 7.4 Jobs

| Job | Schedule | What it does |
|---|---|---|
| `balance-recompute` | 02:00 PKT | `SUM(postings)` per ledger account vs `account_balances.ledger_balance`; any diff → SEV1 alert, `ledger_accounts.status='blocked'` for outgoing, `RECON_MISMATCH` alert |
| `partner-reconciliation` | after partner EOD file | Per account: our ledger vs partner balance; per payment: our status vs partner settlement; mismatches → ops queue, outgoing block |
| `idempotency-cleanup` | hourly | Delete `idempotency_keys` past `expires_at` (24 h) |
| `challenge-expire` | every minute | `pending/approved` older than 5 min → `expired` |
| `stuck-initiated` | every minute | See [08 §3.2](08-transfers.md#32-sequence--raast--ibft) |

## 8. Payment state machine

```ts
export const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  initiated: ['completed', 'failed', 'pending'],
  pending:   ['completed', 'failed'],
  completed: ['reversed'],
  failed:    [],
  reversed:  [],
};
```

`PaymentStateMachine.transition(tx, payment, to, data)` validates the edge, updates `payments.status` with optimistic check (`WHERE id = $1 AND status = $from`), inserts `payment_events`, writes the outbox event (`payment.<to>`) and calls the matching ledger action via a per-type executor (transfer, bill, topup). Zero updated rows → `StateConflictError` (another worker already moved it) — safe for concurrent status-inquiry and reconciliation jobs.

## 9. Failure handling

| Failure | Behaviour |
|---|---|
| Unbalanced entry (bug) | Deferred trigger aborts the whole tx (TC-LED-01) |
| Deadlock / serialization failure | Consistent lock order; tx retried ≤ 3× with jitter (TC-LED-05) |
| Negative available balance attempt | `InsufficientFunds` before insert (TC-TRF-09) |
| Duplicate settle/release | Unique `(reference, kind)` → no-op |
| Crash between business commit and relay | Event still in outbox → published later |
| Redis down | Idempotency falls back to DB unique constraint (Redis lock is an optimisation); OTP step-up unavailable → money moves above threshold rejected with `503`, below threshold continue |
| Balance drift found | Outgoing payments blocked on that account until ops resolves via a reviewed adjustment entry (maker-checker) |
| Partner and ledger disagree | Partner is the legal book; adjust by reviewed entry, never silently |

## 10. Observability & audit

- Business metrics: `ledger_imbalance_count` (must be 0), `ledger_entries_total{kind}`, `ledger_lock_wait_ms`, `limits_rejections_total{channel,period}`, `idempotency_replays_total`, `idempotency_conflicts_total`, `outbox_lag_seconds`, `outbox_unpublished`, `challenges_total{status}`, `recon_mismatches{kind}`.
- Alerts: imbalance > 0 (SEV1), outbox lag > 60 s, recon mismatch > 0, parked events > 0.
- Audit: ledger reversals and adjustment entries (staff + approval id), limit rule changes, recon run results. Ledger tables themselves are the money audit trail (immutable).

## 11. Acceptance checklist

- [ ] Unbalanced entry rejected at commit (TC-LED-01)
- [ ] UPDATE/DELETE on postings denied for app role (TC-LED-02)
- [ ] Reversal creates new entry, original untouched (TC-LED-03)
- [ ] Nightly recompute equals balances, alerts on injected mismatch (TC-LED-04)
- [ ] 100 parallel A↔B transfers: no deadlock leaks, totals conserved (TC-LED-05)
- [ ] Decimal precision with 0.01 sums (TC-LED-06); amount parsing (TC-TRF-14)
- [ ] Idempotent duplicates and conflicts (TC-TRF-07, TC-TRF-08)
- [ ] Concurrent overspend (TC-TRF-09); daily limit remaining (TC-TRF-06)
- [ ] OTP step-up + same key retry (TC-TRF-10); challenge payload mismatch rejected
- [ ] Outbox drains 100k events without duplicate consumer effects (TC-RES-05)
- [ ] Redis down: no limit bypass (TC-RES-03); ledger balanced after load (TC-PERF-02)

## 12. Open questions

- E1: real-time partner posting vs batch — decides whether intra-bank is synchronous and how often partner reconciliation runs.
- Overdraft products (`allow_negative`) — not in Phase 1.
- Final limit values per KYC tier/channel (compliance + partner); OTP threshold.
- Business-date cut-off for daily limits (midnight PKT assumed).
