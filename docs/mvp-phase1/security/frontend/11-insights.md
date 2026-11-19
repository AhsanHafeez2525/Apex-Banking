# Frontend Security — 11 Insights (Categories + Monthly Summary)

**Requirements:** INS-1, INS-2 · **Screens:** 39 Insights (Phase 1 subset, DI-20), re-categorise action in transaction detail (DI-19)
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/11-insights.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Monthly donut by category, month-over-month comparison, re-categorise a transaction (remembered per merchant). |
| Data handled | Category totals, merchant names, spending patterns (sensitive behavioural data). |
| Endpoints | `GET /v1/insights/monthly?month=`, `PATCH /v1/transactions/{id}/category` |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Info disclosure | Spending data cached on disk | Persisted query cache | Privacy leak | Medium | Memory-only cache | T10 |
| 2 | Info disclosure | IDOR on re-categorise | Change category of another customer's transaction | Data integrity | Low | Server ownership | T7 |
| 3 | Tampering | Category value injection | Arbitrary string sent as category | Stored XSS in admin | Low | Category from an enum list only | T6 |
| 4 | Info disclosure | Analytics leakage | Spend amounts sent to analytics | Third-party exposure | Medium | No amounts/merchants in analytics | — |
| 5 | Info disclosure | Shoulder surfing | Totals visible | Privacy | Medium | Respect hide-balance preference (mask totals) | — |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | No persisted insights data. |
| NETWORK | Pinned. |
| PLATFORM | App-switcher overlay. Charts rendered natively (victory-native/Skia); no WebView charts. |
| CODE | Category picker uses server enum. Month param `YYYY-MM`, last 24 months. Money as integer minor units for totals and percentages computed from integers. |
| PRIVACY | Hide-balance toggle also masks totals. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-INS-01 | Disk cache | View insights; inspect sandbox | No insights data persisted | P1 | TC-SEC-08 |
| TC-SEC-FE-INS-02 | IDOR | PATCH category on another customer's transaction | 404 | P0 | TC-SEC-01 |
| TC-SEC-FE-INS-03 | Category injection | Hook category to `<script>` / unknown value | 400 | P0 | TC-SEC-10 |
| TC-SEC-FE-INS-04 | Mass assignment | Add `amount`, `merchantId` to PATCH | 400 | P1 | TC-SEC-11 |
| TC-SEC-FE-INS-05 | Month param | `month=1999-01`, `month=../../` | 400; UI unaffected | P2 | TC-SEC-10 |
| TC-SEC-FE-INS-06 | Hide balance | Enable hide, open insights | Totals masked | P2 | — |
| TC-SEC-FE-INS-07 | Analytics | Inspect analytics events | No amounts/merchants | P1 | — |
| TC-SEC-FE-INS-08 | App switcher | Background on insights | Overlay | P2 | TC-SEC-16 |
| TC-SEC-FE-INS-09 | Logs | grep for merchant names/amounts | Absent | P1 | TC-SEC-09 |
| TC-SEC-FE-INS-10 | Logout wipe | Logout; memory/cache check | Cleared | P1 | TC-SEC-08 |
| TC-SEC-FE-INS-11 | Chart lib | SCA on victory-native / Skia | No known critical CVEs | P1 | TC-SEC-19 |
| TC-SEC-FE-INS-12 | Re-categorise auth | Hook to send PATCH without token | 401 | P1 | TC-SEC-02 |

## 5. Design-related security notes

- **DI-20** — Screen 40 (budgets, "Proactive AI insights", "auto-allocated to Hajj Pot") is Phase 2/3. Do not ship it in Phase 1; an AI-insights card without the Phase 3 guardrails (number grounding, PII masking) is a data-exposure risk.
- **DI-20** — Donut legend must show labels and percentages, not colour alone.

## 6. Release checklist (this feature)

- [ ] Memory-only data; wiped on logout
- [ ] Category enum only
- [ ] No spend data in analytics
