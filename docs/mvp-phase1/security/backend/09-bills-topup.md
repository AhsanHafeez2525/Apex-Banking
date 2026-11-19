# Backend Security — 09 Bills & Mobile Top-up

**Features:** BIL-1…BIL-4 · **Modules:** `bills`, `payments`, `ledger`, `integrations/bill-aggregator` · **Phase:** 1 (P0)
**Related:** [security.md](../../../security.md) · [backend spec](../../backend/09-bills-topup.md) · [integrations.md §2.5](../../../integrations.md) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `GET /v1/billers?category&q`, `POST /v1/bills/inquiry`, `POST /v1/bills/payments` (Idempotency-Key), `GET/POST/DELETE /v1/saved-billers`. Workers: daily catalogue sync, bill status inquiry.

| Data | Class |
|---|---|
| Consumer number / mobile number (top-up) | PII (encrypted in `saved_billers`, masked in logs) |
| Bill amount, due date, customer name on bill | Financial / PII |
| `inquiryRef` | Security (server-side, binds amount) |
| Aggregator API key | Secret |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Tampering | Pay a different amount than inquired | Client edits amount | T6 | API3 |
| Tampering | Double payment on aggregator timeout | Retry after timeout | T8 | API10 |
| Info disclosure | Bill inquiry scraping | Enumerate consumer numbers to harvest names/addresses | T6 | API6, API4 |
| Info disclosure | BOLA on saved billers / bill payments | Other customer's saved billers | T7 | API1 |
| Spoofing | Malicious catalogue data | Aggregator returns HTML/JS in biller name | T11 | API10 |
| DoS | Inquiry flooding | Burst inquiries | T12 | API4 |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Auth | JWT + device guard; payment requires `X-Device-Signature` | V4.x |
| C2 | Inquiry binding | Inquiry result stored server-side (Redis `bill:inquiry:{id}`, TTL 15 min) bound to customer; payment references `inquiryId`; amount must equal due amount (or be within biller's allowed partial range) | V5.x |
| C3 | Same payment rules as transfers | Idempotency-Key, limits, step-up threshold, ledger hold → aggregator `pay` → settle/release; timeout → `pending` + status job; never re-`pay` | — |
| C4 | Already-paid | Aggregator status `paid` → 422 `BILL_ALREADY_PAID`, no hold | — |
| C5 | Rate limits | Inquiry 20/hour/customer; payments 30/hour (shared transfer bucket) | V11.1 |
| C6 | BOLA | `saved_billers`, `bill_payments` scoped to `:me` | V4.2.1 |
| C7 | Catalogue sanitisation | Sync job validates schema, strips markup, logos fetched and re-hosted from allowlisted domain only, size-limited | V5.2, V12.x |
| C8 | DTO | `consumerNo` per biller regex from catalogue; top-up number `^03\d{9}$`; amount string decimal; whitelist | V5.1 |
| C9 | Encryption | Consumer numbers in `saved_billers` encrypted + hash for dedupe | V6.x |
| C10 | Vendor minimisation | Aggregator receives consumer number, amount, our payment ID — no customer name/CNIC | V8.3 |
| C11 | Degraded mode | Circuit breaker open → bills disabled with in-app banner, no silent failures | — |
| C12 | Logging & audit | Mask consumer no (last 4); audit `bill.inquiry`, `bill.payment_*`, `saved_biller.added/deleted` | V7.x |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-BIL-01 | Amount tampering | Pay with amount ≠ inquired | 422 / 400 | P0 | TC-SEC-11 |
| TC-SEC-BE-BIL-02 | Foreign inquiryId | Use B's inquiry ID | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-BIL-03 | Expired inquiry | Pay after 15 min | 409 `INQUIRY_EXPIRED` | P1 | — |
| TC-SEC-BE-BIL-04 | Duplicate payment | Same key ×5 parallel | One aggregator `pay`, one debit | P0 | TC-TRF-07 |
| TC-SEC-BE-BIL-05 | Timeout no double pay | Mock timeout, user retries with new key | Second blocked as `pending` exists for same inquiry (`UNIQUE (inquiry_id) WHERE status IN (initiated,pending,completed)`) | P0 | TC-BIL-04 |
| TC-SEC-BE-BIL-06 | Already paid | Inquiry on paid bill then pay | 422; no hold | P0 | TC-BIL-02 |
| TC-SEC-BE-BIL-07 | Inquiry scraping | 21 inquiries/hour | 429 | P0 | TC-SEC-12 |
| TC-SEC-BE-BIL-08 | Saved billers BOLA | DELETE B's saved biller | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-BIL-09 | Catalogue XSS | Mock aggregator biller name `<script>` | Sanitised before storage | P1 | — |
| TC-SEC-BE-BIL-10 | Consumer number injection | `consumerNo` = `' OR 1=1`, 500 chars | 400 | P0 | TC-SEC-10 |
| TC-SEC-BE-BIL-11 | No signature on pay | Omit signature | 401 | P0 | TC-SEC-03 |
| TC-SEC-BE-BIL-12 | Limits apply to top-up | Top-up crossing daily limit | 422 `LIMIT_EXCEEDED` | P0 | TC-BIL-05 |
| TC-SEC-BE-BIL-13 | Outbound minimisation | Inspect mock aggregator requests | No name/CNIC | P1 | — |
| TC-SEC-BE-BIL-14 | Aggregator key exposure | Trigger aggregator error | No key/URL in response or logs | P0 | TC-SEC-17 |

## 5. Monitoring & detection

- Alerts: aggregator error rate, pending bill payments > 15 min, inquiry 429s per customer.
- Kill switch: disable bills / top-up per aggregator.

## 6. Release checklist

- [ ] Inquiry-bound amount enforced
- [ ] Unique constraint preventing parallel payments per inquiry migrated
- [ ] Catalogue sanitisation tested with malicious fixtures
