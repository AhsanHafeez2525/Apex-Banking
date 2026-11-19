# Frontend: 05 Accounts — Home, Balance, Transaction History & Detail

**App:** `src/apps/mobile` · **Feature folder:** `src/features/accounts/` · **Requirements:** [ACC-1, ACC-2, ACC-3, ACC-4](../../requirements.md), [INS-1](../../requirements.md) (re-categorise action) · **API:** `/v1/accounts`, `/v1/accounts/{id}/transactions`, `/v1/transactions/{id}` ([api.md](../../api.md)) · **Design:** Screens 07, 08, 14 · **Backend:** [../backend/05-accounts-balance-history.md](../backend/05-accounts-balance-history.md)

---

## 1. What

The Home tab and everything about "what I have and where it went": available and ledger balance with a remembered hide/show toggle, quick actions, card preview, recent transactions, the full history list with search and filters (cursor-paginated, 30 per page), and the transaction detail bottom sheet with status timeline, network reference and share-receipt.

| In scope | Out of scope |
|---|---|
| Home tab (balance hero, quick actions, card preview, recent 5) | Pots / sub-accounts (Phase 2) |
| History list, search, filters, pull-to-refresh, infinite scroll | Budgets / AI insight cards (Phase 2/3, DI-20) |
| Transaction detail sheet with timeline, RRN/STAN, receipt | Statements ([06](06-e-statements.md)) |
| Re-categorise from detail (calls insights API, see [11](11-insights.md)) | |
| Notifications bell entry point ([12](12-notifications.md)) | |

## 2. Use cases

### UC-05.1 Check balance
1. After login the user lands on Home (Design Screen 07).
2. Balance hero shows **Available balance** large and **Ledger balance** small, masked IBAN, copy button.
3. User taps the eye icon → amounts masked as `Rs ••••••`; the choice is remembered on the device (ACC-1, TC-ACC-07).

### UC-05.2 Browse history
1. Taps **See all** → `/history` (Design Screen 08).
2. List grouped by month (sticky headers), newest first, 30 per page; scroll loads next page; pull to refresh.
3. Each row: icon by category, counterparty, category + channel + date, signed amount, status chip when not completed (DI-13).

### UC-05.3 Search & filter (ACC-3)
1. Types in search (debounced 300 ms) → server `q`.
2. Opens **Filters** sheet: type (All, Credits, Debits), category, date range (presets: this month, last month, last 3 months, custom), amount min/max.
3. Applied filters shown as removable chips.

### UC-05.4 View detail (ACC-4)
1. Tap row → detail bottom sheet (Design Screen 14).
2. Shows amount, status, timeline (initiated → pending → completed / failed / reversed with times), counterparty (masked), channel, network reference (RRN/STAN), category with **Change** action, **Share receipt** button (for payments).
3. **Change category** → category picker → `PATCH /v1/transactions/{id}/category` with "Apply to all from this merchant" (default on, INS-1).

### Alternate flows
| # | Trigger | Behaviour |
|---|---|---|
| A1 | No transactions | Empty state: "No transactions yet" + "Add money" info (show IBAN / Raast ID to receive) |
| A2 | Search no results | "No results for 'xyz'" + clear filters |
| A3 | Offline | Data already in the in-memory query cache stays visible (nothing is persisted to disk, see §6); banner "Offline · updated 10:42" |
| A4 | Pending transfer | Row shows amber "Pending" chip with clock icon + text (not colour only, DI-26) |
| A5 | Push "money received" | Home balance + recent list refetch |
| A6 | Reconciliation block on account | Banner from `account.restrictions[]` ("Outgoing payments paused while we check your account") |

## 3. Life cycle

```
/(tabs)/home ──"See all"──> /history ──row──> /transaction/[id] (sheet)
     │                          │                    └─ "Share receipt" ──> receipt (feature 08)
     │                          └─ filters sheet (/history/filters)
     ├─ quick actions: Send → /transfer · Pay bills → /bills · Top-up → /bills/top-up · Beneficiaries → /beneficiaries
     ├─ card preview → /(tabs)/cards
     └─ bell → /notifications
```

**Data freshness:** balance `staleTime 15 s`, refetch on focus, on app foreground, after any payment mutation, and on push `transaction.posted`. History pages `staleTime 30 s`; pull-to-refresh resets to page 1.

**Background/kill:** query cache is memory-only (no persisted cache, because balances are sensitive). After relaunch + login, data is fetched fresh with skeletons. The hide-balance preference is persisted (it's not sensitive) in MMKV/AsyncStorage key `prefs.hideBalance` — allowed because it is a UI preference, not sensitive data.

## 4. UI

Tokens: `balanceHero` gradient, `card-glass-base`, credit `#10B981`, debit shown in `text-primary` with "−" (coral reserved for errors/destructive to avoid alarm; amounts still use sign + label), pending amber with icon. Amount format `Rs 1,849,250.00` everywhere, tabular numerals, no abbreviations like "₨ 1.84M" (DI-12). Typography per corrected scale (DI-24).

### 4.1 Home — `/(tabs)/home` (Design Screen 07)
- **Header:** avatar initials, "Good morning, Hamza", **bell icon with unread badge** (DI-10) → notifications.
- **Balance hero:** label "Available balance", amount (Balance Hero Display, tnum), eye toggle (Lucide `eye`/`eye-off`, label "Hide balance"), "Ledger balance Rs 1,899,250.00" secondary, masked IBAN `PK36 APEX •••• •••• •••• 2910` with copy (copies full IBAN fetched on demand; DI-11 uses valid 24-char IBAN and a different last-4 from the card).
- **Quick actions (4):** Send money, Pay bills, Mobile top-up, **Beneficiaries** — "Request" removed (Phase 2, DI-09).
- **Card preview:** card name, `•••• 4417`, status chip (Active/Frozen) → Cards tab.
- **Recent transactions:** last 5, "See all".
- **States:** skeleton for hero and 5 rows; error card "Couldn't load your balance · Retry"; restriction banner.
- Blur effects replaced by solid `card-glass-base` fallback on Android low-end / reduce-transparency (DI-29).

### 4.2 History — `/history` (Design Screen 08)
- Title "Transactions" (design subtitle "Search past 24 months of verified ledger history" → "Search your transactions"; statements link separately).
- Search field with Lucide `search`, clear button.
- Chips row: All · Money in · Money out · Filters (opens sheet). The design's "Utilities" chip becomes a category filter.
- `FlashList` with sticky month headers ("November 2026"), `estimatedItemSize 72`.
- Row: 40 dp icon circle (category icon), title (counterparty), subtitle "Groceries · Card · 03 Nov", amount right aligned (`+ Rs 350,000.00` emerald for credits; `− Rs 14,280.00` primary for debits), status chip for `pending`/`failed`/`reversed` (DI-13).
- Footer: loading spinner for next page; end "That's everything".
- Link "Download statement" → `/statements` ([06](06-e-statements.md)), not a direct PDF button (DI-13).
- Pull-to-refresh with `RefreshControl` tinted cyan.

### 4.3 Filters sheet — `/history/filters` (new, DI-13)
- Type segmented, category multi-select, date presets + custom range picker (max range 24 months), amount min/max (amount inputs from `components/ui/amount-input`), **Apply** / **Reset**.

### 4.4 Transaction detail — `/transaction/[id]` (Design Screen 14, `presentation: "formSheet"`)
- Drag handle, title = counterparty, amount large, status chip.
- **Status timeline** (DI-19): vertical steps with timestamps, e.g. "Initiated 10:42:01 · Sent to Raast 10:42:02 · Completed 10:42:04".
- Detail rows: Type, Channel (Raast / IBFT / 1Bill / Card POS), From account (masked), To (masked account or consumer number), Reference (RRN/STAN), Purpose, Note, Category (with **Change**).
- Actions: **Share receipt** (payments only), **Report a problem** → complaint prefilled ([13](13-support.md)).
- Date shown consistently from `postedAt` (DI-19 fixes 12 Nov vs 18 Nov mismatch in design).
- Screenshot-secure when it shows a full account number (it does not by default; masked).

### Accessibility
- Each row is one accessible element: "Al-Fatah Supermarket, money out, 14,280 rupees, 3 November, completed".
- Hidden balance reads "Balance hidden".
- Amount colours never the only signal: sign and "money in/out" words.

## 5. API integration

```json
// GET /v1/accounts → 200
{ "data": [ { "id": "0193a…", "productCode": "CURRENT_PKR", "name": "Current account",
  "maskedIban": "PK36 APEX •••• •••• •••• 2910", "currency": "PKR", "status": "active",
  "balances": { "available": { "amount": "1849250.00", "currency": "PKR" },
                "ledger":    { "amount": "1899250.00", "currency": "PKR" } },
  "restrictions": [], "updatedAt": "2026-11-19T09:00:00Z" } ] }

// GET /v1/accounts/{id}/details → 200 { "iban": "PK36SCBL0000001123456702", "accountNumber": "…", "raastId": "…", "accountTitle": "…", "branch": "…" }  (on copy; signed, audited)

// GET /v1/accounts/{id}/transactions?limit=30&cursor=…&q=fatah&from=2026-10-01&to=2026-11-19&minAmount=100.00&maxAmount=50000.00&type=debit&category=groceries
{ "data": [ { "id": "0193t…", "direction": "debit", "amount": { "amount": "14280.00", "currency": "PKR" },
  "counterparty": { "name": "Al-Fatah Supermarket", "masked": null }, "channel": "card_pos",
  "category": { "key": "groceries", "label": "Groceries", "source": "mcc" },
  "status": "completed", "postedAt": "2026-11-03T12:10:00Z", "paymentId": null } ],
  "nextCursor": "eyJ0IjoiMjAyNi0xMS0wM…" }

// GET /v1/transactions/{id} → 200
{ "id": "…", "…": "…", "networkRef": { "rrn": "602614857302", "stan": "849102" },
  "timeline": [ { "status": "initiated", "at": "…" }, { "status": "completed", "at": "…" } ],
  "receiptAvailable": true, "purposeCode": "0350", "note": "Rent" }

// PATCH /v1/transactions/{id}/category
{ "category": "dining", "applyToMerchant": true }   // 200 updated transaction
```

### Error → UI
| Code | UI |
|---|---|
| 404 `NOT_FOUND` (detail) | Sheet: "This transaction isn't available." |
| 400 `VALIDATION_FAILED` (filters) | Inline on the filter field (e.g. min > max) |
| 401 | Handled by auth interceptor ([04](04-login-session.md)) |
| 5xx / network | Keep previous data, toast "Couldn't refresh" |

### Query keys (`features/accounts/api/queries.ts`)
| Key | Hook | Notes |
|---|---|---|
| `['accounts']` | `useAccounts()` | staleTime 15 s; `refetchOnWindowFocus` via `focusManager` + AppState |
| `['accounts', id, 'transactions', filters]` | `useTransactions(id, filters)` | `useInfiniteQuery`, `getNextPageParam: p => p.nextCursor` |
| `['transactions', id]` | `useTransaction(id)` | staleTime 60 s; `initialData` from list row |

Invalidation: payment/bill success, card events and push `transaction.posted` → `invalidateQueries(['accounts'])` (prefix covers lists). Category change → `setQueryData` for detail + invalidate `['insights']`.

Cursor pagination guarantees no duplicates when new transactions arrive (server cursor = `(postedAt, id)`), TC-ACC-02; the client also dedupes by `id` when merging pages.

## 6. Code structure

```
src/apps/mobile/src/
  app/(tabs)/_layout.tsx          # 5 tabs: Home, Payments, Cards, Insights, Profile (Lucide icons, DI-28)
  app/(tabs)/home.tsx             # renders <HomeScreen/>
  app/history/index.tsx
  app/history/filters.tsx         # formSheet
  app/transaction/[id].tsx        # formSheet
  screens/home/index.tsx  screens/home/balance-hero.tsx  screens/home/quick-actions.tsx
  features/accounts/
    api/queries.ts  api/mutations.ts (useChangeCategory, useRevealIban)
    components/transaction-row.tsx  transaction-list.tsx  status-chip.tsx  status-timeline.tsx
    components/filter-chips.tsx  month-header.tsx  balance-text.tsx
    hooks/use-hide-balance.ts   hooks/use-transaction-filters.ts
    schemas.ts  (filtersSchema)
    types.ts
  components/ui/amount-text.tsx   # formats Money strings via lib/money.ts
  lib/money.ts                    # dinero.js; formatPkr("1849250.00") -> "Rs 1,849,250.00"
```

```ts
export const filtersSchema = z.object({
  q: z.string().max(50).optional(),
  type: z.enum(['all', 'credit', 'debit']).default('all'),
  categories: z.array(z.string()).optional(),
  from: z.string().date().optional(), to: z.string().date().optional(),
  minAmount: moneyString.optional(), maxAmount: moneyString.optional(),
}).refine(f => !f.minAmount || !f.maxAmount || cmp(f.minAmount, f.maxAmount) <= 0, { path: ['maxAmount'] });
```

No query persistence (`persistQueryClient` not used for financial data). `prefs.hideBalance` only.

## 7. Edge cases
- Very large balances (Rs 999,999,999.99) must fit: hero font scales down one step, never truncates digits.
- Negative available (overdraft not offered in Phase 1) → show as-is with "−" and support banner.
- Reversed transaction → original row shows "Reversed" + linked reversal row.
- Month header when filters span years: "December 2025".
- Rapid filter changes → previous query cancelled (`signal`).
- Low-end Android: FlashList with `recycling`; no blur in rows.
- Copy IBAN logs an audit event server-side; clipboard cleared after 60 s? (open question).

## 8. Acceptance checklist
- [ ] Available + ledger match server values (TC-ACC-01)
- [ ] 95 txns → 4 pages, no gaps/duplicates while new ones arrive (TC-ACC-02)
- [ ] Search + date filter return only matches (TC-ACC-03)
- [ ] Other customer's account/transaction id → "not available" (TC-ACC-04)
- [ ] Hide balance survives restart (TC-ACC-07)
- [ ] Detail shows timeline, RRN/STAN, share receipt (ACC-4)
- [ ] Re-categorise remembered per merchant (TC-INS-02)
- [ ] App switcher hides balance (TC-SEC-16)
- [ ] Smooth scroll on low-end Android (testing §8)

## 9. Open questions
- Should copying the full IBAN require re-auth? (Proposal: no, but audit it.)
- Max history range: requirement says search over 2 years of data; statements go back 24 months. Confirm list is also limited to 24 months.
