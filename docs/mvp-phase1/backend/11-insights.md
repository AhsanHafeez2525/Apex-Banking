# Backend 11 — Insights (categorisation and monthly summary)

**Phase:** 1 (P0) · **Requirements:** INS-1, INS-2 · **Module:** `insights`
**Related:** [05-accounts-history.md](05-accounts-balance-history.md) · [../frontend/11-insights.md](../frontend/11-insights.md) · [../design-issues.md](../design-issues.md) (DI-19, DI-20) · [../../database.md](../../database.md)

---

## 1. What

- **Auto-categorisation (INS-1):** every posted customer debit/credit gets a category from (in priority order) the customer's own per-merchant override → merchant rules → MCC mapping → rail/type default. The customer can re-categorise a transaction; the choice is remembered for that merchant and applied to future transactions.
- **Monthly summary (INS-2):** donut by category plus month-over-month comparison, served from a rollup table in < 1 s.

The module is a pure **event consumer** (`ledger.posted`, `payment.completed`, `card_txn.posted`) — it never sits in the payment path and never reads other modules' tables (rule 9). It receives everything it needs in the event payload.

Design scope (DI-20): Phase 1 delivers the donut, category totals, inflow/outflow totals and MoM delta. Budgets, savings pace and proactive AI cards (screen 40) are Phase 2/3 and have **no** Phase 1 endpoints. DI-19: the transaction-detail "re-categorise" action is served by `PATCH /v1/transactions/{id}/category`.

## 2. Use cases

| # | Scenario | Result |
|---|---|---|
| UC-1 | Card purchase at a grocery MCC 5411 | Category `groceries`, source `mcc` |
| UC-2 | Raast transfer to a person | Category `transfers`, excluded from "spending" totals |
| UC-3 | User changes "Shell" from `fuel` to `transport` | This txn and future Shell txns → `transport`; rollups recalculated for affected months |
| UC-4 | Open Insights for Oct 2026 | Donut + totals + MoM vs Sep in < 1 s |
| UC-5 | Late-arriving event (reversal) | Rollup adjusted; totals always equal sum of categorised postings |

## 3. Life cycle

### 3.1 Categorisation pipeline

```
outbox relay ── ledger.posted / card_txn.posted ──▶ InsightsConsumer
   1. idempotency: processed_events(event_id) insert … ON CONFLICT DO NOTHING → skip if exists
   2. resolve merchant_key (normalised merchant name / counterparty hash)
   3. category = override(customer, merchant_key) ?? rule(merchant_key) ?? mcc_map(mcc) ?? default(type, rail)
   4. upsert transaction_categories (posting_id) with source
   5. monthly_spend += amount for (customer, month PKT, category, direction)
   all in one DB transaction
```

Category source state: `default → mcc → rule → user` (a `user` source is never overwritten by automation).

### 3.2 Re-categorise sequence

```
App ─ PATCH /v1/transactions/{id}/category { category } ─▶ InsightsController
   TransactionsReadService (accounts module, exported) confirms ownership → posting ids + merchant_key
   BEGIN
     update transaction_categories set category, source='user'
     upsert category_overrides(customer, merchant_key, category)
     adjust monthly_spend (old −, new +)
   COMMIT
   enqueue job recategorise-merchant(customer, merchant_key)  # back-applies to past non-user rows, max 24 months
```

## 4. UI contract

| UI (corrected design, screen 39 Phase 1 part) | API |
|---|---|
| Month switcher (last 24 months) | `GET /v1/insights/months` |
| Total spent, inflow, net, MoM % | `GET /v1/insights/monthly?month=` |
| Donut segments with label + amount + % (not colour only) | `categories[]` with `key`, `label`, `amount`, `share` |
| Tap category → filtered history | `GET /v1/accounts/{id}/transactions?category=` (accounts module) |
| Transaction detail "Change category" sheet | `GET /v1/categories`, `PATCH /v1/transactions/{id}/category` |

## 5. API

| Method | Path | Notes |
|---|---|---|
| GET | `/v1/categories` | Fixed list with keys, labels (i18n keys), icon keys |
| GET | `/v1/insights/months` | `{ "data": ["2026-11", "2026-10", …] }`: months (max 24 back) that have data; drives the month picker |
| GET | `/v1/insights/monthly?month=YYYY-MM&accountId=` | Summary; default current month, PKT boundaries |
| PATCH | `/v1/transactions/{id}/category` | `{ category, applyToMerchant: true }` — Idempotency-Key not needed (idempotent PUT-like), device signature not required (not money-moving) |

```ts
class MonthlyQueryDto { @Matches(/^\d{4}-(0[1-9]|1[0-2])$/) month: string; @IsOptional() @IsUUID(7) accountId?: string; }
class RecategoriseDto { @IsIn(CATEGORY_KEYS) category: CategoryKey; @IsOptional() @IsBoolean() applyToMerchant = true; }
```

Response:

```json
{
  "month": "2026-10",
  "currency": "PKR",
  "totalSpent": { "amount": "248500.00", "currency": "PKR" },
  "totalIn": { "amount": "420000.00", "currency": "PKR" },
  "net": { "amount": "171500.00", "currency": "PKR" },
  "previousMonthSpent": { "amount": "283700.00", "currency": "PKR" },
  "changePct": "-12.4",
  "categories": [
    { "key": "groceries", "label": "Groceries & dining", "amount": { "amount": "104370.00", "currency": "PKR" }, "share": "42.0", "count": 23 },
    { "key": "utilities", "label": "Utilities & bills", "amount": { "amount": "59640.00", "currency": "PKR" }, "share": "24.0", "count": 6 }
  ],
  "generatedAt": "2026-11-17T10:00:00Z"
}
```

Percentages are strings computed with decimal maths, rounded half-even to 1 dp; shares may not sum to exactly 100.0 and the app must not "fix" them. Transfers to own accounts are excluded from spend and inflow.

Errors: `400 VALIDATION_FAILED` (bad month, month > 24 months back), `404 NOT_FOUND` (transaction not owned), `422 CATEGORY_NOT_ALLOWED` (e.g. setting `salary` on a debit). Rate limit: recategorise 60/h/customer.

## 6. Data model

```sql
CREATE TABLE category_rules (           -- reference data, managed by ops (maker-checker)
  id uuid PRIMARY KEY, match_type text NOT NULL CHECK (match_type IN ('mcc','merchant_exact','merchant_prefix')),
  pattern text NOT NULL, category text NOT NULL, priority int NOT NULL DEFAULT 100,
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (match_type, pattern)
);

CREATE TABLE transaction_categories (
  posting_id    uuid PRIMARY KEY,         -- from ledger event (no FK across modules)
  customer_id   uuid NOT NULL,
  account_id    uuid NOT NULL,
  payment_id    uuid,
  merchant_key  text,
  mcc           char(4),
  direction     text NOT NULL CHECK (direction IN ('in','out')),
  amount        numeric(19,4) NOT NULL CHECK (amount >= 0),
  currency      char(3) NOT NULL,
  category      text NOT NULL,
  source        text NOT NULL CHECK (source IN ('default','mcc','rule','user')),
  posted_month  date NOT NULL,            -- first day of month, Asia/Karachi
  posted_at     timestamptz NOT NULL,
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tc_customer_month_idx ON transaction_categories (customer_id, posted_month);
CREATE INDEX tc_customer_merchant_idx ON transaction_categories (customer_id, merchant_key);

CREATE TABLE category_overrides (
  customer_id uuid NOT NULL, merchant_key text NOT NULL, category text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (customer_id, merchant_key)
);

CREATE TABLE monthly_spend (
  customer_id uuid NOT NULL, account_id uuid NOT NULL, month date NOT NULL,
  category text NOT NULL, direction text NOT NULL,
  total numeric(19,4) NOT NULL DEFAULT 0, txn_count int NOT NULL DEFAULT 0, currency char(3) NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (customer_id, account_id, month, category, direction)
);

CREATE TABLE insights_processed_events (event_id uuid PRIMARY KEY, processed_at timestamptz NOT NULL DEFAULT now());
```

The summary query reads `monthly_spend` only (index-only by PK prefix) → p95 well under 100 ms. Redis cache `ins:monthly:{customerId}:{accountId}:{month}` TTL 10 min, invalidated on any write to that month.

## 7. Module internals

```
modules/insights/
  insights.module.ts  insights.controller.ts  categories.controller.ts
  insights.service.ts  categoriser.service.ts  rollup.service.ts
  insights.repository.ts
  consumers/ ledger-posted.consumer.ts
  jobs/ recategorise-merchant.processor.ts  rollup-verify.processor.ts (nightly)
  data/ mcc-map.ts  categories.ts
```

- `categoriser.service.ts` is pure and unit-tested with a table of MCC/merchant cases.
- Nightly `rollup-verify` recomputes `monthly_spend` for the last 2 months from `transaction_categories` and alerts on differences.
- Merchant key normalisation: upper-case, strip digits/branch suffixes (`AL-FATAH #12 LHR` → `AL-FATAH`), max 64 chars.

## 8. Failure handling

| Failure | Behaviour |
|---|---|
| Duplicate event | `insights_processed_events` → skipped |
| Consumer crash mid-batch | Whole tx rolled back, event redelivered |
| Unknown MCC | `default` category `other` |
| Reversal event | Negative adjustment to the original category; row marked reversed |
| Insights backlog | Summary still served; `generatedAt` shows freshness |

## 9. Observability & audit

Metrics: `insights_consumer_lag_seconds`, `categorise_source_total{source}`, `insights_monthly_latency_ms`. Audit: `transaction.recategorised` (customer actor). Logs contain merchant keys but no account numbers.

## 10. Acceptance checklist

- [ ] Grocery MCC → Groceries (TC-INS-01)
- [ ] Override remembered for merchant (TC-INS-02)
- [ ] Totals equal postings per category; < 1 s (TC-INS-03)
- [ ] Consumer idempotent on redelivery (TC-RES-05 pattern)
- [ ] BOLA on recategorise (TC-SEC-01)

## 11. Open questions

- Final category list and Urdu labels (design + product).
- Do incoming partner transactions carry MCC and merchant name (E1)?
