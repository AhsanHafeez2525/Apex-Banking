# Frontend test plan — 11 Insights: categories and monthly summary

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [INS-1, INS-2](../../../requirements.md#17-insights) |
| Feature spec | [../../frontend/11-insights.md](../../frontend/11-insights.md) |
| Master test plan | [../../../testing.md §5.8](../../../testing.md#58-insights-notifications-support) (TC-INS-01…03) |
| Design issues covered | [DI-12, DI-20](../../design-issues.md) |

In scope: Insights tab (Screen 39, Phase 1 parts only): month switcher, total spent, donut by category, month-over-month comparison, category list; re-categorise a transaction (from detail sheet). Out of scope: budgets and AI feed (Screen 40 — Phase 2/3, DI-20).

Code under test:
- `src/apps/mobile/src/app/(tabs)/insights.tsx`, `insights/[category].tsx`
- `src/apps/mobile/src/features/insights/api/` (`useMonthlyInsights`, `useRecategorise`)
- `src/apps/mobile/src/features/insights/components/SpendDonut.tsx` (victory-native), `CategoryList.tsx`, `MonthSwitcher.tsx`

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | Percent rounding (sums shown match API totals), MoM delta sign/label, month list |
| Component | RNTL + MSW; victory-native mocked to a test renderer | States, re-categorise |
| E2E | Maestro `tests/e2e/insights.yaml` | Switch month, re-categorise |
| Performance | Perf monitor | Tab renders < 1 s with warm cache (INS-2) |
| Accessibility | VoiceOver/TalkBack | Chart has text alternative (category list) |

## 3. Test data and mocks

| Endpoint | Mocks |
|---|---|
| `GET /v1/insights/monthly?month=2026-10` | `{ month, totalSpent:{amount:"248500.00"}, previousTotal:{amount:"283700.00"}, categories:[{ key:"groceries", label:"Groceries & Dining", total:{amount:"104370.00"}, share:"0.42" }, …] }` · empty month · 500 |
| `PATCH /v1/transactions/{id}/category` | `200 { category, appliesToMerchant:true }` · `404` · `400 VALIDATION_FAILED` |
| `GET /v1/categories` (list for picker) · `GET /v1/insights/months` | static category list |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-INS-01 | Summary renders | MSW Oct | Open Insights | Total spent `Rs 248,500.00`, donut, category list with amounts and % | C | P0 | TC-INS-03 |
| TC-FE-INS-02 | MoM comparison | prev 283,700 | Render | "12.4% less than September" with arrow icon + text | U/C | P1 | INS-2 |
| TC-FE-INS-03 | Month switcher | — | Previous month | New query `month=2026-09`; cached months instant | C | P1 | — |
| TC-FE-INS-04 | Future month blocked | Current month | Next | Disabled | C | P2 | — |
| TC-FE-INS-05 | Loading | Slow | Open | Skeleton donut; no spinner blink | C | P2 | — |
| TC-FE-INS-06 | Empty month | no spend | Open | "No spending this month" | C | P1 | — |
| TC-FE-INS-07 | Error | 500 | Open | Error card + retry | C | P1 | — |
| TC-FE-INS-08 | Phase 1 scope only | — | Render | No budgets, "AI insights", "Schedule payment" or pot references (DI-20) | C | P1 | — |
| TC-FE-INS-09 | Donut legend not colour-only | — | Render | Each segment labelled in list with name + amount; pattern/order consistent | C/A11y | P1 | — |
| TC-FE-INS-10 | Totals consistent | — | Render | Sum of displayed category totals = API total (string maths) | U | P1 | TC-INS-03 |
| TC-FE-INS-11 | Category drill-down | — | Tap Groceries | List of that month's transactions in category | C | P2 | — |
| TC-FE-INS-12 | Re-categorise | Detail sheet | Change to "Transport" | PATCH sent; toast "Future Shell payments will be Transport" | C | P1 | TC-INS-02 |
| TC-FE-INS-13 | Re-categorise refresh | After PATCH | Back to insights | Monthly query invalidated and refetched | C | P1 | TC-INS-02 |
| TC-FE-INS-14 | Re-categorise error | 400/404 | Change | Error; category unchanged | C | P2 | — |
| TC-FE-INS-15 | Pull to refresh | — | Pull | Refetch | C | P2 | — |
| TC-FE-INS-16 | Offline | cached | Offline | Shows cached month with "Offline" label | C | P2 | — |
| TC-FE-INS-17 | Load time | warm | Open tab | < 1 s to content on mid-range Android | E | P1 | INS-2 |
| TC-FE-INS-18 | Chart a11y | VoiceOver | Focus donut | Summary label "Spending by category, Groceries 42 percent…" | A11y | P1 | — |
| TC-FE-INS-19 | Dynamic type | 200% | Render | List reflows; donut keeps size | A11y | P2 | — |
| TC-FE-INS-20 | Money format | — | Render | `Rs` + 2 decimals, no abbreviations (DI-12) | C | P1 | — |
| TC-FE-INS-21 | Full flow | Mock | Maestro | Passes | E | P1 | — |

## 5. Example tests

```tsx
it('renders only Phase 1 insight sections (DI-20)', async () => {
  mockMonthly(octoberFixture);
  render(<InsightsScreen />);
  expect(await screen.findByText('Rs 248,500.00')).toBeOnTheScreen();
  expect(screen.queryByText(/budget/i)).toBeNull();
  expect(screen.queryByText(/AI insights/i)).toBeNull();
});
```

```yaml
# tests/e2e/insights.yaml
appId: pk.example.bank
---
- runFlow: login.yaml
- tapOn: "Insights"
- assertVisible: "Total spent"
- tapOn: { id: "month-prev" }
- assertVisible: "September 2026"
```

## 6. Exit criteria

- All P0/P1 pass; load-time target measured on the device matrix.
- Coverage ≥ 70% `src/features/insights`.
