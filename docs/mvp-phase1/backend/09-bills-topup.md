# Backend 09 — Bills and mobile top-up

**Phase:** 1 (P0) · **Requirements:** BIL-1, BIL-2, BIL-3, BIL-4 · **Module:** `bills` (payments run through `payments` + `ledger`)
**Related:** [08-transfers.md](08-transfers.md) · [15-ledger-and-money-core.md](15-ledger-and-money-core.md) · [../frontend/09-bills-topup.md](../frontend/09-bills-topup.md) · [../design-issues.md](../design-issues.md) (DI-17) · [../../integrations.md §2.5](../../integrations.md#25-billaggregatoradapter)

---

## 1. What

Customers pay utility bills (electricity, gas, water, internet, telephone) and buy mobile top-ups through a bill aggregator (1LINK 1Bill or Kuickpay, TBD) behind `BillAggregatorAdapter`.

- **Catalogue (BIL-1):** billers grouped by category, searchable, synced daily from the aggregator.
- **Inquiry (BIL-2):** consumer number → amount, due date, status (`unpaid`, `paid`, `partially_paid`, `overdue`).
- **Pay / top-up (BIL-3):** same payment state machine, idempotency, limits and step-up as transfers (rail `bill_aggregator`, `type = bill | topup`).
- **Saved billers (BIL-4):** nickname + one-tap inquiry.

Design gaps the backend covers (DI-17): catalogue with categories and search, consumer-number validation per biller, saved billers, top-up as its own flow, an explicit `BILL_ALREADY_PAID` state, PIN/biometric confirmation via device signature, and `pending` receipts. The consumer reference returned by the aggregator is the single source shown on the inquiry, detail and receipt (fixes the inconsistent reference in screens 12 and 14).

## 2. Use cases

| # | Scenario | Result |
|---|---|---|
| UC-1 | Browse "Electricity" → LESCO → enter reference → inquiry | Amount, due date, customer name (masked), status |
| UC-2 | Pay the inquired bill | `completed`, receipt with aggregator reference |
| UC-3 | Inquiry on an already-paid bill | `BILL_ALREADY_PAID`, pay blocked |
| UC-4 | Aggregator times out on pay | `pending`; status job resolves; never paid twice |
| UC-5 | Mobile top-up PKR 500 to Jazz number | `completed`; counts against the same limits as transfers |
| UC-6 | Save biller "Home electricity" and re-open | One-tap inquiry |
| UC-7 | Daily catalogue sync removes a biller | Biller `inactive`; saved billers show "not available" |
| UC-8 | Aggregator down | Circuit breaker open; `GET /v1/billers` returns `serviceStatus: "degraded"`; pay returns `503` before hold |

## 3. Life cycle

### 3.1 Inquiry (stateless, cached)

```
POST /v1/bills/inquiry { billerId, consumerNo }
  -> validate consumerNo against biller.regex
  -> cache hit bill:inq:{billerId}:{hash(consumerNo)} (TTL 5 min)? return
  -> adapter.inquiry() -> map -> store inquiry row (inquiryRef) -> return
```

An `inquiryRef` (our UUID, server-side row) binds the later payment to the exact amount and due date returned. The payment can only use an inquiry that is unused and less than 15 min old.

### 3.2 Payment state machine

Identical to [15 §8](15-ledger-and-money-core.md#8-payment-state-machine) (`initiated → completed | failed | pending → completed | failed`). Bill-specific rule: a bill payment can be reversed only by the aggregator's refund file (ops reversal, maker-checker).

| From | To | Trigger | Ledger |
|---|---|---|---|
| — | `initiated` | Valid inquiry, limits OK | hold `customer → suspense:bills` |
| `initiated` | `completed` | `adapter.pay` success | settle `suspense:bills → settlement:aggregator` |
| `initiated` | `failed` | aggregator rejected | release |
| `initiated` | `pending` | timeout/5xx | none |
| `pending` | `completed`/`failed` | `adapter.status(paymentId)` / recon | settle / release |

### 3.3 Sequence — pay bill

```
App           BillsController     BillsService       PaymentsService(shared)    Ledger     Aggregator
 | POST /v1/bills/payments (Idempotency-Key, signature) { inquiryRef, fromAccountId, amount }
 |------------->|----------------->| load inquiry (owned, unused, fresh, status unpaid)
 |              |                  | amount within inquiry rules (exact unless partialAllowed)
 |              |                  |--> createPayment(type=bill, rail=bill_aggregator)
 |              |                  |        limits.check, challenge?, BEGIN hold + outbox COMMIT
 |              |                  |        adapter.pay({ inquiryRef, amount, paymentId }) -------------->|
 |              |                  |        outcome -> settle/release/pending                             |
 |              |                  | mark inquiry used (same tx as payment insert), bill_payments row
 |<-------------| 201/202 { paymentId, status, aggregatorRef }
```

## 4. UI contract

| Screen | API |
|---|---|
| Bills home: categories grid + search (DI-17) | `GET /v1/billers?category=&q=` |
| Saved billers list | `GET /v1/saved-billers` |
| Consumer number entry with biller-specific hint | `biller.consumerNoLabel`, `consumerNoHint`, `consumerNoPattern` |
| Inquiry result incl. `BILL_ALREADY_PAID` / overdue | `POST /v1/bills/inquiry` |
| Pay confirm (biometric/PIN → signature; OTP if 428) | `POST /v1/bills/payments` |
| Top-up: operator, number, amount presets | `GET /v1/billers?category=mobile_topup`, `POST /v1/topups` |
| Receipt (completed/pending/failed) | `GET /v1/bills/payments/{id}/receipt` |

## 5. API

| Method | Path | Notes |
|---|---|---|
| GET | `/v1/billers?category=&q=&cursor=` | Active billers; `q` uses trigram search; returns `serviceStatus` |
| GET | `/v1/biller-categories` | Ordered list with icon keys |
| POST | `/v1/bills/inquiry` | `{ billerId, consumerNo }` — rate limit 20/min/customer |
| POST | `/v1/bills/payments` | Idempotency-Key + device signature |
| GET | `/v1/bills/payments/{id}` · `/receipt` | Owner only |
| POST | `/v1/topups` | `{ billerId, msisdn, amount, fromAccountId }`, idempotent + signed |
| GET | `/v1/saved-billers` | List |
| POST | `/v1/saved-billers` | `{ billerId, consumerNo, nickname }` (Idempotency-Key) |
| PATCH | `/v1/saved-billers/{id}` | `{ nickname }` |
| DELETE | `/v1/saved-billers/{id}` | Soft delete |

### 5.1 DTOs

```ts
class BillInquiryDto {
  @IsUUID(7) billerId: string;
  @IsString() @Length(4, 32) @Matches(/^[0-9A-Za-z\- ]+$/) consumerNo: string; // also checked against biller.pattern
}
class PayBillDto {
  @IsUUID(7) inquiryRef: string;
  @IsUUID(7) fromAccountId: string;
  @ValidateNested() @Type(() => MoneyDto) amount: MoneyDto;
}
class TopupDto {
  @IsUUID(7) billerId: string;              // operator
  @Matches(/^03\d{9}$/) msisdn: string;     // normalised from +92
  @ValidateNested() @Type(() => MoneyDto) amount: MoneyDto;  // within biller.minAmount..maxAmount
  @IsUUID(7) fromAccountId: string;
}
class SaveBillerDto { @IsUUID(7) billerId; @Length(4,32) consumerNo; @Length(1,30) @Matches(SAFE_TEXT) nickname; }
```

### 5.2 Inquiry response

```json
{
  "inquiryRef": "0193f6…",
  "biller": { "id": "…", "name": "LESCO", "category": "electricity" },
  "consumerNo": "09281048194",
  "customerName": "HAMZA T*****",
  "status": "unpaid",
  "amountDue": { "amount": "18450.00", "currency": "PKR" },
  "amountAfterDue": { "amount": "19370.00", "currency": "PKR" },
  "dueDate": "2026-11-25",
  "billingMonth": "2026-10",
  "partialAllowed": false,
  "expiresAt": "2026-11-17T10:30:00Z"
}
```

### 5.3 Errors

| HTTP | code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED`, `INVALID_CONSUMER_NO` | Pattern mismatch |
| 404 | `NOT_FOUND`, `BILL_NOT_FOUND` | Unknown biller / aggregator says no such consumer |
| 409 | `INQUIRY_USED`, `INQUIRY_EXPIRED` | Re-using or stale inquiry |
| 409 | `IDEMPOTENCY_CONFLICT` | Key reuse with different body |
| 422 | `BILL_ALREADY_PAID` | Inquiry status paid |
| 422 | `AMOUNT_MISMATCH` | Amount ≠ inquiry amount (non-partial biller) |
| 422 | `INSUFFICIENT_FUNDS`, `LIMIT_EXCEEDED` | As transfers |
| 428 | `CHALLENGE_REQUIRED` | Above OTP threshold |
| 503 | `UPSTREAM_UNAVAILABLE` | Aggregator circuit open (inquiry or before hold) |

## 6. Data model

```sql
CREATE TABLE billers (
  id               uuid PRIMARY KEY,
  aggregator_code  text NOT NULL UNIQUE,
  name             text NOT NULL,
  category         text NOT NULL CHECK (category IN ('electricity','gas','water','internet','telephone','mobile_topup','other')),
  consumer_no_label text NOT NULL,
  consumer_no_pattern text NOT NULL,
  partial_allowed  boolean NOT NULL DEFAULT false,
  min_amount       numeric(19,4), max_amount numeric(19,4),
  logo_key         text,
  status           text NOT NULL CHECK (status IN ('active','inactive')),
  synced_at        timestamptz NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX billers_category_idx ON billers (category) WHERE status = 'active';
CREATE INDEX billers_name_trgm ON billers USING gin (name gin_trgm_ops);

CREATE TABLE bill_inquiries (
  id              uuid PRIMARY KEY,           -- inquiryRef
  customer_id     uuid NOT NULL,
  biller_id       uuid NOT NULL REFERENCES billers(id),
  consumer_no_enc bytea NOT NULL,
  consumer_no_hash bytea NOT NULL,
  aggregator_ref  text,
  status          text NOT NULL,
  amount_due      numeric(19,4), amount_after_due numeric(19,4), currency char(3) NOT NULL,
  due_date        date,
  used_payment_id uuid UNIQUE,
  expires_at      timestamptz NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE bill_payments (
  payment_id      uuid PRIMARY KEY,           -- = payments.id (owned by payments)
  customer_id     uuid NOT NULL,
  biller_id       uuid NOT NULL REFERENCES billers(id),
  inquiry_id      uuid UNIQUE REFERENCES bill_inquiries(id),
  consumer_no_masked text NOT NULL,
  aggregator_ref  text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE saved_billers (
  id              uuid PRIMARY KEY,
  customer_id     uuid NOT NULL,
  biller_id       uuid NOT NULL REFERENCES billers(id),
  consumer_no_enc bytea NOT NULL,
  consumer_no_hash bytea NOT NULL,
  nickname        text NOT NULL,
  last_paid_at    timestamptz,
  deleted_at      timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX saved_billers_uq ON saved_billers (customer_id, biller_id, consumer_no_hash) WHERE deleted_at IS NULL;
```

Consumer numbers can identify a household address, so they are treated as PII: encrypted + HMAC hash, masked in logs and receipts except where the biller requires the full reference on the receipt (display only, from the decrypted value, never logged).

**Redis:** `bill:inq:{billerId}:{hash}` (5 min), `billers:cat:{category}` (1 h), `rl:billinq:{customerId}` (1 min), `cb:aggregator` (circuit breaker state).

## 7. Module internals

```
modules/bills/
  bills.module.ts
  billers.controller.ts  bills.controller.ts  topups.controller.ts  saved-billers.controller.ts
  billers.service.ts     bills.service.ts     saved-billers.service.ts
  billers.repository.ts  bill-inquiries.repository.ts  saved-billers.repository.ts
  dto/  events/ (bill.paid listener for saved_billers.last_paid_at)
  jobs/ catalogue-sync.processor.ts     # daily 03:00 PKT
        bill-status.processor.ts        # reuses payments status-inquiry pattern
integrations/bill-aggregator/
  bill-aggregator.adapter.ts (interface)  onelink-1bill.adapter.ts  bill-aggregator.mock.ts
```

- `BillsService` calls `PaymentsService.createPayment({ type: 'bill', rail: 'bill_aggregator', ... , executor: BillPaymentExecutor })` so idempotency, limits, challenge, hold and outbox logic are not duplicated.
- Catalogue sync upserts by `aggregator_code`, marks missing ones `inactive`, invalidates Redis, writes an audit entry with counts.
- Mock: consumer numbers ending `000` → `paid`, `404` → not found, `999` → pay times out then status success; top-up to numbers ending `0000` → failed.

## 8. Failure handling

| Failure | Behaviour |
|---|---|
| Aggregator timeout on pay | `pending`, status checks at 1/5/15 min, then daily recon; never call `pay` again |
| Aggregator says duplicate payment | Treat as `completed` if aggregator returns our `paymentId` |
| Inquiry timeout | `503 UPSTREAM_UNAVAILABLE`; nothing stored |
| Catalogue sync fails | Keep previous catalogue; alert after 2 consecutive failures |
| Biller inactive after saving | Saved biller returned with `available: false` |

## 9. Observability & audit

Metrics: `bill_inquiry_total{biller,result}`, `bill_payment_final_total{status}`, `aggregator_latency_ms`, `catalogue_sync_age_hours`. Audit: `bill.paid`, `topup.completed`, `saved_biller.created/deleted`. Logs mask consumer numbers to last 4.

## 10. Acceptance checklist

- [ ] Inquiry returns amount/due date/status (TC-BIL-01)
- [ ] Already paid blocks payment (TC-BIL-02)
- [ ] Pay → completed + aggregator reference on receipt (TC-BIL-03)
- [ ] Timeout → pending → resolved, never double-paid (TC-BIL-04)
- [ ] Top-up uses same limits (TC-BIL-05)
- [ ] Saved biller one-tap inquiry (TC-BIL-06)
- [ ] Idempotent retries (TC-TRF-07 pattern applied to bills)
- [ ] BOLA on saved billers / payments (TC-SEC-01)

## 11. Open questions

- Aggregator choice (1LINK 1Bill vs Kuickpay) and whether partial payments are allowed per biller.
- Convenience fee for bills/top-ups (partner pricing).
- Does the aggregator return the bill customer name, and may we show it (privacy)?
