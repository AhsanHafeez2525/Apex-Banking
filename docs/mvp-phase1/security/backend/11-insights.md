# Backend Security — 11 Insights: Categories & Monthly Summary

**Features:** INS-1, INS-2 · **Module:** `insights` (outbox consumer) · **Phase:** 1 (P1 priority within MVP)
**Related:** [security.md](../../../security.md) · [backend spec](../../backend/11-insights.md) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `GET /v1/insights/monthly?month=YYYY-MM`, `PATCH /v1/transactions/{id}/category`. Consumer of `ledger.posted` / `payment.completed` events.

| Data | Class |
|---|---|
| Category totals per month | Financial (derived) |
| Merchant → category user overrides | User data |
| MCC, merchant name | Transaction metadata |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Info disclosure | BOLA on re-categorise | PATCH another customer's transaction category | T7 | API1 |
| Tampering | Duplicate events inflate totals | Outbox redelivery | T8 | — |
| Tampering | Category injection | `category: "<script>"` / arbitrary string | T6 | API3 |
| DoS | Expensive aggregation | Request many months repeatedly | T12 | API4 |
| Info disclosure | Insights leaked across customers via cache | Shared cache key | T7 | API8 |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Auth | JWT + device guard | V4.x |
| C2 | BOLA | Transaction ownership checked via `payments`/`accounts` service (module boundary), 404 otherwise | V4.2.1 |
| C3 | Category enum | `category` must be in the fixed category list (enum) | V5.1 |
| C4 | Idempotent consumer | `processed_events (consumer, event_id)` UNIQUE; rollup updates in same transaction | — |
| C5 | Month param | `YYYY-MM`, ≤ 24 months back | V5.1 |
| C6 | Caching | Key `insights:{customerId}:{month}`, TTL 5 min, invalidated on new posting | V8.2 |
| C7 | Rate limit | Within 120/min/device | V11.1 |
| C8 | Data separation | Insights never sent to third parties in Phase 1 (no analytics SDK receives amounts or merchants) | V8.3 |
| C9 | Audit | `transaction.category_changed` | V7.2 |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-INS-01 | BOLA re-categorise | A PATCH B's transaction | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-INS-02 | Invalid category | `category: "hacked"` / script | 400 | P1 | TC-SEC-10 |
| TC-SEC-BE-INS-03 | Event redelivery | Deliver same `ledger.posted` 3× | Totals counted once | P0 | TC-RES-05 |
| TC-SEC-BE-INS-04 | Cross-customer cache | A then B request same month | Each sees own data | P0 | — |
| TC-SEC-BE-INS-05 | Month abuse | `month=1900-01`, `month=../../` | 400 | P1 | TC-SEC-10 |
| TC-SEC-BE-INS-06 | Mass assignment | PATCH `{ category, amount }` | 400 | P0 | TC-SEC-11 |
| TC-SEC-BE-INS-07 | Override scope | A's merchant override | Affects only A's future transactions | P1 | TC-INS-02 |
| TC-SEC-BE-INS-08 | Totals integrity | Compare rollup to postings | Equal | P1 | TC-INS-03 |
| TC-SEC-BE-INS-09 | Unauthenticated | No token | 401 | P0 | TC-SEC-02 |
| TC-SEC-BE-INS-10 | Third-party leakage | Inspect outbound traffic during insights | No analytics payload with amounts | P1 | — |
| TC-SEC-BE-INS-11 | Error leakage | Break rollup table | Problem+json, no SQL | P1 | TC-SEC-17 |
| TC-SEC-BE-INS-12 | Consumer lag | 100k backlog | No duplicates after drain | P1 | TC-RES-05 |

## 5. Monitoring & detection

- Alerts: consumer lag > 5 min, rollup vs postings mismatch in nightly check.
- No kill switch needed; can disable insights tab via remote config.

## 6. Release checklist

- [ ] Idempotent consumer table in place
- [ ] Category enum shared with mobile via `packages/shared`
