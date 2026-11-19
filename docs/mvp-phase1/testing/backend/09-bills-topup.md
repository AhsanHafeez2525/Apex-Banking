# Backend Test Plan — 09 Bills and Mobile Top-up

**Modules:** `bills` (+ `payments` state machine, `ledger`, `limits`) · **Spec:** [../../backend/09-bills-topup.md](../../backend/09-bills-topup.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [BIL-1](../../../requirements.md#15-bills--top-up) | Catalogue by category + search; synced daily |
| BIL-2 | Inquiry → amount, due date, status |
| BIL-3 | Pay bill / top-up via same payment state machine + idempotency |
| BIL-4 | Saved billers with nickname; one-tap inquiry |

Endpoints: `GET /v1/billers`, `POST /v1/bills/inquiry`, `POST /v1/bills/payments`, `GET/POST/DELETE /v1/saved-billers`.

## 2. Test approach

- **Unit:** consumer-number validators per biller (regex/length from catalogue), inquiry → payable rules (unpaid / partial / paid / overdue with late surcharge), top-up amount denominations.
- **Integration:** Postgres + Redis; `MockBillAggregatorAdapter`; catalogue sync worker; status job.
- **API e2e:** idempotency, BOLA, auth.
- **Contract:** 1LINK 1Bill / Kuickpay sandbox.

## 3. Mocks

`MockBillAggregator`: `syncCatalogue(fixture)`, `inquiry` → `unpaid(amount,due)`, `paid`, `notFound`, `expired`, `timeout`; `pay` → `success(ref)`, `failed`, `timeout`; `status` scripted.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-BIL-01 | Catalogue list | synced | `GET /billers?category=electricity` | grouped list, active only | A | P0 | — |
| TC-BE-BIL-02 | Catalogue search | — | `q=lesco` | LESCO first | A | P1 | — |
| TC-BE-BIL-03 | Daily sync upsert | fixture v1 → v2 (1 added, 1 disabled) | run sync | upserts; disabled hidden; no deletes of referenced billers | I | P0 | — |
| TC-BE-BIL-04 | Sync failure | aggregator down | run | previous catalogue kept; alert | I | P1 | — |
| TC-BE-BIL-05 | Inquiry unpaid | `unpaid(18450, 2026-11-25)` | POST inquiry | `200 {inquiryRef, amount, dueDate, status:"unpaid", consumerName(masked)}` | I | P0 | TC-BIL-01 |
| TC-BE-BIL-06 | Inquiry paid | `paid` | — | `status:"paid"`, `payable:false` | I | P0 | TC-BIL-02 |
| TC-BE-BIL-07 | Pay already-paid | paid inquiry | POST payment | `422 BILL_ALREADY_PAID`; no hold | I | P0 | TC-BIL-02 |
| TC-BE-BIL-08 | Consumer not found | `notFound` | — | `404 BILL_NOT_FOUND` | A | P0 | — |
| TC-BE-BIL-09 | Invalid consumer no | wrong length/letters | — | `400` before adapter call | U | P0 | — |
| TC-BE-BIL-10 | Pay bill success | unpaid | POST payment with Idempotency-Key | `completed`; aggregator ref; ledger hold→settle; outbox `payment.completed`; receipt has ref | I | P0 | TC-BIL-03 |
| TC-BE-BIL-11 | Amount from inquiry | client sends other amount for fixed bill | — | `422 AMOUNT_MISMATCH` (server uses inquiry amount) | A | P0 | — |
| TC-BE-BIL-12 | Inquiry ref expiry | inquiryRef > 15 min | pay | `409 INQUIRY_EXPIRED` | A | P1 | — |
| TC-BE-BIL-13 | Aggregator failed | `pay failed` | — | `failed`, hold released | I | P0 | — |
| TC-BE-BIL-14 | Aggregator timeout | `timeout` | — | `pending`; status job resolves; `pay` not re-sent | I | P0 | TC-BIL-04 |
| TC-BE-BIL-15 | Never double-paid | timeout then success on status | — | one aggregator payment, one debit | I | P0 | TC-BIL-04 |
| TC-BE-BIL-16 | Duplicate key parallel | — | 2 parallel same key | one payment | I | P0 | TC-TRF-07 |
| TC-BE-BIL-17 | Key different body | — | — | `409 IDEMPOTENCY_CONFLICT` | A | P0 | — |
| TC-BE-BIL-18 | Same bill, two keys | unpaid bill | pay twice with different keys sequentially | second `422 BILL_ALREADY_PAID` (unique on inquiryRef / bill id) | I | P0 | — |
| TC-BE-BIL-19 | Mobile top-up | valid number, 500 | POST | `completed`; same limits as transfers | I | P0 | TC-BIL-05 |
| TC-BE-BIL-20 | Top-up invalid | amount 7 / 100,000 / number invalid | — | `400` | A | P0 | — |
| TC-BE-BIL-21 | Limits apply | daily limit nearly used | pay bill | `422 LIMIT_EXCEEDED` with remaining | I | P0 | — |
| TC-BE-BIL-22 | Insufficient funds | — | pay | `422 INSUFFICIENT_FUNDS` | I | P0 | — |
| TC-BE-BIL-23 | Step-up threshold | amount > OTP threshold | pay | `428` | A | P1 | — |
| TC-BE-BIL-24 | Save biller | — | `POST /saved-billers {billerId, consumerNo, nickname}` | `201`; consumer no encrypted | A | P1 | TC-BIL-06 |
| TC-BE-BIL-25 | Saved biller one-tap inquiry | saved | inquiry by `savedBillerId` | works | I | P1 | TC-BIL-06 |
| TC-BE-BIL-26 | Saved biller duplicate | same biller+consumer | save | `409` | A | P2 | — |
| TC-BE-BIL-27 | BOLA saved billers / payments | B token | GET/DELETE A's | `404` | A | P0 | TC-SEC-01 |
| TC-BE-BIL-28 | Degraded mode | circuit open | inquiry | `503 UPSTREAM_UNAVAILABLE` with banner flag | I | P1 | TC-RES-04 |
| TC-BE-BIL-29 | Module boundary | — | static | `bills` uses `PaymentsService`/`LedgerService` APIs; no direct `payments` table writes | U | P0 | — |
| TC-BE-BIL-30 | Signature required | — | pay without device signature | `401` | A | P0 | TC-SEC-03 |
| TC-BE-BIL-31 | Log masking | — | grep | consumer number masked | I | P1 | TC-SEC-09 |
| TC-BE-BIL-32 | Contract | sandbox | catalogue/inquiry/pay/status | mapping correct | C | P0 | — |

## 5. Example integration test

```ts
it('resolves an aggregator timeout to completed without paying twice', async () => {
  const s = await startStack();
  const c = await s.seed.customerWithBalance('50000.00');
  s.mocks.bills.inquiry('unpaid', { amount: '18450.00', dueDate: '2026-11-25' });
  const inq = await request(s.http).post('/v1/bills/inquiry').set(c.auth()).send({ billerId: 'lesco', consumerNo: '09281048194000' }).expect(200);
  s.mocks.bills.pay('timeout'); s.mocks.bills.status(['unknown', 'success']);
  const pay = await c.signed(request(s.http).post('/v1/bills/payments')).set('Idempotency-Key', s.uuid()).send({ inquiryRef: inq.body.inquiryRef });
  expect(pay.body.status).toBe('pending');
  await s.workers.drainUntilIdle('payment-status');
  expect((await s.db.payment(pay.body.id)).status).toBe('completed');
  expect(s.mocks.bills.calls('pay')).toHaveLength(1);
});
```

## 6. Exit criteria

P0 green; `bills` coverage ≥ **80%**; payment paths count toward the 95% `payments` target.
