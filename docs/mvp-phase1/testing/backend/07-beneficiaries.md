# Backend Test Plan — 07 Beneficiaries and Title Fetch

**Module:** `beneficiaries` (+ `PaymentRailAdapter.titleFetch`) · **Spec:** [../../backend/07-beneficiaries.md](../../backend/07-beneficiaries.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [TRF-7](../../../requirements.md#14-transfers) | Add/edit/delete with title fetch; cooling-off (default 6 h) with reduced limit |
| TRF-2 | Title shown before confirm |
| [security.md T2/T6](../../../security.md#2-threat-model) | Title-fetch scraping limits; APP scam controls |

Endpoints: `POST /v1/title-fetch`, `GET/POST /v1/beneficiaries`, `PATCH/DELETE /v1/beneficiaries/{id}`.

## 2. Test approach

- **Unit:** account/IBAN/Raast ID validators (PK IBAN mod-97, 24 chars; Raast ID = mobile), name similarity scorer for mismatch warning, cooling-off calculator.
- **Integration:** Postgres (`beneficiaries` with `account_enc`, `account_hash`), Redis rate limits; mock rail adapters.
- **API e2e:** step-up (`428`) on add, BOLA, idempotency.
- **Contract:** partner sandbox title fetch for Raast and IBFT.

## 3. Mocks

`MockRaastAdapter.titleFetch`: `found(title)`, `notFound`, `timeout`, `5xx`. `MockIbftAdapter` same. Banks list fixture with codes.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-BEN-01 | Title fetch Raast | — | `{rail:"raast", accountOrRaastId:"03009876543"}` | `200 {title, maskedAccount, titleFetchToken}` | A | P0 | TC-TRF-12 |
| TC-BE-BEN-02 | Title fetch IBFT | bankCode | IBAN/account | `200` | A | P0 | — |
| TC-BE-BEN-03 | Not found | `notFound` | — | `404 ACCOUNT_NOT_FOUND` generic | A | P0 | — |
| TC-BE-BEN-04 | Adapter timeout | `timeout` | — | `504 UPSTREAM_TIMEOUT`; circuit breaker counts | I | P1 | TC-RES-04 |
| TC-BE-BEN-05 | Invalid IBAN | bad checksum, 22 chars | — | `400 VALIDATION_FAILED` before adapter call | U | P0 | — |
| TC-BE-BEN-06 | Title fetch rate limit | 20/hour/customer (spec value) | 21st | `429 Retry-After` | A | P0 | TC-SEC-12 |
| TC-BE-BEN-07 | Add beneficiary | title-fetch token | `POST /beneficiaries {titleFetchToken, nickname}` | `428 CHALLENGE_REQUIRED` (Phase 1 OTP) | A | P0 | — |
| TC-BE-BEN-08 | Add after OTP | challenge done, same Idempotency-Key | retry | `201`; row with `account_enc`, `account_hash`, `title` from fetch (not client), `cooling_until=now+6h` | I | P0 | — |
| TC-BE-BEN-09 | Client-supplied title ignored | body `title:"Other Name"` | add | `400` unknown field or ignored; title = fetched | A | P0 | TC-SEC-11 |
| TC-BE-BEN-10 | Title token tamper/expiry | modified or > 10 min old | add | `422 TITLE_TOKEN_EXPIRED` | A | P0 | — |
| TC-BE-BEN-11 | Name mismatch warning | user typed "Ali Raza", title "Usman Khan" | title fetch with `expectedName` | `meta.nameMatch:"mismatch"` | U | P1 | TC-TRF-12 |
| TC-BE-BEN-12 | Duplicate payee | same account_hash exists | add | `409 BENEFICIARY_EXISTS` returning existing id | A | P1 | — |
| TC-BE-BEN-13 | Idempotent add | same key twice parallel | — | one row; identical responses | I | P0 | TC-TRF-07 |
| TC-BE-BEN-14 | Key + different body | same key, other nickname | — | `409 IDEMPOTENCY_CONFLICT` | A | P0 | TC-TRF-08 |
| TC-BE-BEN-15 | List | 3 beneficiaries | GET | masked accounts, `coolingUntil`, `lastUsedAt`, sorted by last used | A | P0 | — |
| TC-BE-BEN-16 | Edit nickname | — | `PATCH {nickname}` | `200`; account fields immutable | A | P0 | — |
| TC-BE-BEN-17 | Edit account via PATCH | `{account:"…"}` | — | `400` unknown field | A | P0 | TC-SEC-11 |
| TC-BE-BEN-18 | Delete | — | DELETE | `204`; soft delete `deleted_at`; past payments still reference it | I | P0 | — |
| TC-BE-BEN-19 | BOLA | B token | GET/PATCH/DELETE A's | `404` | A | P0 | TC-SEC-01 |
| TC-BE-BEN-20 | Cooling-off limit | new payee | transfer above reduced limit (e.g., 10,000) | `422 BENEFICIARY_COOLING_OFF` with `meta.remaining`, `coolingUntil` | I | P0 | TC-TRF-11 |
| TC-BE-BEN-21 | Within reduced limit | new payee | transfer 5,000 | allowed | I | P0 | — |
| TC-BE-BEN-22 | Cooling-off ends | clock +6h | transfer 50,000 | normal limits | I | P1 | — |
| TC-BE-BEN-23 | Config change | `limit_rules` cooling 12 h | add | `cooling_until=+12h` (data-driven) | I | P1 | — |
| TC-BE-BEN-24 | Re-add deleted payee | deleted earlier | add again | new cooling-off applies | I | P1 | — |
| TC-BE-BEN-25 | Monitoring hook | new payee + large transfer within 1h | — | `monitoring_alerts` row rule `NEW_PAYEE_LARGE` | I | P1 | TC-ADM-05 |
| TC-BE-BEN-26 | Encryption | — | inspect | `account_enc` ciphertext; lookups by `account_hash` only | I | P0 | — |
| TC-BE-BEN-27 | Kill switch | "new beneficiaries" disabled | add | `503 FEATURE_DISABLED` friendly | I | P2 | — |
| TC-BE-BEN-28 | Audit | add/delete | — | `audit_logs` rows | I | P1 | — |
| TC-BE-BEN-29 | Log masking | — | grep | No full account/IBAN/Raast ID | I | P0 | TC-SEC-09 |
| TC-BE-BEN-30 | Contract | sandbox | title fetch | mapping correct | C | P1 | — |

## 5. Example integration test

```ts
it('applies the reduced cooling-off limit to a new beneficiary', async () => {
  const s = await startStack({ clock: '2026-11-17T10:00:00Z' });
  const c = await s.seed.customerWithBalance('200000.00');
  const ben = await s.seed.beneficiary(c, { rail: 'raast' }); // cooling_until = +6h
  const res = await c.signed(request(s.http).post('/v1/transfers'))
    .set('Idempotency-Key', s.uuid())
    .send({ fromAccountId: c.accountId, rail: 'raast', beneficiaryId: ben.id, amount: { amount: '20000.00', currency: 'PKR' }, purposeCode: '0350' });
  expect(res.status).toBe(422);
  expect(res.body.code).toBe('BENEFICIARY_COOLING_OFF');
  expect(await s.db.count('payments', { customer_id: c.id })).toBe(0);
});
```

## 6. Exit criteria

P0 green; `beneficiaries` coverage ≥ **80%**; cooling-off cases in the payments 95% suite.
