# Backend Security — 08 Transfers (Own, Intra-bank, Raast, IBFT) & Receipts

**Features:** TRF-1…TRF-6, TRF-8 · **Modules:** `payments`, `ledger`, `limits`, `challenges`, `integrations/{raast,ibft}` · **Phase:** 1 (P0)
**Related:** [security.md §6, §8](../../../security.md#8-fraud-and-transaction-security) · [backend spec](../../backend/08-transfers.md) · [architecture.md §5.1](../../../architecture.md#51-outgoing-transfer-raast--ibft) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `POST /v1/transfers`, `GET /v1/transfers/{id}`, `GET /v1/transfers/{id}/receipt`, `GET /v1/limits`, `POST /v1/challenges/{id}/otp`. Workers: status inquiry (1/5/15 min), daily reconciliation, outbox relay.

| Data | Class |
|---|---|
| Amount, currency, balances | Financial |
| From/to account, Raast ID | PII (encrypted at rest, masked in receipts) |
| `Idempotency-Key`, request hash, stored response | Security |
| Network refs (RRN/STAN) | Financial |
| Purpose code, note | Compliance / user data |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Tampering | Double debit via retry/replay | Network drop + retry, double tap, captured request resent | T8 | API6 |
| Tampering | Race to overspend | Two transfers of 70% in parallel | T8 | API6 |
| Tampering | Amount manipulation | `"amount": "-500"`, float `0.1+0.2`, `"1e3"`, extra decimals | T6 | API3 |
| Tampering | Change `fromAccountId` to someone else's | BOLA on source account | T7 | API1 |
| Spoofing | ATO drains account | Stolen session, no signature | T1 | API2 |
| Elevation | Limit bypass | Split into many small transfers; set own limit via body | T2 | API6, API3 |
| Tampering | Reporting "failed" on unknown outcome → user retries → double payment | Timeout | T8 | API10 |
| Info disclosure | Receipt BOLA / unmasked receipt | `GET /transfers/{other}/receipt` | T7 | API1 |
| Repudiation | Customer disputes transfer | No proof of signature | — | — |
| Spoofing | Forged partner callback | Fake "success" callback | T6 | API10 |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Auth stack | JWT + DeviceGuard + SessionIdle + **DeviceSignatureGuard** (`method + path + sha256(body) + timestamp + nonce`) | V2.x L3 |
| C2 | Re-auth per transfer | Signature produced only after biometric/PIN on device; PIN-path transfers carry server-verified PIN proof | V2.x |
| C3 | Idempotency | `Idempotency-Key` UUID required; `UNIQUE (customer_id, idempotency_key)` on `idempotency_keys`; same key + same body hash → stored response (24 h); different body → 409 `IDEMPOTENCY_CONFLICT`; in-flight duplicate waits on row lock and returns same result | V11.x |
| C4 | DTO & money | Whitelist; `amount.amount` string `^\d{1,13}(\.\d{1,2})?$`, > 0; `currency` = `PKR`; parsed into `Money` (decimal, no float); `rail` enum; `purposeCode` in SBP list; note ≤ 140 chars | V5.1 |
| C5 | BOLA | `fromAccountId` must be owned by `:me` (`account_holders`); `beneficiaryId` owned by `:me`; own-account `toAccountId` owned by `:me` → else 404 | V4.2.1 |
| C6 | Limits | Per-tx, daily, monthly by channel/tier/product from `limit_rules`; cooling-off overlays (new device 24 h, new payee 6 h); checked in the same DB transaction as the hold using a locked `daily_usage` row (or SERIALIZABLE with retry) | V11.1 |
| C7 | Step-up | Above OTP threshold → 428 `CHALLENGE_REQUIRED` with `challengeId`; challenge bound to `payload_hash` of the transfer body; retry needs same key + `X-Challenge-Id`; OTP 3 tries, 120 s | V2.x |
| C8 | Ledger | Hold/settle/release only via `LedgerService` with `SELECT … FOR UPDATE` in account-ID order; available balance never < 0 | — |
| C9 | Unknown outcome | Timeout/5xx → `pending`, never `failed`; only `status()` retried, never `send()`; reconciliation resolves | V10.x |
| C10 | State machine | `initiated → pending → completed | failed → reversed`; transitions only in `PaymentStateMachine`; `payment_events` history | V1.x |
| C11 | Outbox | Payment status change + `payment.*` event in one transaction | — |
| C12 | Partner callbacks | mTLS + HMAC, event-id dedupe; outcome confirmed via `status()` before posting | V13.x |
| C13 | Rate limits | 30 transfers/hour/customer (api.md §5), plus amount limits | V11.1 |
| C14 | Fraud rules | Velocity, first payment to new payee > threshold, new device + new payee + large, failed PINs then transfer, just-under-limit → alert / hold for review / step-up | — |
| C15 | Receipts | BOLA-scoped; parties masked (`•••• 6543`), title shown; no internal IDs | V8.3 |
| C16 | Logging | Mask accounts; never log signature, OTP, idempotency stored response bodies containing PII | V7.1 |
| C17 | Audit | `payment.initiated`, `payment.completed/failed/reversed`, `challenge.created/completed`, `limit.exceeded` | V7.2 |
| C18 | Kill switch | Disable transfers per rail (`raast`, `ibft`) → 403 `RAIL_DISABLED` friendly problem | — |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-TRF-01 | Parallel duplicate | Same key ×10 in parallel (k6) | One payment, one debit, identical responses | P0 | TC-TRF-07 |
| TC-SEC-BE-TRF-02 | Key reuse new body | Same key, amount changed | 409 `IDEMPOTENCY_CONFLICT` | P0 | TC-TRF-08 |
| TC-SEC-BE-TRF-03 | Missing key | No `Idempotency-Key` | 400 | P0 | — |
| TC-SEC-BE-TRF-04 | Concurrent overspend | Two 70% transfers in parallel | One succeeds, one `INSUFFICIENT_FUNDS`; balance ≥ 0 | P0 | TC-TRF-09 |
| TC-SEC-BE-TRF-05 | Negative/zero amount | `-500`, `0`, `0.001`, `1e3`, `NaN` | 400 | P0 | TC-TRF-14 |
| TC-SEC-BE-TRF-06 | Numeric amount | `"amount": 5000.5` (number) | 400 (string required) | P0 | TC-TRF-14 |
| TC-SEC-BE-TRF-07 | Foreign source account | `fromAccountId` = B's account | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-TRF-08 | Foreign beneficiary | `beneficiaryId` of B | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-TRF-09 | No signature | Omit `X-Device-Signature` | 401 `INVALID_SIGNATURE` | P0 | TC-SEC-03 |
| TC-SEC-BE-TRF-10 | Body changed after signing | Sign body, alter amount (Burp) | 401 | P0 | TC-SEC-03 |
| TC-SEC-BE-TRF-11 | Replay after 61 s | Resend signed request | Rejected | P0 | TC-SEC-04 |
| TC-SEC-BE-TRF-12 | Step-up bypass | Above threshold, no challenge | 428; no hold placed | P0 | TC-TRF-10 |
| TC-SEC-BE-TRF-13 | Challenge payload swap | Complete OTP for 60k, retry with 600k + same challenge | Rejected (payload hash mismatch) | P0 | — |
| TC-SEC-BE-TRF-14 | Limit splitting | 100 × just-under-limit transfers | Daily limit enforced; monitoring alert | P0 | TC-TRF-06 |
| TC-SEC-BE-TRF-15 | Limit race | Parallel transfers crossing daily limit | Total ≤ limit | P0 | TC-TRF-06 |
| TC-SEC-BE-TRF-16 | Mass assignment | Add `status`, `fee`, `limit`, `customerId` | 400 | P0 | TC-SEC-11 |
| TC-SEC-BE-TRF-17 | Timeout handling | Mock rail timeout | `pending`, never `failed`; `send` called once | P0 | TC-TRF-04 |
| TC-SEC-BE-TRF-18 | Forged callback | Partner callback with bad HMAC | Rejected; payment unchanged | P0 | TC-SEC-14 |
| TC-SEC-BE-TRF-19 | Receipt BOLA | A gets B's receipt | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-TRF-20 | Receipt masking | Inspect receipt JSON | Accounts masked, no internal IDs | P1 | TC-TRF-13 |
| TC-SEC-BE-TRF-21 | Transfer rate limit | 31 transfers/hour | 31st → 429 | P0 | TC-SEC-12 |
| TC-SEC-BE-TRF-22 | Cooling-off device | New device, PKR 25,001 | 422 | P0 | TC-AUTH-09 |
| TC-SEC-BE-TRF-23 | Kill switch | Disable Raast | Raast → 503 friendly; IBFT works | P1 | — |
| TC-SEC-BE-TRF-24 | Note injection | Note with SQL/HTML/RTL override | Stored as text, no 500 | P0 | TC-SEC-10 |
| TC-SEC-BE-TRF-25 | Logs | grep logs for full accounts, OTP, signatures | Absent | P0 | TC-SEC-09 |

## 5. Monitoring & detection

- Business alerts: failure rate > 2% in 5 min, pending older than 15 min, reconciliation mismatch (blocks outgoing on that account), ledger imbalance ≠ 0 (SEV1).
- Fraud monitoring alerts (ADM-5 queue) from rules in C14.
- Kill switches: per rail, freeze customer, revoke all sessions.

## 6. Release checklist

- [ ] Idempotency + concurrency integration tests (Testcontainers) green
- [ ] OTP threshold, limits, cooling-off approved by risk
- [ ] Partner callback mTLS certificates installed and pinned
- [ ] Reconciliation job running in staging against partner sandbox report
