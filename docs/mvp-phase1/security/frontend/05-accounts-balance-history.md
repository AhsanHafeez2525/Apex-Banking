# Frontend Security — 05 Accounts: Balance, History, Search, Transaction Detail

**Requirements:** ACC-1 … ACC-4 · **Screens:** 07 Home, 08 History, 14 Transaction detail sheet
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/05-accounts-balance-history.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Show available/ledger balance with hide toggle, paginated history, search & filters, transaction detail with status timeline and share receipt. |
| Data handled | Balances, masked IBAN, counterparty names, amounts, network refs (RRN/STAN), categories. Financial PII. |
| Endpoints | `GET /v1/accounts`, `GET /v1/accounts/{id}/transactions`, `GET /v1/transactions/{id}` |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Info disclosure | IDOR via modified IDs | Hooked client requests another `accountId` | Other customer's data | Low (server 404) | Server ownership checks; client never builds IDs from user input | T7 |
| 2 | Info disclosure | Cached history on disk | TanStack Query persisted to AsyncStorage | Financial data on lost phone | Medium | Do **not** persist query cache for accounts/transactions; memory only | T10 |
| 3 | Info disclosure | Shoulder surfing | Balance visible in public | Privacy | High | Hide/show toggle (preference only, remembered); app-switcher overlay | — |
| 4 | Info disclosure | Full IBAN shown / copied | Clipboard read by other apps | Account number leak | Medium | Mask IBAN by default; copy only on explicit tap with auto-clear after 60 s and iOS `localOnly` pasteboard | — |
| 5 | Tampering | Search field injection | Payload in `q` | Server error / injection | Low | zod length ≤ 64, strip control chars; server parameterised | T6 |
| 6 | Info disclosure | PII in analytics | Counterparty names sent to analytics events | Third-party leak | Medium | Analytics events carry IDs/categories only | — |
| 7 | Spoofing | Fake transaction detail via deep link | `app://transactions/<id>` from SMS phishing | Social engineering | Low | Deep link requires login; detail loads from API only | T2 |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | Hide-balance preference may live in MMKV/AsyncStorage (it is not sensitive). Balances, transactions, IBAN: memory only (no `persistQueryClient` for these keys). Clear on logout/lock. |
| CRYPTO | — |
| AUTH | All calls with access token; 401 handled by refresh flow. |
| NETWORK | Pinned. Pagination cursor treated as opaque; never decoded/modified. |
| PLATFORM | `FLAG_SECURE` on screens showing the **full** account number (account details sheet). App-switcher overlay on Home/History. Clipboard: copy IBAN only via explicit action; `Clipboard.setStringAsync` then clear after 60 s; show "copied" toast. Share receipt via `expo-sharing` with masked parties only (see [08](08-transfers.md)). |
| CODE | Money parsed from string to integer minor units (no `parseFloat`). FlashList rows render text only (no HTML). Search debounced (300 ms) to avoid hammering rate limits. |
| RESILIENCE | Standard RASP policy from [04](04-login-session.md). |
| PRIVACY | Counterparty account numbers masked (`•• 4829`). No PII in navigation params (pass IDs only). Analytics without names/amounts. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-ACC-01 | IDOR | Frida: replace `accountId` / `transactionId` with another customer's | 404 shown as "not found"; no data | P0 | TC-SEC-01 |
| TC-SEC-FE-ACC-02 | Cache on disk | Browse history; inspect sandbox for query cache, MMKV, SQLite | No balances or transactions on disk | P0 | TC-SEC-08 |
| TC-SEC-FE-ACC-03 | Logout wipe | Logout then inspect memory dump | No transaction data | P1 | TC-SEC-08 |
| TC-SEC-FE-ACC-04 | App switcher | Background on Home | Overlay; balance not visible | P1 | TC-SEC-16 |
| TC-SEC-FE-ACC-05 | Hide balance persistence | Hide, restart | Still hidden; preference contains no balance value | P2 | TC-ACC-07 |
| TC-SEC-FE-ACC-06 | Clipboard | Copy IBAN; wait 60 s; paste elsewhere | Cleared; iOS pasteboard local-only | P1 | — |
| TC-SEC-FE-ACC-07 | Full account number screenshot | Screenshot account details | Blocked | P0 | — |
| TC-SEC-FE-ACC-08 | Search injection | `q` = `%' OR 1=1 --`, `<script>`, 10 KB string | Client trims/rejects; no 500 | P0 | TC-SEC-10 |
| TC-SEC-FE-ACC-09 | Cursor tampering | Modify `cursor` via proxy on test build | 400; app recovers by reloading first page | P1 | TC-SEC-10 |
| TC-SEC-FE-ACC-10 | Deep link | Open `app://transactions/<id>` logged out | Login first; then detail from API | P0 | TC-SEC-15 |
| TC-SEC-FE-ACC-11 | Logs | grep logcat/Sentry for counterparty names and IBAN | Absent | P0 | TC-SEC-09 |
| TC-SEC-FE-ACC-12 | Analytics payload | Inspect analytics SDK traffic | No names, amounts, IBAN | P1 | — |
| TC-SEC-FE-ACC-13 | Amount rendering | Server returns `"1500.0001"` / very large strings | Rendered exactly, no float rounding, no crash | P1 | TC-LED-06 |

## 5. Design-related security notes

- **DI-11** — Account IBAN and card both end in `4829` on screens 07 and 13; users rely on last-4 to tell instruments apart. Use different sample data and always label "Account" vs "Card".
- **DI-10** — Hide/show balance toggle is missing from Home; required for ACC-1 and shoulder-surfing protection.
- **DI-12** — Abbreviated money (`₨ 1.84M`) must not be used where users confirm amounts.
- **DI-19** — Detail sheet lacks the status timeline; users must see `pending` vs `completed` to avoid being tricked by "it failed, send again" scams.

## 6. Release checklist (this feature)

- [ ] No persisted cache of financial data
- [ ] IDOR checks pass for all account/transaction routes
- [ ] Clipboard auto-clear for IBAN
- [ ] `FLAG_SECURE` on full account number; overlay in switcher
- [ ] No PII in analytics/logs
