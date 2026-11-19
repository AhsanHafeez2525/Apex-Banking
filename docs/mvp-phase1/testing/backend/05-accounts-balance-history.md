# Backend Test Plan — 05 Accounts: Balance, History, Search, Transaction Detail

**Modules:** `accounts`, `ledger` (read side), `payments` (detail/timeline) · **Spec:** [../../backend/05-accounts-balance-history.md](../../backend/05-accounts-balance-history.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [ACC-1](../../../requirements.md#13-accounts) | Available and ledger balance |
| ACC-2 | Cursor pagination, 30/page, newest first, amount/counterparty/category/status per item |
| ACC-3 | Search by text, amount range, date range, type; p95 < 500 ms on 2 years of data |
| ACC-4 | Detail with network ref (RRN/STAN), status timeline, receipt link |

Endpoints: `GET /v1/accounts`, `GET /v1/accounts/{id}/transactions`, `GET /v1/transactions/{id}`.

## 2. Test approach

- **Unit:** cursor encode/decode (opaque, signed, tamper-proof), filter DTO validation, money serialisation (string, 2 dp display, 4 dp storage).
- **Integration:** Testcontainers Postgres with `pg_trgm`; seeded 2 years × 5,000 txns for perf; read replica simulated by the same container.
- **API e2e:** BOLA, filters, problem+json.
- **Load:** k6 history p95 < 300 ms with 10M postings (TC-PERF-04, nightly perf env).

## 3. Fixtures

- `ledgerSeed.history(accountId, {count, from, to, mix})` creates real journal entries via `LedgerService` (never raw inserts) so balances are consistent.
- Counterparty names for search: `Al-Fatah Supermarket`, `LESCO`, `Shell`, Urdu-script names.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-ACC-01 | List accounts | 1 account | `GET /accounts` | `200`, `availableBalance`, `ledgerBalance` as strings `{amount,currency}` matching `account_balances` | A | P0 | TC-ACC-01 |
| TC-BE-ACC-02 | Balance with hold | Pending transfer 5,000 | GET | available = ledger − 5,000 | I | P0 | TC-ACC-01 |
| TC-BE-ACC-03 | Masked identifiers | — | GET | IBAN masked (`PK** **** **** 4829`); full IBAN only via explicit endpoint if spec allows | A | P0 | — |
| TC-BE-ACC-04 | Other customer's account | B token | `GET /accounts/{A}` & `/transactions` | `404` | A | P0 | TC-ACC-04 |
| TC-BE-ACC-05 | First page | 95 txns | `limit=30` | 30 items newest first; `nextCursor` non-null | I | P0 | TC-ACC-02 |
| TC-BE-ACC-06 | All pages | 95 txns | follow cursors | 4 pages (30,30,30,5); no dupes/gaps; last `nextCursor=null` | I | P0 | TC-ACC-02 |
| TC-BE-ACC-07 | New txns during paging | Page 1 read, then 3 new txns | page 2 | No duplicates (keyset on `(created_at,id)`) | I | P0 | TC-ACC-02 |
| TC-BE-ACC-08 | Same timestamp tie | 40 txns same `created_at` | paginate | Stable order by id; no loss | I | P0 | — |
| TC-BE-ACC-09 | Limit bounds | — | `limit=0`, `101`, `abc` | `400`; default 30 | A | P0 | — |
| TC-BE-ACC-10 | Cursor tamper | — | modified cursor | `400 INVALID_CURSOR` | A | P0 | — |
| TC-BE-ACC-11 | Cursor from other account | Cursor of A used on B | — | `400` / empty, no leakage | A | P0 | TC-SEC-01 |
| TC-BE-ACC-12 | Item fields | — | GET | each item: amount, direction, counterparty, category, status (`pending/completed/failed/reversed`) | A | P0 | — |
| TC-BE-ACC-13 | Text search | Seeded | `q=fatah` | Only Al-Fatah rows (trigram, case-insensitive) | I | P1 | TC-ACC-03 |
| TC-BE-ACC-14 | Amount range | — | `minAmount=1000&maxAmount=5000` | inclusive range; string decimals parsed exactly | I | P1 | TC-ACC-03 |
| TC-BE-ACC-15 | Date range | — | `from`/`to` ISO | inclusive from, exclusive to (documented); PKT boundary handled (UTC storage) | I | P1 | — |
| TC-BE-ACC-16 | Type filter | — | `type=debit|credit|bill|card` | correct subset | I | P1 | — |
| TC-BE-ACC-17 | Invalid filters | — | `minAmount=-1`, `from>to`, `maxAmount=1e9999` | `400 VALIDATION_FAILED` | A | P0 | TC-SEC-10 |
| TC-BE-ACC-18 | Injection in q | — | `q=' OR 1=1 --`, `%_` | treated literally; no 500 | A | P0 | TC-SEC-10 |
| TC-BE-ACC-19 | Search perf | 2 years seeded | 100 mixed queries | p95 < 500 ms; `EXPLAIN` uses `postings_account_time_idx` / GIN trgm | I | P1 | TC-ACC-03 |
| TC-BE-ACC-20 | Detail | Completed Raast txn | `GET /transactions/{id}` | RRN/STAN, timeline from `payment_events` ordered, receipt URL | A | P0 | — |
| TC-BE-ACC-21 | Detail pending | Pending | GET | timeline `initiated → pending`; no "failed" | A | P0 | TC-TRF-04 |
| TC-BE-ACC-22 | Detail BOLA | B token | A's txn id | `404` | A | P0 | TC-SEC-01 |
| TC-BE-ACC-23 | Unknown id | random UUIDv7 / non-uuid | GET | `404` / `400` | A | P1 | — |
| TC-BE-ACC-24 | Module boundary | — | static check | `accounts` repository never queries `payments` tables (eslint boundaries / dependency-cruiser) | U | P1 | — |
| TC-BE-ACC-25 | Read uses replica | Replica configured | GET history | query routed to replica; balance read from primary | I | P2 | — |
| TC-BE-ACC-26 | Blocked account | `status=blocked` | GET | still readable; flag `status:"blocked"` | A | P1 | — |
| TC-BE-ACC-27 | Auth failure | no token / expired | each endpoint | `401` | A | P0 | — |
| TC-BE-ACC-28 | Log masking | — | grep | No full IBAN/account numbers | I | P0 | TC-SEC-09 |
| TC-BE-ACC-29 | Load | 10M postings | k6 history | p95 < 300 ms | L | P1 | TC-PERF-04 |

## 5. Example integration test

```ts
it('paginates 95 transactions without duplicates while new ones arrive', async () => {
  const s = await startStack();
  const c = await s.seed.customerWithAccount();
  await s.ledgerSeed.history(c.accountId, { count: 95 });
  const seen = new Set<string>();
  let cursor: string | null = null; let pages = 0;
  do {
    const res = await request(s.http).get(`/v1/accounts/${c.accountId}/transactions`)
      .query({ limit: 30, ...(cursor && { cursor }) }).set(c.auth()).expect(200);
    if (pages === 0) await s.ledgerSeed.history(c.accountId, { count: 3 }); // arrive mid-paging
    res.body.data.forEach((t: { id: string }) => { expect(seen.has(t.id)).toBe(false); seen.add(t.id); });
    cursor = res.body.nextCursor; pages++;
  } while (cursor);
  expect(seen.size).toBe(95);
});
```

## 6. Exit criteria

- P0 green; `accounts` coverage ≥ **80%**; search p95 target met in perf env.
