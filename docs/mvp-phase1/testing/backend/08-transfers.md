# Backend Test Plan — 08 Transfers (Own, Intra-bank, Raast, IBFT) and Receipts

**Modules:** `payments`, `limits`, `ledger`, `challenges` · **Spec:** [../../backend/08-transfers.md](../../backend/08-transfers.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [TRF-1](../../../requirements.md#14-transfers) | Own/intra-bank ledger-only, final < 2 s |
| TRF-2 | Raast with title fetch; final or `pending` with push later |
| TRF-3 | IBFT; timeout → `pending` + reconciliation; never "failed" for a possibly-sent debit |
| TRF-4 | Idempotency 24 h; concurrent duplicates → one debit |
| TRF-5 | Per-txn/daily/monthly limits per channel, checked before hold; error shows remaining |
| TRF-6 | Review + PIN/biometric; OTP above threshold |
| TRF-8 | Receipt data with masked parties, reference |

Payment state machine: `initiated → (completed | failed | pending)`, `pending → (completed | failed)`, `completed → reversed`.
Endpoints: `POST /v1/transfers`, `GET /v1/transfers/{id}`, `GET /v1/transfers/{id}/receipt`, `GET /v1/limits`.
Flow reference: [architecture.md §5.1](../../../architecture.md#51-outgoing-transfer-raast--ibft).

## 2. Test approach

- **Unit:** `PaymentStateMachine` (all edges), `LimitsService` (per txn/day/month, channel, tier, cooling-off), amount parser (string → decimal, ≤ 2 dp input, > 0, max), purpose code validator, receipt mapper (masking).
- **Integration (core of this plan):** Testcontainers Postgres + Redis; real `LedgerService`; mock rail adapters; BullMQ status-inquiry job; outbox relay. Concurrency with `Promise.all` over separate DB connections.
- **API e2e:** headers (`Idempotency-Key`, device signature, challenge), problem+json codes.
- **Contract:** Raast / 1LINK partner sandbox: send, status, title fetch.
- **Load:** k6 50 TPS sustained 30 min, 200 TPS peak 5 min (TC-PERF-02/03); ledger balanced afterwards.

## 3. Fixtures and mock adapters

- `customerWithBalance(amount)`, `beneficiary(c,{rail, coolingOff:false})`, `limitRules(...)`.
- `MockRaastAdapter.send`: `success(networkRef)`, `failed(code)`, `timeout` (`unknown`), `delay(ms)`, `successAfterTimeout` (status later returns success). `status`: scripted sequence.
- `MockIbftAdapter`: same behaviours.
- Internal ledger accounts seeded: `suspense:raast`, `suspense:ibft`, `settlement:raast`, `settlement:1link`.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-TRF-01 | Own-account transfer | 2 own accounts | POST rail `internal` | `completed` < 2 s; one journal entry, 2 postings sum 0; both balances updated | I | P0 | TC-TRF-01 |
| TC-BE-TRF-02 | Intra-bank transfer | other customer same bank | POST | `completed`; receiver credited; both notified | I | P0 | TC-TRF-01 |
| TC-BE-TRF-03 | Raast success | `success` | POST | `initiated → completed`; hold (customer→suspense) then settle (suspense→settlement); `payment_events` 2 rows; outbox `payment.completed` | I | P0 | TC-TRF-02 |
| TC-BE-TRF-04 | Raast failure | `failed(AC01)` | POST | `failed`, `failure_code`; release entry restores available; `payment.failed` | I | P0 | TC-TRF-03 |
| TC-BE-TRF-05 | Raast timeout | `timeout` | POST | `200 {status:"pending"}`, never `failed`; hold kept; status job scheduled at 1, 5, 15 min | I | P0 | TC-TRF-04 |
| TC-BE-TRF-06 | Pending resolves success | timeout then status `success` | drain job | `completed`; push sent with final status | I | P0 | TC-TRF-04 |
| TC-BE-TRF-07 | Pending resolves failure | status `failed` | drain | `failed`; hold released | I | P0 | — |
| TC-BE-TRF-08 | Pending unknown after 15 min | status `unknown` ×3 | — | stays `pending`; listed for reconciliation; alert if > 15 min | I | P0 | — |
| TC-BE-TRF-09 | `send` never blindly retried | timeout | inspect adapter calls | `send` called once; only `status` retried | I | P0 | — |
| TC-BE-TRF-10 | IBFT success/fail/timeout | mock IBFT | same as 03–05 | same guarantees | I | P0 | TC-TRF-02..04 |
| TC-BE-TRF-11 | Insufficient funds | available < amount | POST | `422 INSUFFICIENT_FUNDS`; no payment row (or `failed` pre-hold per spec); no postings | I | P0 | TC-TRF-05 |
| TC-BE-TRF-12 | Per-transaction limit | rule max 100,000 | 100,000.01 | `422 LIMIT_EXCEEDED` `meta.limit`, `meta.remaining` | I | P0 | TC-TRF-06 |
| TC-BE-TRF-13 | Daily limit | used 480,000 of 500,000 | 25,000 | `422 LIMIT_EXCEEDED`, `remaining 20,000.00` | I | P0 | TC-TRF-06 |
| TC-BE-TRF-14 | Monthly limit | near monthly cap | — | `422` monthly | I | P0 | — |
| TC-BE-TRF-15 | Failed txns don't consume limit | failed 50,000 | check `/limits` | usage unchanged after release | I | P0 | — |
| TC-BE-TRF-16 | Pending consumes limit | pending 50,000 | `/limits` | counted | I | P0 | — |
| TC-BE-TRF-17 | Concurrent limit race | remaining 30,000 | 2× 20,000 parallel | one ok, one `LIMIT_EXCEEDED` (locked `daily_usage` row / SERIALIZABLE retry) | I | P0 | — |
| TC-BE-TRF-18 | Limits PKT day boundary | usage at 23:59 PKT | next txn 00:01 PKT | new day counters | U | P1 | — |
| TC-BE-TRF-19 | Duplicate key parallel | same key, same body ×2 parallel | — | one payment, one debit; identical responses | I | P0 | TC-TRF-07 |
| TC-BE-TRF-20 | Duplicate key sequential | after completion | resend | stored response returned, no adapter call | I | P0 | TC-TRF-04 |
| TC-BE-TRF-21 | Key + different body | same key, other amount | — | `409 IDEMPOTENCY_CONFLICT` | A | P0 | TC-TRF-08 |
| TC-BE-TRF-22 | Key after 24 h | clock +24h01m | resend | treated as new (documented) — or rejected per spec | I | P1 | — |
| TC-BE-TRF-23 | Missing key | — | POST without header | `400 IDEMPOTENCY_KEY_REQUIRED` | A | P0 | — |
| TC-BE-TRF-24 | Key scoped per customer | same key, two customers | — | both processed (`UNIQUE(customer_id, idempotency_key)`) | I | P1 | — |
| TC-BE-TRF-25 | Concurrent overspend | balance 100,000 | 2× 70,000 different keys parallel | one ok, one `INSUFFICIENT_FUNDS`; balance ≥ 0 | I | P0 | TC-TRF-09 |
| TC-BE-TRF-26 | Step-up above threshold | OTP threshold 50,000 | 60,000 | `428 CHALLENGE_REQUIRED`; no hold yet | A | P0 | TC-TRF-10 |
| TC-BE-TRF-27 | Retry after OTP | challenge approved | same key + `X-Challenge-Id` | completes once | I | P0 | TC-TRF-10 |
| TC-BE-TRF-28 | Challenge mismatch | approved for 60,000 | 61,000 with same challenge | `403 CHALLENGE_MISMATCH` | A | P0 | — |
| TC-BE-TRF-29 | Device signature required | — | no/forged signature | `401 INVALID_SIGNATURE` | A | P0 | TC-SEC-03 |
| TC-BE-TRF-30 | Cooling-off beneficiary | new payee | above reduced limit | `422 BENEFICIARY_COOLING_OFF` | I | P0 | TC-TRF-11 |
| TC-BE-TRF-31 | New-device cooling-off | device < 24 h | 25,001 | `422 LIMIT_EXCEEDED` reason new device | I | P0 | TC-AUTH-09 |
| TC-BE-TRF-32 | Amount validation | — | `"1,000.505"`, `-5`, `0`, `"abc"`, `1000` (number), `"1e3"` | `400`; only string decimals ≤ 2 dp accepted | U | P0 | TC-TRF-14 |
| TC-BE-TRF-33 | Currency | `USD` | — | `400 UNSUPPORTED_CURRENCY` | A | P0 | — |
| TC-BE-TRF-34 | Mass assignment | `status`, `customerId`, `fee` in body | — | `400` | A | P0 | TC-SEC-11 |
| TC-BE-TRF-35 | BOLA from-account | other customer's `fromAccountId` | — | `404` | A | P0 | TC-SEC-01 |
| TC-BE-TRF-36 | BOLA beneficiary / status / receipt | B ids | GET/POST | `404` | A | P0 | TC-SEC-01 |
| TC-BE-TRF-37 | Blocked account | account `blocked` or recon mismatch flag | POST | `403 ACCOUNT_BLOCKED` | I | P0 | — |
| TC-BE-TRF-38 | Kill switch per rail | Raast disabled | POST raast | `403 RAIL_DISABLED`; IBFT unaffected | I | P1 | — |
| TC-BE-TRF-39 | Rate limit | 31 transfers/hour | — | `429` | A | P0 | TC-SEC-12 |
| TC-BE-TRF-40 | Illegal transitions | completed→pending, failed→completed | direct service call | `STATE_CONFLICT`; no ledger change | U | P0 | — |
| TC-BE-TRF-41 | Outbox exactly-once | relay crash after publish before mark | restart relay | consumers dedupe by event id; one push, one SMS | I | P0 | TC-RES-05 |
| TC-BE-TRF-42 | Atomic hold + payment + outbox | inject failure after ledger insert | — | full rollback: no payment, no postings, no event | I | P0 | — |
| TC-BE-TRF-43 | Worker killed mid-payment | kill after hold commit, before network result | restart | payment `pending` → resolved by status job; no double posting | I | P0 | TC-RES-01 |
| TC-BE-TRF-44 | Receipt | completed | `GET /receipt` | amount, masked sender/receiver (`•••• 6543`), date PKT, RRN/STAN, status | A | P0 | TC-TRF-13 |
| TC-BE-TRF-45 | Receipt for pending | pending | GET | `status:"pending"`, no "failed" | A | P0 | — |
| TC-BE-TRF-46 | Limits endpoint | — | `GET /limits` | remaining per channel/period from `limit_rules` | A | P0 | — |
| TC-BE-TRF-47 | Monitoring rules | velocity 5 transfers/10 min | — | `monitoring_alerts` row | I | P1 | TC-ADM-05 |
| TC-BE-TRF-48 | Log masking | all flows | grep | no full IBAN/Raast ID, tokens, signatures | I | P0 | TC-SEC-09 |
| TC-BE-TRF-49 | Audit | create transfer | — | `audit_logs` `payment.created` with device_id, ip | I | P1 | — |
| TC-BE-TRF-50 | Rail contract | sandbox | send/status/title | outcomes mapped | C | P0 | — |
| TC-BE-TRF-51 | Load sustained | 50 TPS × 30 min | k6 | error < 0.1%; ledger zero-sum check passes | L | P0 | TC-PERF-02 |
| TC-BE-TRF-52 | Load peak | 200 TPS × 5 min | k6 | intra-bank p95 < 2 s | L | P1 | TC-PERF-03 |

## 5. Example integration test

```ts
it('processes exactly one debit for parallel duplicates with the same Idempotency-Key', async () => {
  const s = await startStack();
  const c = await s.seed.customerWithBalance('100000.00');
  const ben = await s.seed.beneficiary(c, { rail: 'raast', coolingOff: false });
  s.mocks.raast.mode('success');
  const key = s.uuid();
  const body = { fromAccountId: c.accountId, rail: 'raast', beneficiaryId: ben.id, amount: { amount: '5000.00', currency: 'PKR' }, purposeCode: '0350' };

  const [a, b] = await Promise.all([1, 2].map(() =>
    c.signed(request(s.http).post('/v1/transfers')).set('Idempotency-Key', key).send(body)));

  expect(a.body).toEqual(b.body);
  expect(await s.db.count('payments', { customer_id: c.id })).toBe(1);
  expect(s.mocks.raast.calls('send')).toHaveLength(1);
  expect(await s.ledger.available(c.accountId)).toBe('95000.0000');
  await s.ledger.assertZeroSum();
});
```

## 6. Exit criteria

- All P0 green; `payments` and `limits` branch coverage ≥ **95%**.
- TC-BE-TRF-05, -19, -25, -41, -43 run on every PR (must-have list in [tests/README.md](../../../../tests/README.md)).
- Load test passes before release with ledger balanced.
