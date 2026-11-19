# Backend Security — 05 Accounts: Balance, History, Search & Transaction Detail

**Features:** ACC-1…ACC-4 · **Modules:** `accounts`, `ledger` (read), `payments` (read via service) · **Phase:** 1 (P0)
**Related:** [security.md §6](../../../security.md#6-api-and-backend-security) · [backend spec](../../backend/05-accounts-balance-history.md) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `GET /v1/accounts`, `GET /v1/accounts/{id}/transactions?q&from&to&minAmount&maxAmount&type&cursor&limit`, `GET /v1/transactions/{id}`.

| Data | Class | Notes |
|---|---|---|
| Balances (available, ledger) | Financial | From `account_balances` via `LedgerService` |
| IBAN / account number | PII | Returned masked (`PK72 •••• 4829`) by default; full IBAN only on explicit `GET /v1/accounts/{id}/details` with re-auth (copy/share) |
| Counterparty names, notes | PII | Output-encoded; trigram search over our own data only |
| Network refs (RRN/STAN) | Financial | Shown on detail |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Info disclosure | BOLA on account/transactions | `GET /accounts/{other}/transactions` | T7 | API1 |
| Info disclosure | Excessive data exposure | Response includes `customerId`, partner refs, internal ledger IDs | T7 | API3 |
| Tampering | Cursor tampering | Forged cursor pointing to another account | T7 | API1 |
| DoS | Expensive search | `q=%` with 2-year range, `limit=100000` | T12 | API4 |
| Tampering | SQL injection in search | `q=' OR 1=1` | T6 | API8 |
| Info disclosure | Stale cache across users | Shared cache key without customer | T7 | API8 |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Auth | `JwtGuard` + `DeviceGuard` + `SessionIdleGuard` | V4.1 |
| C2 | BOLA | Every query joins `account_holders` with `customer_id = :me`; unknown or foreign → 404 `NOT_FOUND` | V4.2.1 |
| C3 | Signed cursors | Cursor = base64url(`{accountId, createdAt, id}`) + HMAC; verify HMAC and that `accountId` = path param | V4.2 |
| C4 | Query limits | `limit` 1–50 (default 30), date range ≤ 24 months, `q` 2–64 chars, amounts as decimal strings; statement timeout 2 s on search | V11.1, V5.1 |
| C5 | Parameterised SQL | Drizzle query builder; `ILIKE` with escaped `%`/`_`; pg_trgm index | V5.3.4 |
| C6 | Response DTOs | Explicit response serializers (`ClassSerializerInterceptor` / zod output schema); no internal IDs, no partner refs | V8.3.x |
| C7 | Masking | Account numbers masked in list/detail; full IBAN endpoint requires device signature + audit `account.iban_revealed` | V8.3 |
| C8 | Caching | Cache keys include `customerId`; `Cache-Control: no-store` on all responses | V8.2.1 |
| C9 | Rate limits | 120 req/min/device (api.md §5); search 30/min | V11.1 |
| C10 | Read replica | History reads may use replica; balance for money decisions always from primary inside `LedgerService` | — |
| C11 | Logging | Do not log query `q` values verbatim if they look like account numbers/CNIC (masking logger regex) | V7.1 |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-ACC-01 | BOLA account | Customer A `GET /accounts/{B}` | 404 | P0 | TC-SEC-01, TC-ACC-04 |
| TC-SEC-BE-ACC-02 | BOLA transactions | A lists `/accounts/{B}/transactions` | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-ACC-03 | BOLA transaction detail | A `GET /transactions/{B-txn}` | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-ACC-04 | Cursor forgery | Modify cursor `accountId` to B | 400 invalid cursor | P0 | — |
| TC-SEC-BE-ACC-05 | Cursor cross-use | Use A's valid cursor on another of A's accounts | 400 | P1 | — |
| TC-SEC-BE-ACC-06 | Limit abuse | `limit=100000` | 400 or capped at 50 | P0 | — |
| TC-SEC-BE-ACC-07 | Range abuse | `from=2000-01-01` | 400 (> 24 months) | P1 | — |
| TC-SEC-BE-ACC-08 | SQLi in `q` | `q=' OR 1=1--`, `q=%_%` | Only own matching rows; no 500 | P0 | TC-SEC-10 |
| TC-SEC-BE-ACC-09 | Amount injection | `minAmount=1e309`, `-1`, `abc` | 400 | P0 | TC-SEC-10 |
| TC-SEC-BE-ACC-10 | Excess data | Inspect JSON for `customerId`, `ledgerAccountId`, `partnerAccountRef` | Absent | P0 | — |
| TC-SEC-BE-ACC-11 | Full IBAN reveal | Call IBAN endpoint without signature | 401; with signature → audit row | P1 | TC-SEC-03 |
| TC-SEC-BE-ACC-12 | Cache headers | Inspect response headers | `Cache-Control: no-store` | P1 | — |
| TC-SEC-BE-ACC-13 | Search DoS | k6: 30 rps worst-case `q` over 2 years | p95 < 500 ms, no DB CPU saturation; 429 above limit | P1 | TC-ACC-03 |
| TC-SEC-BE-ACC-14 | Stored XSS in notes | Note `<img onerror=…>` then read via admin | Returned as plain text; admin escapes | P1 | — |
| TC-SEC-BE-ACC-15 | Unauthenticated | No token | 401 | P0 | TC-SEC-02 |

## 5. Monitoring & detection

- Alerts: 404 spikes per customer on `/accounts/*` (BOLA probing, > 20/min), unusual IBAN reveal rate.
- Read-only feature: no kill switch needed beyond customer freeze.

## 6. Release checklist

- [ ] BOLA automation (TC-SEC-01) covers all three routes
- [ ] Response serializers reviewed for leakage
- [ ] Cursor HMAC key in Secrets Manager
