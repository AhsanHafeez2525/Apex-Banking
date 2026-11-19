# Backend Test Plan — 11 Insights: Categorisation and Monthly Summary

**Module:** `insights` (outbox consumer) · **Spec:** [../../backend/11-insights.md](../../backend/11-insights.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [INS-1](../../../requirements.md#17-insights) | MCC + merchant rules; user re-categorise remembered per merchant |
| INS-2 | Donut by category + month-over-month; loads < 1 s |

Endpoints: `GET /v1/insights/monthly?month=`, `PATCH /v1/transactions/{id}/category`. Consumes `ledger.posted` / `payment.completed`.

## 2. Test approach

- **Unit:** `Categoriser` priority (user override > merchant rule > MCC > default `Other`), MCC table, merchant-key normaliser (`AL-FATAH #12 LHR` → `al-fatah`), MoM % calculation with decimal maths (zero prior month).
- **Integration:** Postgres (`transaction_categories`, `monthly_spend`), outbox relay delivering events; idempotent consumer table.
- **API e2e:** auth, BOLA, validation.

## 3. Fixtures

`cardTxnEvent({mcc, merchant, amount})`, `paymentCompletedEvent({type:'bill', biller})`. Seeded month with known totals per category.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-INS-01 | MCC grocery | MCC 5411 | consume | category `groceries`, source `mcc` | U | P1 | TC-INS-01 |
| TC-BE-INS-02 | Merchant rule beats MCC | rule `shell → fuel`, MCC 5999 | consume | `fuel`, source `rule` | U | P1 | — |
| TC-BE-INS-03 | Unknown MCC | 0000 | consume | `other` | U | P1 | — |
| TC-BE-INS-04 | Bill payment | biller category electricity | consume | `utilities` | U | P1 | — |
| TC-BE-INS-05 | Transfers / credits | outgoing P2P, salary credit | consume | `transfers` / `income` excluded from spend donut | U | P1 | — |
| TC-BE-INS-06 | Rollup updated | 3 txns | consume | `monthly_spend` rows sum exactly | I | P1 | TC-INS-03 |
| TC-BE-INS-07 | Duplicate event | same event id twice | consume | counted once (processed_events table) | I | P0 | TC-RES-05 |
| TC-BE-INS-08 | Out-of-order events | reversal before original | consume | final totals correct | I | P1 | — |
| TC-BE-INS-09 | Reversal | completed then reversed | consume | total decreases | I | P1 | — |
| TC-BE-INS-10 | Re-categorise | txn groceries | `PATCH {category:"dining"}` | txn `dining` source `user`; rollup moves amount; merchant override saved | I | P1 | TC-INS-02 |
| TC-BE-INS-11 | Override remembered | override exists | new txn same merchant | `dining` | I | P1 | TC-INS-02 |
| TC-BE-INS-12 | Invalid category | `"crypto"` | PATCH | `400` | A | P1 | — |
| TC-BE-INS-13 | PATCH BOLA | B token | A's txn | `404` | A | P0 | TC-SEC-01 |
| TC-BE-INS-14 | Mass assignment | `{category, amount}` | PATCH | `400` | A | P0 | TC-SEC-11 |
| TC-BE-INS-15 | Monthly summary | seeded | GET `month=2026-10` | categories with totals and %; totals = sum of postings per category | I | P1 | TC-INS-03 |
| TC-BE-INS-16 | MoM comparison | Sep + Oct seeded | GET | `changePct` correct; previous month 0 → `null` not Infinity | U | P1 | — |
| TC-BE-INS-17 | Percentages sum | rounding | GET | rounded %s sum to 100 (largest remainder) | U | P2 | — |
| TC-BE-INS-18 | Empty month | none | GET | `200` empty categories, totals `0.00` | A | P2 | — |
| TC-BE-INS-19 | Month validation | `2026-13`, future | GET | `400` | A | P1 | — |
| TC-BE-INS-20 | Performance | 2 years seeded | GET | p95 < 1 s (reads rollup only, no postings scan — `EXPLAIN`) | I | P1 | TC-INS-03 |
| TC-BE-INS-21 | Payment path isolation | insights consumer throws | complete transfer | transfer completes; event retried; DLQ after max | I | P0 | — |
| TC-BE-INS-22 | Module boundary | — | static | insights never queries `payments`/`postings` tables directly; uses event payloads | U | P1 | — |
| TC-BE-INS-23 | Auth failure | no token | both endpoints | `401` | A | P0 | — |
| TC-BE-INS-24 | Timezone | txn 2026-10-31T20:00Z | rollup | November (PKT) | U | P1 | — |
| TC-BE-INS-25 | Decimal exactness | 1,000 × 0.01 | rollup | `10.00` exactly | U | P0 | TC-LED-06 |

## 5. Example integration test

```ts
it('counts a duplicated outbox event only once in monthly_spend', async () => {
  const s = await startStack();
  const c = await s.seed.customerWithAccount();
  const evt = s.events.cardTxn({ customerId: c.id, mcc: '5411', merchant: 'AL-FATAH #12', amount: '1250.00' });
  await s.consumers.insights.handle(evt);
  await s.consumers.insights.handle(evt);
  const row = await s.db.one('select total from monthly_spend where customer_id=$1 and category=$2', [c.id, 'groceries']);
  expect(row.total).toBe('1250.0000');
});
```

## 6. Exit criteria

P1 cases green (insights is P1 priority in testing.md); idempotency (INS-07, INS-21) P0 green; coverage ≥ **80%**.
