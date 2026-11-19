# Frontend test plan — 05 Accounts: balance, history, search, transaction detail

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [ACC-1, ACC-2, ACC-3, ACC-4](../../../requirements.md#13-accounts) |
| Feature spec | [../../frontend/05-accounts-balance-history.md](../../frontend/05-accounts-balance-history.md) |
| Master test plan | [../../../testing.md §5.3](../../../testing.md#53-accounts--statements) (TC-ACC-01…04, TC-ACC-07, TC-PERF-04) |
| Design issues covered | [DI-09, DI-10, DI-11, DI-12, DI-13, DI-19, DI-32](../../design-issues.md) |

In scope: Home dashboard (Screen 07), all-transactions list (Screen 08), search and filters, transaction detail sheet (Screen 14), hide/show balance, pull-to-refresh, money formatting.

Code under test:
- `src/apps/mobile/src/app/(tabs)/home.tsx`, `transactions/index.tsx`, `transactions/[id].tsx`
- `src/apps/mobile/src/features/accounts/api/queries.ts` (`useAccounts`, `useTransactions` — `useInfiniteQuery`, `useTransaction`)
- `src/apps/mobile/src/features/accounts/components/BalanceHero.tsx`, `TransactionRow.tsx`, `StatusTimeline.tsx`, `FilterSheet.tsx`
- `src/apps/mobile/src/lib/money.ts` (`formatPkr`), `src/apps/mobile/src/stores/ui.store.ts` (hide balance flag)

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | `formatPkr("1849250.0000") → "Rs 1,849,250.00"`, negative/zero, no float parsing; filter → query params mapper; date grouping by month (Asia/Karachi) |
| Component | RNTL + MSW | Home states, list pagination, filters, detail sheet |
| E2E | Maestro `tests/e2e/history.yaml` | Scroll 3 pages, search, open detail |
| Performance | Flashlight / React Native perf monitor on low-end Android | Smooth scroll ≥ 55 fps with 300 rows; cold start < 3 s |
| Accessibility | VoiceOver/TalkBack, 200% type | Amount read as "minus 18,450 rupees, debit, completed" |

## 3. Test data and mocks

| Endpoint | Mocks |
|---|---|
| `GET /v1/accounts` | 1 account `{ availableBalance:{amount:"1849250.00",currency:"PKR"}, ledgerBalance:{amount:"1899250.00"}, maskedIban:"PK36 •••• 4821" }`; empty list; 500 |
| `GET /v1/accounts/{id}/transactions` | 95 items → pages of 30 with `nextCursor`; empty; items with status `pending`, `failed`, `reversed`; filter echo |
| `GET /v1/transactions/{id}` | detail with `networkRef`, `stan`, `timeline: [{status, at}]`, `category`; `404 NOT_FOUND` |
| Errors | `401 TOKEN_EXPIRED`, `429 RATE_LIMITED`, `5xx`, offline |

Seed helper `makeTransactions(n, { from, to })` for deterministic pages.

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-ACC-01 | Balance shown | MSW account | Open home | Available and ledger balances from API, tabular figures | C | P0 | TC-ACC-01 |
| TC-FE-ACC-02 | Money formatting | — | `formatPkr` with strings | `Rs 1,849,250.00`; no `₨`, no `1.84M` abbreviation (DI-12); never uses `parseFloat` | U | P0 | TC-TRF-14 |
| TC-FE-ACC-03 | Hide/show balance | — | Tap eye toggle | Balance replaced by `Rs ••••••`; label "Show balance" (DI-10) | C | P0 | ACC-1 |
| TC-FE-ACC-04 | Hide persists | Hidden | Restart app | Still hidden (flag in device storage; flag is non-sensitive) | C/E | P2 | TC-ACC-07 |
| TC-FE-ACC-05 | Account vs card digits | Account + card | Home | Masked IBAN and card last-4 are distinct data from API (DI-11) | C | P2 | — |
| TC-FE-ACC-06 | Quick actions | — | Home | Send Money, Pay Bills, Top-Up and a Phase 1 action (e.g. Beneficiaries); no "Request" (DI-09) | C | P1 | — |
| TC-FE-ACC-07 | Notification bell | Unread = 3 | Home | Bell with badge "3 unread" label → inbox (DI-10) | C | P1 | NOT-2 |
| TC-FE-ACC-08 | Home loading | Slow MSW | Open home | Skeletons, no spinner blink, no layout jump | C | P1 | — |
| TC-FE-ACC-09 | Home error | MSW 500 | Open home | Inline error card with retry; rest of screen usable | C | P0 | — |
| TC-FE-ACC-10 | Recent transactions | 5 items | Home | Latest 5, "See all" → list | C | P1 | — |
| TC-FE-ACC-11 | Pagination | 95 items | Scroll to end | 4 pages loaded, no duplicates/gaps (keyed by id) | C | P0 | TC-ACC-02 |
| TC-FE-ACC-12 | New item while paging | Insert item before page 2 | Scroll | No duplicate rows (cursor-based) | C | P0 | TC-ACC-02 |
| TC-FE-ACC-13 | Row content | Mixed statuses | List | Each row: amount, counterparty, category, status chip with icon+text for pending/failed/reversed (DI-13) | C | P0 | ACC-2 |
| TC-FE-ACC-14 | Credit/debit not colour-only | — | Row | Sign (+/−) and label as well as colour | C/A11y | P1 | — |
| TC-FE-ACC-15 | Pull to refresh | List | Pull | Refetch first page; spinner native | C | P1 | ACC-2 |
| TC-FE-ACC-16 | Empty history | 0 items | List | Empty state "No transactions yet" with "Add money" hint | C | P1 | — |
| TC-FE-ACC-17 | Text search debounce | — | Type "fatah" | One request after 300 ms with `q=fatah` | C | P1 | TC-ACC-03 |
| TC-FE-ACC-18 | Filters | Filter sheet | Set date range, min/max amount, type debit | Params `from,to,minAmount,maxAmount,type` sent (DI-13) | C | P1 | TC-ACC-03 |
| TC-FE-ACC-19 | Amount filter validation | — | min > max | Inline error; apply disabled | U/C | P2 | — |
| TC-FE-ACC-20 | No results | Filter echo empty | Apply | "No matches" + clear filters | C | P2 | — |
| TC-FE-ACC-21 | Detail sheet | MSW detail | Tap row | Sheet with amount, status timeline (DI-19), RRN/STAN, date-time, share receipt, re-categorise | C | P0 | ACC-4 |
| TC-FE-ACC-22 | Detail 404 | MSW 404 | Open deep link to other id | "Transaction not found"; no data leak | C | P0 | TC-ACC-04 |
| TC-FE-ACC-23 | Sheet a11y | VoiceOver | Open sheet | Focus moves into sheet; close button labelled; swipe-down has button alternative | A11y | P1 | — |
| TC-FE-ACC-24 | Offline | Cached data | Go offline | Banner "Offline — last updated 10:42"; balances from memory cache only | C | P1 | — |
| TC-FE-ACC-25 | Full numbers screenshot | Detail with full account | Screenshot | Blocked where full account numbers are shown | E | P0 | AUTH-8 |
| TC-FE-ACC-26 | Scroll performance | 300 rows, low-end Android | Scroll | FlashList, no blank cells, ≥ 55 fps | E | P1 | testing.md §8 |
| TC-FE-ACC-27 | Dynamic type | 200% | Home & list | Rows grow, amounts not truncated | A11y | P1 | — |
| TC-FE-ACC-28 | Limits not hardcoded | — | Home/limit widgets | Values come from `/v1/limits` (DI-32) | C | P1 | — |

## 5. Example tests

```tsx
// src/apps/mobile/src/features/accounts/components/transaction-row.test.tsx
it('shows status with icon and text, not colour only', () => {
  render(<TransactionRow tx={tx({ status: 'pending', amount: '-5000.00' })} />);
  expect(screen.getByText('Pending')).toBeOnTheScreen();
  expect(screen.getByLabelText(/minus Rs 5,000.00, pending/i)).toBeOnTheScreen();
});
```

```yaml
# tests/e2e/history.yaml
appId: pk.example.bank
---
- runFlow: login.yaml
- tapOn: "See all"
- scrollUntilVisible: { element: "Transaction 90", direction: DOWN }
- tapOn: "Search counterparty or merchant"
- inputText: "Fatah"
- tapOn: "Al-Fatah Supermarket"
- assertVisible: "Status"
```

## 6. Exit criteria

- All P0 pass; pagination de-dup verified; formatting uses string decimals only.
- Coverage ≥ 70% `src/features/accounts`, 100% `src/lib/money.ts`.
