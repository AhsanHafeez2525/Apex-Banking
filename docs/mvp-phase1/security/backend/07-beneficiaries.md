# Backend Security — 07 Beneficiaries & Title Fetch

**Feature:** TRF-7 (+ title fetch for TRF-2/3) · **Modules:** `beneficiaries`, `payments` (title-fetch adapter), `challenges`, `limits` · **Phase:** 1 (P0)
**Related:** [security.md §8](../../../security.md#8-fraud-and-transaction-security) · [backend spec](../../backend/07-beneficiaries.md) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `POST /v1/title-fetch`, `GET/POST /v1/beneficiaries`, `PATCH/DELETE /v1/beneficiaries/{id}`.

| Data | Class | Storage |
|---|---|---|
| Beneficiary account / IBAN / Raast ID | PII | `account_enc` + `account_hash` (dedupe per customer) |
| Account title | PII | `beneficiaries.title` (from network, not user) |
| Nickname | User data | Output-encoded |
| `cooling_until` | Security | Default now()+6 h, configurable in `limit_rules` |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Info disclosure | Title-fetch scraping | Bot enumerates Raast IDs (phone numbers) to harvest names | T6 | API6, API4 |
| Spoofing | APP scam payee | Fraudster coaches victim to add "safe account" | T2 | API6 |
| Spoofing | ATO adds mule payee | Session hijack → add payee → drain | T1 | API2 |
| Tampering | Client-supplied title | Body `{ title: "HBL Official" }` | T6 | API3 |
| Tampering | Edit beneficiary account after cooling-off | PATCH account number to bypass new-payee cooling | T2 | API3 |
| Info disclosure | BOLA on beneficiaries | `PATCH /beneficiaries/{other}` | T7 | API1 |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Auth | JWT + device guard; **add** requires `X-Device-Signature` and, Phase 1, an OTP step-up (428 `CHALLENGE_REQUIRED`) | V4.x, V2.x |
| C2 | BOLA | `WHERE id = :id AND customer_id = :me` → 404 | V4.2.1 |
| C3 | Title from network only | Add flow references a server-side `titleFetchId` (Redis, TTL 10 min, bound to customer + account hash); title never accepted from client | V5.x |
| C4 | Immutable account | PATCH accepts only `nickname`; changing account = delete + add (new cooling-off) | V4.x |
| C5 | Cooling-off | New payee: reduced per-tx limit until `cooling_until` (enforced in `limits` during transfer); returns `BENEFICIARY_COOLING_OFF` with remaining | — |
| C6 | Rate limits | Title fetch: 10/hour/customer, 30/day/customer, 50/hour/IP; add beneficiary 5/day | V11.1 |
| C7 | Enumeration resistance | Title fetch returns partially masked title (`MUHAMMAD U*** K***`) for non-saved lookups; unknown account → generic `TITLE_NOT_FOUND` | V8.3 |
| C8 | Name mismatch warning | If user-entered name differs from fetched title → flag `nameMismatch: true`; logged as risk signal | — |
| C9 | Dedupe | `UNIQUE (customer_id, rail, account_hash) WHERE deleted_at IS NULL` | — |
| C10 | Soft delete | Payments keep `beneficiary_id`; delete sets `deleted_at` | — |
| C11 | Notifications | New beneficiary → security notification (push + SMS) | — |
| C12 | Logging | Mask account (last 4) and title; never log full IBAN | V7.1 |
| C13 | Audit | `beneficiary.added`, `beneficiary.updated`, `beneficiary.deleted`, `title_fetch.performed` (hash only) | V7.2 |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-BEN-01 | BOLA list/edit/delete | A PATCH/DELETE B's beneficiary | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-BEN-02 | Title scraping | k6: 11 title fetches in an hour | 11th → 429 | P0 | TC-SEC-12 |
| TC-SEC-BE-BEN-03 | IP scraping across accounts | 51 fetches from 1 IP, many customers | 429 + alert | P1 | TC-SEC-12 |
| TC-SEC-BE-BEN-04 | Client title injection | Add with `title` field | 400 unknown field | P0 | TC-SEC-11 |
| TC-SEC-BE-BEN-05 | Stale/foreign titleFetchId | Use another customer's `titleFetchId` | 400/404 | P0 | — |
| TC-SEC-BE-BEN-06 | Change account via PATCH | PATCH `account` | 400 | P0 | TC-SEC-11 |
| TC-SEC-BE-BEN-07 | Add without step-up | Add with no `X-Challenge-Id` | 428 `CHALLENGE_REQUIRED` | P0 | TC-TRF-10 |
| TC-SEC-BE-BEN-08 | Challenge reuse | Use one completed challenge to add two payees | 2nd → 428/409 (challenge bound to payload hash) | P0 | TC-SEC-04 |
| TC-SEC-BE-BEN-09 | No signature | Add without `X-Device-Signature` | 401 | P0 | TC-SEC-03 |
| TC-SEC-BE-BEN-10 | Cooling-off bypass | Delete & re-add payee to reset? / pay above reduced limit | 422 `BENEFICIARY_COOLING_OFF`; re-add restarts cooling | P0 | TC-TRF-11 |
| TC-SEC-BE-BEN-11 | Account at rest | `SELECT account_enc` | Ciphertext | P0 | TC-SEC-08 |
| TC-SEC-BE-BEN-12 | Nickname XSS | Nickname `<script>` | Stored as text; admin renders escaped | P1 | TC-SEC-10 |
| TC-SEC-BE-BEN-13 | Masked title | Title-fetch response for unsaved account | Masked per C7 | P1 | — |
| TC-SEC-BE-BEN-14 | Security notification | Add payee | Push + SMS sent | P0 | TC-NOT-03 |
| TC-SEC-BE-BEN-15 | Logs | grep for full test IBAN | Absent | P0 | TC-SEC-09 |
| TC-SEC-BE-BEN-16 | Kill switch | Enable "disable new beneficiaries" | Add → 503 friendly problem; existing payees still work | P1 | — |

## 5. Monitoring & detection

- Fraud rules: new device + new payee + large transfer; many customers adding the same payee account hash in 24 h (mule detection); name-mismatch then pay.
- Alerts: title-fetch 429s per IP, adds per hour platform-wide.
- Kill switch: **disable new beneficiaries** (security.md §12).

## 6. Release checklist

- [ ] Cooling-off and reduced limit values approved by risk and set in `limit_rules`
- [ ] Title-fetch rate limits agreed with partner (partner may also limit)
- [ ] Mule-detection rule enabled in monitoring
