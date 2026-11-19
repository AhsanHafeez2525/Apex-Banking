# 11 · Spending Insights (Categories & Monthly Summary) — Frontend

**Status:** Draft · **Phase:** 1 (P1 priority within P0 scope) · **Requirements:** INS-1, INS-2 · **App:** `src/apps/mobile`
**Related:** [requirements.md §1.7](../../requirements.md#17-insights) · [api.md §6 Insights](../../api.md#insights-notifications-support) ·
Design screen 39 in [banking-all-phases-master-prototype.md](../../design/banking-all-phases-master-prototype.md) ·
[design-issues.md](../design-issues.md) · Backend: [../backend/11-insights.md](../backend/11-insights.md)

---

## 1. What

The Insights tab shows **where the money went this month**: total spent, a **donut chart by category**, a list of categories
with amounts and percentages, and a **month-over-month comparison** (INS-2). Every debit is auto-categorised on the server
(MCC + merchant rules); the customer can **re-categorise** a transaction, and the choice is remembered for that merchant (INS-1).

Phase 1 scope is only screen 39 (summary). Screen 40 (budgets, AI insights feed, subscription detection, auto-allocation to pots)
is Phase 2/3 and **must not be built** now (DI-20).

## 2. Use cases

| # | Scenario | Result |
|---|---|---|
| UC-1 | Open Insights | Current month: total spent, change vs last month, donut, category list (< 1 s) |
| UC-2 | Switch to October | Month picker → data for 2026-10 |
| UC-3 | Tap "Groceries" | List of that category's transactions for the month |
| UC-4 | Re-categorise "Shell" from Shopping to Fuel | `PATCH` category; future Shell transactions use Fuel (TC-INS-02) |
| UC-5 | New customer, no spending | Empty state |
| UC-6 | Screen reader user | Category list conveys values; chart is decorative + summary label |

## 3. Life cycle

```
mount ─▶ GET /v1/insights/monthly?month=YYYY-MM (current) ─▶ loaded
month change ─▶ query new key (keepPreviousData) ─▶ loaded
re-categorise (from txn detail or category list) ─▶ PATCH /v1/transactions/{id}/category
   ─▶ invalidate ['insights', month], ['transactions', …], ['transaction', id]
```

Data is eventually consistent: the rollup is updated by an event consumer after posting, so a payment made seconds ago may appear
a few seconds later. Show "Updated just now" timestamp from `generatedAt`.

## 4. UI

### 4.1 Routes

| Route | Screen | Design ref |
|---|---|---|
| `(tabs)/insights.tsx` | Monthly summary | Screen 39 (Phase 1 subset) |
| `insights/category/[category].tsx?month=` | Category transactions | not designed |
| `insights/recategorise/[transactionId].tsx` (formSheet) | Category picker | not designed (DI-19) |

### 4.2 Monthly summary (Screen 39)

| Element | Spec |
|---|---|
| Header | "Insights"; month picker pill "November 2026 ▾" (opens native menu/picker of the months returned by `GET /v1/insights/months`) |
| Total | Label "Spent this month", value `Rs 248,500.00` (display, tabular — DI-12) |
| MoM change | "12.4% less than October" with arrow icon **and** words (not colour alone). Increase = "more than" |
| Inflow / net | Optional row "Money in: Rs 420,000.00" — keep (data from same API); "Net saved %" and "Savings pace EXCELLENT" are **removed** (not in INS-2; judgemental copy) — DI-20 |
| Donut | victory-native (Skia) Pie, ≤ 6 slices + "Other"; centre label total. Each slice colour from a categorical palette token; legend = category list below |
| Category list | Row: Lucide icon (no emoji — DI-28), name, `Rs 104,370.00`, `42%`, small bar. Tap → category detail |
| Footer | "Updated 2 min ago" |

Donut accessibility (DI-20): the chart container has `accessibilityLabel="Spending by category: Groceries 42 percent, Utilities 24 percent, …"`;
individual slices are not focusable; the category list is the accessible source of truth. Category is never identified by colour only
(icon + text in every row).

### 4.3 Category detail

- Header "Groceries · November 2026", total.
- FlashList of transactions (reuses `TransactionRow` from feature 05), each with "Change category" action (swipe or row menu + long-press;
  also available on transaction detail sheet, feature 05).

### 4.4 Re-categorise sheet

- Title "Change category for Shell Fuel Station".
- Radio list of categories (from `GET /v1/categories`, cached 24 h).
- Checkbox (default on): "Always use this category for Shell Fuel Station" — Phase 1 requirement says choice is remembered per merchant;
  if backend always remembers, show as info text instead.
- Save → `PATCH`. Toast "Category updated".

### 4.5 States

- Loading: skeleton donut ring + 4 skeleton rows (no full-screen spinner).
- Empty: "No spending in November yet. Your spending by category will appear here."
- Error: "Couldn't load insights" + Retry; tab still usable.
- Offline: show cached data (TanStack persisted cache **only non-sensitive aggregates**? — no: cache is in memory only; do not persist
  financial data to AsyncStorage/MMKV, rule 10). Offline shows banner + last in-memory data if any.
- Performance: summary must render < 1 s (INS-2) → single API call, no per-category fetches.

### 4.6 Tokens

- Typography per corrected scale (DI-24); chart palette tokens `chart.1..7` defined in `src/theme/colors.ts`, contrast ≥ 3:1 against card.
- Glass card background with solid fallback (DI-29).

## 5. API integration

Contract owner: [backend/11 §5](../backend/11-insights.md#5-api).

| Endpoint | Used for |
|---|---|
| `GET /v1/insights/months` | Month picker: only months that have data, newest first (max 24) |
| `GET /v1/insights/monthly?month=YYYY-MM` | Summary + donut |
| `GET /v1/categories` | Category picker in "Change category" (keys, labels, icon keys) |
| `PATCH /v1/transactions/{id}/category` | Re-categorise (INS-1) |
| `GET /v1/accounts/{id}/transactions?category=` | Tap a category → filtered history (feature 05) |

`GET /v1/insights/monthly?month=2026-11`
```json
{ "month": "2026-11", "currency": "PKR",
  "totalSpent": { "amount": "248500.00", "currency": "PKR" },
  "totalIn": { "amount": "420000.00", "currency": "PKR" },
  "net": { "amount": "171500.00", "currency": "PKR" },
  "previousMonthSpent": { "amount": "283700.00", "currency": "PKR" },
  "changePct": "-12.4",
  "categories": [
    { "key": "groceries", "label": "Groceries & dining", "amount": { "amount": "104370.00", "currency": "PKR" }, "share": "42.0", "count": 23 },
    { "key": "utilities", "label": "Utilities & bills", "amount": { "amount": "59640.00", "currency": "PKR" }, "share": "24.0", "count": 5 }
  ],
  "generatedAt": "2026-11-19T09:58:00Z" }
```
Shares are strings and may not sum to exactly 100.0; the app shows them as returned.

`PATCH /v1/transactions/{id}/category` body `{ "category": "fuel", "applyToMerchant": true }` → `200 { "id", "category", "source": "user" }`.

Category transactions: `GET /v1/accounts/{id}/transactions?category=groceries&from=2026-11-01&to=2026-11-30` (confirm `category` filter
with backend; ACC-3 lists `type` — FQ-11-2).

| Error | UI |
|---|---|
| 400 month out of range | Picker only offers months from `/v1/insights/months` |
| 422 `CATEGORY_NOT_ALLOWED` | "This category can't be used for this transaction." |
| 404 txn | "Transaction not found" |
| 422 invalid category | Shouldn't happen; refetch categories |

Query keys: `['insights','monthly',month]` (staleTime 60 s), `['insights','categories']` (staleTime 24 h);
invalidate monthly on `payment.completed` push and after re-categorise.

Percentages and amounts come as strings from the API; the client does **not** compute money totals with floats. MoM text uses
`changePct` from the API.

## 6. Code structure

```
src/apps/mobile/src/
  app/(tabs)/insights.tsx
  app/insights/category/[category].tsx
  app/insights/recategorise/[transactionId].tsx
  features/insights/
    api/queries.ts mutations.ts
    components/SpendDonut.tsx CategoryRow.tsx MonthPicker.tsx MoMChange.tsx CategoryPickerSheet.tsx
    hooks/useMonthlyInsights.ts
    categories.ts      # category → icon + i18n key
    types.ts
```

## 7. Edge cases

- Refunds/reversals reduce category totals; negative category net shown as Rs 0 with note (backend decides).
- Transfers to own accounts excluded from "spent" (backend rule) — label "Excludes transfers between your accounts".
- Category with < 1% grouped into "Other".
- Month with only credits → empty donut + "Money in" row.
- RTL: donut and list mirror; numbers LTR.

## 8. Acceptance checklist

- [ ] Donut + category list + MoM comparison for selected month; loads < 1 s (INS-2, TC-INS-03).
- [ ] Re-categorise from list and transaction detail; remembered per merchant (INS-1, TC-INS-02).
- [ ] No Phase 2/3 items (budgets, AI feed) present (DI-20).
- [ ] Chart not colour-only; list accessible (DI-20).
- [ ] No financial data persisted to AsyncStorage/MMKV.

## 9. Open questions

| # | Question | Owner |
|---|---|---|
| FQ-11-1 | ~~Category list source~~ Resolved: `GET /v1/categories` (backend/11). | — |
| FQ-11-2 | `category` filter on transactions endpoint | Backend |
| FQ-11-3 | Is "Money in" part of Phase 1 insights or removed? | Product |
