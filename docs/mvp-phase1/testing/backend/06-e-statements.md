# Backend Test Plan — 06 e-Statements

**Module:** `statements` (+ worker) · **Spec:** [../../backend/06-e-statements.md](../../backend/06-e-statements.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

[ACC-5](../../../requirements.md#13-accounts): any of the last 24 months; generated async; push when ready; PDF via signed URL valid 5 min.
Endpoints: `POST /v1/accounts/{id}/statements {month}` → `202`; `GET /v1/statements/{id}`. Event `statement.ready`.
States: `requested → generating → ready | failed`.

## 2. Test approach

- **Unit:** month validation (`YYYY-MM`, within last 24 full months, not current month unless spec allows partial), opening/closing balance calculator, PDF data mapper.
- **Integration:** Testcontainers Postgres + Redis + LocalStack S3; BullMQ `statements` worker in-process; PDF parsed back with `pdf-parse` to assert totals.
- **API e2e:** BOLA, auth, idempotency of repeat requests.

## 3. Fixtures and mocks

- `ledgerSeed.month(accountId, '2026-10', {credits, debits})` with known totals.
- `MockPushChannel`; LocalStack bucket `statements` SSE-KMS.
- Fixed clock `2026-11-17`.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-STM-01 | Request statement | Oct data | `POST {month:"2026-10"}` | `202 {statementId, status:"requested"}`; job queued | A | P0 | TC-ACC-05 |
| TC-BE-STM-02 | Generation | Job runs | drain | status `ready`; S3 object SSE-KMS; `statements.s3_key` set; outbox `statement.ready` once | I | P0 | TC-ACC-05 |
| TC-BE-STM-03 | Totals match ledger | Known postings | parse PDF | opening + credits − debits = closing = recomputed from postings | I | P0 | TC-ACC-05 |
| TC-BE-STM-04 | Push when ready | — | relay | push queued with deep link, no amounts in payload | I | P0 | — |
| TC-BE-STM-05 | Download URL | ready | `GET /statements/{id}` | `downloadUrl` pre-signed, `expiresIn ≤ 300` | A | P0 | — |
| TC-BE-STM-06 | URL expiry | URL issued | fetch at +301 s | `403` from S3 | I | P1 | TC-ACC-06 |
| TC-BE-STM-07 | Not ready | generating | GET | `status:"generating"`, no URL | A | P0 | — |
| TC-BE-STM-08 | Month 24 back | clock Nov 2026 | `2024-11` | accepted | U | P0 | — |
| TC-BE-STM-09 | Month 25 back / future | — | `2024-10`, `2026-12` | `400 VALIDATION_FAILED` | U | P0 | — |
| TC-BE-STM-10 | Malformed month | — | `2026-13`, `Oct`, `2026-1` | `400` | A | P0 | — |
| TC-BE-STM-11 | Duplicate request | `ready` exists for month | POST again | returns existing statement (no regenerate) or new id per spec; never two jobs running | I | P1 | — |
| TC-BE-STM-12 | Parallel requests | — | 5 concurrent POST same month | one generation job (unique `(account_id, period)` in-flight) | I | P0 | — |
| TC-BE-STM-13 | Worker crash | kill worker mid-job | restart | job retried; single S3 object; status consistent | I | P1 | TC-RES-01 |
| TC-BE-STM-14 | Generation failure | S3 put fails ×N | — | `failed` after retries; customer notified; can retry | I | P1 | — |
| TC-BE-STM-15 | Empty month | no txns | generate | PDF with opening = closing, "no transactions" | I | P2 | — |
| TC-BE-STM-16 | BOLA request | B token, A account | POST | `404` | A | P0 | TC-SEC-01 |
| TC-BE-STM-17 | BOLA download | B token, A statement | GET | `404` | A | P0 | TC-SEC-01 |
| TC-BE-STM-18 | PDF content masking | — | parse | account number masked except last 4 per spec; CNIC absent | I | P0 | — |
| TC-BE-STM-19 | Pending txns | pending at month end | generate | listed as pending or excluded per spec; totals still balance | I | P1 | — |
| TC-BE-STM-20 | Timezone boundary | txn at 2026-10-31T19:30Z (= Nov 1 PKT) | generate Oct | belongs to November (statement in PKT) | I | P1 | — |
| TC-BE-STM-21 | Rate limit | 10 requests/min | — | `429` | A | P1 | TC-SEC-12 |
| TC-BE-STM-22 | Auth failure | no token | both endpoints | `401` | A | P0 | — |
| TC-BE-STM-23 | Mass assignment | `{month, s3Key, status}` | POST | `400` | A | P0 | TC-SEC-11 |
| TC-BE-STM-24 | Log masking | — | grep | No signed URL query strings logged | I | P0 | TC-SEC-09 |
| TC-BE-STM-25 | Audit | download | — | `audit_logs` `statement.downloaded` | I | P2 | — |

## 5. Example integration test

```ts
it('generates a statement whose totals equal the ledger', async () => {
  const s = await startStack({ clock: '2026-11-17T10:00:00Z' });
  const c = await s.seed.customerWithAccount({ opening: '10000.00' });
  await s.ledgerSeed.month(c.accountId, '2026-10', { credits: ['50000.00'], debits: ['1250.50', '300.25'] });
  const { body } = await request(s.http).post(`/v1/accounts/${c.accountId}/statements`).set(c.auth()).send({ month: '2026-10' }).expect(202);
  await s.workers.drain('statements');
  const st = await request(s.http).get(`/v1/statements/${body.statementId}`).set(c.auth()).expect(200);
  const pdf = await s.pdf.fromUrl(st.body.downloadUrl);
  expect(pdf.closingBalance).toBe('58449.25');
});
```

## 6. Exit criteria

P0 green; `statements` coverage ≥ **80%**; TC-BE-STM-03 must pass for every release.
