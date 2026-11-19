# Backend Test Plan — 10 Debit Cards

**Module:** `cards` (+ `CardProcessorAdapter`) · **Spec:** [../../backend/10-cards.md](../../backend/10-cards.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [CRD-1](../../../requirements.md#16-cards-debit) | Last 4, expiry, status; no PAN stored |
| CRD-2 | Freeze/unfreeze on processor within 5 s, confirmed by push |
| CRD-3 | PIN via processor secure session; PIN never on our servers |
| CRD-4 | ATM, POS, e-commerce limits within bank max; international toggle |
| CRD-5 | Report lost: permanent block + replacement request |

Card states: `active ⇄ frozen`, `active|frozen → blocked_lost` (terminal), `→ replaced`.
Endpoints: `GET /v1/cards`, `POST /v1/cards/{id}/freeze|unfreeze|report-lost`, `PUT /v1/cards/{id}/controls`, `POST /v1/cards/{id}/pin-session`.

## 2. Test approach

- **Unit:** card state machine, controls validator vs bank maxima (`limit_rules`), response mapper (never exposes token).
- **Integration:** Postgres + Redis (controls cache); `MockCardProcessor`; outbox `card.status_changed`.
- **API e2e:** signature + biometric-gated actions, BOLA.
- **Contract:** processor sandbox.

## 3. Mocks

`MockCardProcessor`: `listCards`, `setStatus` → `ok(latencyMs)`, `fail`, `timeout`; `setControls`; `createPinSession` → `{url, expiresAt}`; `reportLost` → `{replacementRef}`. Records payloads for PAN-leak assertions.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-CRD-01 | List cards | 1 card | GET | `last4`, `expiryMonth/Year`, `status`, controls; no token/PAN | A | P0 | — |
| TC-BE-CRD-02 | Freeze | active | POST freeze (signed) | processor `setStatus(frozen)` once; DB `frozen`; outbox event; push queued; total < 5 s | I | P0 | TC-CRD-01 |
| TC-BE-CRD-03 | Unfreeze | frozen | POST unfreeze (signed, fresh auth) | `active` | I | P0 | TC-CRD-02 |
| TC-BE-CRD-04 | Freeze idempotent | frozen | freeze again | `200` no-op (or `409` per spec) — no second processor call | I | P1 | — |
| TC-BE-CRD-05 | Processor fails | `fail` | freeze | DB unchanged; `503 UPSTREAM_UNAVAILABLE`; user told to retry | I | P0 | — |
| TC-BE-CRD-06 | Processor timeout | `timeout` | freeze | status `freeze_pending`; retried; final state confirmed via push | I | P0 | — |
| TC-BE-CRD-07 | Freeze latency | `ok(4500)` / `ok(6000)` | — | p95 ≤ 5 s alert threshold metric emitted | I | P1 | — |
| TC-BE-CRD-08 | Report lost | active | POST report-lost | `blocked_lost` (terminal); replacement request row; outbox; push | I | P0 | TC-CRD-05 |
| TC-BE-CRD-09 | Unfreeze lost card | blocked_lost | unfreeze | `409 STATE_CONFLICT` | A | P0 | — |
| TC-BE-CRD-10 | Report lost twice | — | — | second `409`; one replacement | I | P0 | — |
| TC-BE-CRD-11 | Controls update | — | `PUT {atmLimit, posLimit, ecommerceLimit, ecommerce, international}` | processor updated; DB + Redis cache updated | I | P0 | — |
| TC-BE-CRD-12 | Above bank max | max POS 500,000 | posLimit 600,000 | `422 LIMIT_ABOVE_MAXIMUM` `meta.max` | A | P1 | TC-CRD-04 |
| TC-BE-CRD-13 | Invalid controls | negative, non-string amount, unknown field | — | `400` | A | P0 | TC-SEC-11 |
| TC-BE-CRD-14 | Controls on frozen/lost | lost | PUT | `409` | A | P1 | — |
| TC-BE-CRD-15 | PIN session | active | POST pin-session | `{url, expiresAt ≤ 5 min}` from processor; our API never receives PIN | A | P0 | — |
| TC-BE-CRD-16 | PIN not accepted by API | — | POST `{pin:"1234"}` to any card endpoint | `400` unknown field | A | P0 | — |
| TC-BE-CRD-17 | No PAN anywhere | run all card flows | scan DB, logs, API responses, outbox payloads, processor mock request bodies we send | only token + last4; regex for 13–19 digit Luhn-valid numbers finds nothing | I | P0 | TC-CRD-03 |
| TC-BE-CRD-18 | Schema guard | — | migration | `cards` has no `pan`/`cvv` columns (schema test) | U | P0 | TC-CRD-03 |
| TC-BE-CRD-19 | BOLA | B token | every card endpoint with A's id | `404` | A | P0 | TC-SEC-01 |
| TC-BE-CRD-20 | Signature required | — | freeze/unfreeze/report-lost/controls without signature | `401` | A | P0 | TC-SEC-03 |
| TC-BE-CRD-21 | Concurrent freeze/unfreeze | — | parallel | final state consistent with last processor ack; row lock | I | P1 | — |
| TC-BE-CRD-22 | Security notification | controls/limit change | — | mandatory notification | I | P0 | TC-NOT-03 |
| TC-BE-CRD-23 | Audit | all actions | — | `audit_logs` rows with device id | I | P1 | — |
| TC-BE-CRD-24 | Sync from processor | processor shows `blocked` | sync job | DB updated; event emitted | I | P2 | — |
| TC-BE-CRD-25 | Auth failure | no token | all endpoints | `401` | A | P0 | — |
| TC-BE-CRD-26 | Contract | sandbox | setStatus/controls/pinSession/reportLost | ok | C | P0 | — |

## 5. Example integration test

```ts
it('freezes a card at the processor and never stores a PAN', async () => {
  const s = await startStack();
  const c = await s.seed.customerWithCard({ last4: '4829' });
  s.mocks.cards.setStatus('ok', { latencyMs: 300 });
  await c.signed(request(s.http).post(`/v1/cards/${c.cardId}/freeze`)).expect(200);
  expect((await s.db.card(c.cardId)).status).toBe('frozen');
  expect(s.mocks.cards.calls('setStatus')).toHaveLength(1);
  await s.assertNoPan({ db: true, logs: true, outbox: true });
});
```

## 6. Exit criteria

P0 green; `cards` coverage ≥ **80%**; TC-BE-CRD-17 must pass every release (PCI scope guard).
