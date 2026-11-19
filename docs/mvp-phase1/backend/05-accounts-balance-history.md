# Backend 05 — Accounts: Balance, Transaction History, Search & Detail

**Status:** Draft · **Phase:** 1 (MVP, P0) · **Requirement IDs:** ACC-1, ACC-2, ACC-3, ACC-4
**Owning modules:** `accounts` (accounts, customers, read API) · `ledger` (balances, postings) · read model `transactions_view`
**Related:** [requirements](../../requirements.md#13-accounts) · [database §3–5](../../database.md#3-ledger-model-core) ·
[api](../../api.md#accounts--statements) · [architecture §6](../../architecture.md#6-ledger-mirror-vs-partner-core-banking) ·
[ledger core](15-ledger-and-money-core.md) · [design issues](../design-issues.md)

---

## 1. What

Read APIs for the screens customers open most: account list with **available and ledger balance**, a
cursor-paginated **transaction history** (30 per page, newest first), **search & filter** (text, amount range, date
range, type) with p95 < 500 ms over 2 years, and a **transaction detail** with network reference (RRN/STAN) and status
timeline.

Balances come **only** from `account_balances` maintained by `LedgerService` (CLAUDE.md rule 2). History items are a
**customer-facing read model** combining ledger postings with payment/bill/card metadata, so the app sees one
consistent list including `pending` and `failed` items (the design omits status on rows, **DI-13**).

Incoming movements that start at the partner (incoming Raast, branch deposits, card transactions) arrive via
`/hooks/partner/transactions` or polling and are posted into the ledger, then appear here.

**In scope:** `GET /v1/accounts`, history, search, detail, partner-inbound posting ingestion (read side), read model
projection. **Out of scope:** statements (06), categorisation logic (11, but `category` is shown here).

## 2. Use cases

| Actor | Use case |
|---|---|
| Customer | Opens home → sees available + ledger balance, masked IBAN (screen 07) |
| Customer | Opens history → infinite scroll, pull to refresh (screen 08) |
| Customer | Searches "Al-Fatah", filters debits in October between Rs 1,000 and Rs 20,000 |
| Customer | Taps a row → detail sheet with status timeline, RRN/STAN, share receipt (screen 14) |
| Partner bank | Pushes an incoming credit → ledger posting → appears in history within seconds |
| Projector (event consumer) | Builds/updates `transactions_view` rows from `ledger.posted`, `payment.*`, `card.*` events |

**Alternates:** account blocked (balance visible, payments disabled flag) · reconciliation mismatch on the account
(`outgoingBlocked: true`, architecture §6) · no transactions (empty state) · cursor invalid (400).

## 3. Life cycle

Transaction (read model) status follows its source:

| Source | Statuses shown | Notes |
|---|---|---|
| Payment (transfer, bill, top-up) | `initiated → pending → completed / failed / reversed` | mirrored from `payment_events` |
| Card authorisation (Phase 1: from partner/processor feed) | `pending (hold) → completed / reversed` | |
| Incoming credit | `completed` | posted on webhook |
| Reversal entry | `reversed` on original + new row "Reversal" | original never edited in ledger |

```
Partner/Payments ──ledger.posted / payment.status_changed (outbox)──► TransactionsProjector (worker)
                                                                     └─ UPSERT transactions_view (by source_type, source_id)
App ── GET /v1/accounts/{id}/transactions ──► AccountsController ──► TransactionsReadRepository (replica)
App ── GET /v1/accounts ──► AccountsService ──► LedgerService.getBalances(accountIds) (primary, strong read)
```

Balances are read from the **primary** (must reflect a transfer the user just made); history is read from the
**replica** with a `minLsn` hint: after a money-moving write the API returns `X-Consistency-Token`; the client sends
it on the next history call and the repository falls back to primary if the replica is behind.

## 4. UI contract

| Screen | Endpoint | Data / states |
|---|---|---|
| 07 Home | `GET /v1/accounts`, `GET /v1/accounts/{id}/transactions?limit=5` | available + ledger balance (strings), masked IBAN, status flags; hide/show balance is **device-local** (ACC-1, **DI-10**) — the API never stores it |
| 08 History | `GET …/transactions` with filters | rows: amount (signed), counterparty, category, **status**, rail, timestamp; month section headers are derived client-side; empty, loading, error, end-of-list (**DI-13**) |
| 14 Detail sheet | `GET /v1/transactions/{id}` | status timeline (**DI-19**), RRN/STAN, consumer number (bills), category + "change category" link (feature 11), receipt available flag |

Currency format is a client rule (**DI-12**): API always returns `{ amount: "1849250.00", currency: "PKR" }`;
the app renders `Rs 1,849,250.00`. Masking (`PK72 •••• 4829`) is done **server-side**; full IBAN only via
`GET /v1/accounts/{id}/details` (re-auth not required, but screenshot-protected screen, audit logged).
Account and card share last-4 in the design (**DI-11**); backend returns distinct real values.

## 5. API

All: `Authorization: Bearer`, `X-Device-Id`; ownership enforced in the repository (`WHERE customer_id = :me`); a
foreign id → `404 NOT_FOUND` (TC-ACC-04, TC-SEC-01). Rate limit: global 120 req/min/device.

### 5.1 `GET /v1/accounts`
```json
{
  "data": [{
    "id": "0193…",
    "productCode": "CURRENT_PKR",
    "name": "Current Account",
    "maskedIban": "PK72 •••• •••• •••• •••• 4829",
    "currency": "PKR",
    "status": "active",
    "balances": {
      "available": { "amount": "1849250.00", "currency": "PKR" },
      "ledger":    { "amount": "1899250.00", "currency": "PKR" },
      "asOf": "2026-11-17T10:15:00Z"
    },
    "flags": { "outgoingBlocked": false, "coolingOffUntil": null }
  }]
}
```
Amounts serialised from `NUMERIC(19,4)` to 2-decimal strings by the `Money` value object (banker's rounding is
**not** applied — PKR values are stored at 2 dp effective precision; 4 dp internal).

### 5.2 `GET /v1/accounts/{id}/details`
`{ iban, accountNumber, raastId, accountTitle, branch }` — full values decrypted; audit `account.details_viewed`.
Rate limit 10 / min.

### 5.3 `GET /v1/accounts/{id}/transactions`
Query DTO (`ListTransactionsQuery`, class-validator, `forbidNonWhitelisted`):

| Param | Rule |
|---|---|
| `limit` | int 1–50, default 30 |
| `cursor` | opaque base64url of `(occurred_at, id)` signed with HMAC (tamper → 400) |
| `q` | string 2–64 chars, trimmed; matched against counterparty/merchant with `pg_trgm` |
| `from`, `to` | ISO date; `to - from ≤ 731 days`; default last 24 months |
| `minAmount`, `maxAmount` | decimal strings `^\d{1,15}(\.\d{1,2})?$`, absolute value |
| `type` | `credit` \| `debit` \| `bill` \| `transfer` \| `card` |
| `status` | optional `pending` \| `completed` \| `failed` \| `reversed` |
| `category` | optional, comma-separated category keys from `GET /v1/categories` (owned by insights, [11](11-insights.md)); filtered via the `category_key` column the projector copies into the read model (no cross-module join) |

Response:
```json
{
  "data": [{
    "id": "0193…",
    "occurredAt": "2026-11-14T04:05:00Z",
    "direction": "credit",
    "amount": { "amount": "350000.00", "currency": "PKR" },
    "counterparty": { "name": "Systems Ltd", "maskedAccount": "•••• 1182", "bank": "MEZN" },
    "description": "Monthly payroll",
    "rail": "raast",
    "type": "transfer",
    "category": { "key": "income_salary", "label": "Salary" },
    "status": "completed"
  }],
  "nextCursor": "eyJ…"
}
```
Keyset pagination guarantees no duplicates/gaps when new items arrive during scrolling (TC-ACC-02): new items have
a greater `(occurred_at, id)` and only appear on refresh.

### 5.4 `GET /v1/transactions/{id}`
```json
{
  "id": "0193…", "accountId": "0193…", "type": "bill", "direction": "debit",
  "amount": { "amount": "18450.00", "currency": "PKR" },
  "fee": { "amount": "0.00", "currency": "PKR" },
  "counterparty": { "name": "LESCO", "consumerNumber": "0928104819400" },
  "references": { "rrn": "602614857302", "stan": "849102", "aggregatorRef": "1B-77881" },
  "status": "completed",
  "timeline": [
    { "status": "initiated", "at": "2026-11-12T11:15:00Z" },
    { "status": "completed", "at": "2026-11-12T11:15:02Z" }
  ],
  "category": { "key": "utilities", "label": "Utilities", "source": "rule", "editable": true },
  "receiptAvailable": true,
  "paymentId": "0193…"
}
```
Timeline comes from `payment_events` (via `PaymentsService.getTimeline`, not by reading the table — rule 9).

### 5.5 Webhook `POST /hooks/partner/transactions`
mTLS + HMAC; persisted to `inbound_webhooks` (`UNIQUE(source, event_id)`), `200` after persist; worker posts
`LedgerService.postInbound({ partnerRef, accountRef, amount, direction, counterparty })` idempotent on `partnerRef`.

## 6. Data model

Owned by `accounts`: `customers`, `accounts`, `account_holders` (database.md §4). Owned by `ledger`:
`ledger_accounts`, `journal_entries`, `postings`, `account_balances`.

Read model (owned by `accounts`, rebuilt from events — may be truncated and replayed):
```sql
CREATE TABLE transactions_view (
  id              uuid PRIMARY KEY,                  -- = customer-facing transaction id
  account_id      uuid NOT NULL,
  customer_id     uuid NOT NULL,
  source_type     text NOT NULL CHECK (source_type IN ('payment','card_txn','inbound','fee','reversal')),
  source_id       uuid NOT NULL,
  occurred_at     timestamptz NOT NULL,
  direction       text NOT NULL CHECK (direction IN ('credit','debit')),
  amount          numeric(19,4) NOT NULL CHECK (amount > 0),
  currency        char(3) NOT NULL,
  type            text NOT NULL,
  rail            text,
  status          text NOT NULL CHECK (status IN ('initiated','pending','completed','failed','reversed')),
  counterparty_name text,
  counterparty_masked text,
  description     text,
  category_key   text,
  search_text     text GENERATED ALWAYS AS (lower(coalesce(counterparty_name,'') || ' ' || coalesce(description,''))) STORED,
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_type, source_id, account_id)
);
CREATE INDEX tv_account_time_idx ON transactions_view (account_id, occurred_at DESC, id DESC);
CREATE INDEX tv_search_trgm_idx ON transactions_view USING gin (search_text gin_trgm_ops);
CREATE INDEX tv_amount_idx ON transactions_view (account_id, amount);
CREATE INDEX tv_pending_idx ON transactions_view (account_id) WHERE status IN ('initiated','pending');
```
- Partition `transactions_view` by month on `occurred_at` once > 100 M rows (database.md §11).
- Redis: `bal:{accountId}` is **not** used for display in Phase 1 (always strong read); `tv:first:{accountId}` caches
  the first page 5 s, invalidated on `ledger.posted`.

## 7. Module internals

```
modules/accounts/
  accounts.controller.ts          # GET /v1/accounts, /accounts/:id/details
  transactions.controller.ts      # GET /v1/accounts/:id/transactions, /v1/transactions/:id
  accounts.service.ts             # list, details (decrypt via CryptoService)
  transactions.service.ts         # query validation, cursor sign/verify, assembling detail
  accounts.repository.ts  transactions-read.repository.ts (Drizzle, replica connection)
  projectors/transactions.projector.ts   # consumes ledger.posted, payment.status_changed, card.txn_*, insights.category_changed
  inbound/partner-transactions.webhook.controller.ts  partner-inbound.processor.ts
  dto/list-transactions.query.ts  dto/transaction.response.ts
common/money/money.ts             # Money VO: decimal.js-light, toApi(), fromApi(), no floats
```
- Projector is idempotent (UPSERT on unique key, ignores older `version`).
- Events consumed: `ledger.posted`, `payment.initiated|completed|failed|reversed`, `card.transaction_*`,
  `insights.category_changed`. Published: `account.inbound_credit_posted` (→ notifications NOT-1).
- Config: `HISTORY_PAGE_DEFAULT=30`, `HISTORY_MAX_RANGE_DAYS=731`, `HISTORY_SEARCH_MIN_CHARS=2`.

## 8. Failure handling & edge cases

| Case | Behaviour |
|---|---|
| Replica lag after transfer | Consistency token → primary fallback |
| Projector backlog | Detail endpoint falls back to payments service data; alert if lag > 30 s |
| Search with `%`/`_` | Escaped; trigram similarity threshold 0.2; `q` length limits prevent full scans |
| Huge date range | 400 `VALIDATION_FAILED` (> 731 days) |
| Partner webhook duplicate | `UNIQUE(source,event_id)` + ledger idempotency on `partnerRef` |
| Account under reconciliation mismatch | `flags.outgoingBlocked = true`; history still readable |
| Amount filter with min > max | 400 |

## 9. Observability & audit

- Logs: account ids ok; IBAN/account numbers masked; search `q` logged truncated (may contain names → hashed).
- Metrics: `history_query_duration_seconds{filtered}` (SLO p95 < 300 ms unfiltered / < 500 ms search),
  `projector_lag_seconds`, `inbound_postings_total`.
- Audit: `account.details_viewed` (full IBAN reveal). Plain list reads are not audited (volume) but access logs retained.

## 10. Acceptance checklist

- [ ] Available + ledger balance equal `account_balances` — TC-ACC-01
- [ ] 30/page, no dupes/gaps — TC-ACC-02
- [ ] Search + filters p95 < 500 ms on 2 years seeded — TC-ACC-03, TC-PERF-04
- [ ] Foreign account → 404 — TC-ACC-04, TC-SEC-01
- [ ] Detail with RRN/STAN + timeline — ACC-4 (DI-19)
- [ ] Row status present for pending/failed (DI-13)
- [ ] Hide balance stays client-side — TC-ACC-07

## 11. Open questions

| # | Question | Owner |
|---|---|---|
| OQ-05-1 | Partner pushes inbound movements in real time or only batch (E1)? Affects "within seconds" | Partner |
| OQ-05-2 | Ledger vs available difference: show holds list to user in Phase 1? | Product |
| OQ-05-3 | Card transactions feed format from processor (E2) | Partner |
