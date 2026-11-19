# 08 · Transfers (Own, Intra-bank, Raast, IBFT) + Receipt — Frontend

**Status:** Draft · **Phase:** 1 (P0) · **Requirements:** TRF-1, TRF-2, TRF-3, TRF-4, TRF-5, TRF-6, TRF-8 · **App:** `src/apps/mobile`
**Related:** [requirements.md §1.4](../../requirements.md#14-transfers) · [api.md §6 Transfers](../../api.md#transfers--beneficiaries) ·
[Design screens 09–11](../../design/banking-mvp-phase1-screens.md) · [design-issues.md](../design-issues.md) ·
Backend: [../backend/08-transfers.md](../backend/08-transfers.md) · Beneficiaries: [07-beneficiaries.md](07-beneficiaries.md)

---

## 1. What

The money-moving core of the app. The customer picks a destination (own account, another customer of the
partner bank, any Pakistani bank via **Raast** or **1LINK IBFT**), enters an amount and purpose, reviews, then
**authenticates** (biometric or PIN). Amounts above the step-up threshold additionally require an **SMS OTP**
(Phase 1; in-app approval is Phase 2 — DI-30). The result is shown as **completed**, **pending**, or **failed**, and
a shareable **receipt** is available.

Non-negotiables on the client:
- Money is never a JS `number` for arithmetic. Amounts are held as **integer minor units** (paisa) or dinero.js and sent
  to the API as a **string** `"5000.00"` (CLAUDE.md rule 1).
- One **Idempotency-Key** (UUIDv7) per user intent, reused on every retry of that intent (rule 3, TRF-4).
- A network timeout is **never** shown as "failed" (TRF-3).

## 2. Use cases

| # | Actor | Scenario | Result |
|---|---|---|---|
| UC-1 | Customer | Sends Rs 5,000 to a saved Raast beneficiary | Title shown, review, biometric, `completed` receipt |
| UC-2 | Customer | Sends to a new IBAN via IBFT (no beneficiary yet) | Bank picker + IBAN entry → title fetch → **saved as a beneficiary** (feature 07, may need OTP) → amount screen with the cooling-off limit shown. There are no unsaved one-off payees: the backend requires a `beneficiaryId` for every non-own transfer, so title fetch and cooling-off always apply |
| UC-3 | Customer | Moves money between own accounts | Ledger-only, final in < 2 s (TRF-1) |
| UC-4 | Customer | Sends Rs 150,000 (above OTP threshold) | API returns `428 CHALLENGE_REQUIRED` → OTP sheet → retry with same key |
| UC-5 | Customer | Network drops after tapping Confirm | App retries with the same key → exactly one debit; final or pending status shown |
| UC-6 | Customer | Exceeds daily limit | Inline error with the **remaining** amount from `meta.remaining` (TRF-5) |
| UC-7 | Customer | Rail returns timeout | "Transfer is being processed" pending screen; push later updates it |
| UC-8 | Customer | Shares receipt on WhatsApp | Image/PDF with masked parties (TRF-8) |
| UC-9 | Customer | Pays a beneficiary still in cooling-off above the reduced limit | `422 BENEFICIARY_COOLING_OFF` with time left |

## 3. Life cycle

### 3.1 Client state machine (`transferFlow` — local to the flow, not Zustand)

```
 draft ──(Review)──▶ reviewing ──(Confirm tap)──▶ authenticating ──(biometric/PIN ok)──▶ submitting
   ▲                    │                              │ cancel                              │
   └──── edit ──────────┘                              ▼                                     │
                                                    reviewing                                │
 submitting ──201 completed──────▶ result:completed                                          │
            ──202 pending────────▶ result:pending ──(poll / push)──▶ completed | failed      │
            ──201 failed─────────▶ result:failed                                             │
            ──428─────────────────▶ challenge(OTP) ──verified──▶ submitting (same key + X-Challenge-Id)
            ──422/409/403─────────▶ reviewing (inline error)                                 │
            ──timeout / no network▶ retrying (same key, backoff 1s,2s,4s; max 3) ──▶ unknown ─┘
 unknown ──▶ "We're checking the status" screen → GET /v1/transfers?idempotencyKey… / GET /v1/transfers/{id}
```

### 3.2 Idempotency-key lifecycle (client)

1. Key is generated (`uuidv7()`) **when the user taps Confirm for the first time** for a given review payload,
   and stored in memory in the flow state **and** persisted to `expo-secure-store` under `pendingTransfer:<key>`
   together with a hash of the request body (no PII beyond what is needed: beneficiaryId, amount, rail).
2. Every retry (network error, 5xx, app kill/restart, OTP challenge retry) uses **the same key and the same body**.
3. If the user goes back and **edits** amount/payee/purpose, the key is discarded and a new one is created on the next Confirm
   (a different body with the same key would get `409 IDEMPOTENCY_CONFLICT`).
4. Key is cleared when a final status (`completed` / `failed` / `reversed`) is shown, or after 24 h (server TTL).
5. On cold start, `useResumePendingTransfer()` checks secure-store for an unfinished key and re-submits / queries status
   so the user sees the outcome of an interrupted transfer (TC-TRF-15).

### 3.3 Server status → UI

| API `status` | Screen | Copy (en) | Colour + icon |
|---|---|---|---|
| `initiated` | Pending | "Sending…" | warning + clock |
| `pending` | Pending | "Your transfer is being processed. We'll notify you as soon as it's confirmed. Do not send it again." | warning + clock |
| `completed` | Success receipt | "Transfer complete" | success + check |
| `failed` | Failed | "Transfer failed. No money left your account." + reason | danger + x |
| `reversed` | Failed/Reversed | "Transfer reversed. The amount was returned to your account." | info + undo |

## 4. UI

### 4.1 Routes (`src/apps/mobile/src/app/`)

| Route | Screen | Design ref |
|---|---|---|
| `(tabs)/transfer.tsx` | Transfer hub: rail chooser, beneficiary list, recent | Screen 09 (extended, DI-14) |
| `transfer/new.tsx` | New payee: rail, bank picker, IBAN / account / Raast ID entry, title fetch → **save beneficiary** (reuses feature 07 `useAddBeneficiary`, incl. its 428 OTP step-up) → `transfer/amount?beneficiaryId=` | not designed (DI-14) |
| `transfer/amount.tsx?beneficiaryId=` | Amount, from-account, purpose, note, limits | Screen 09 |
| `transfer/review.tsx` (formSheet) | Review & confirm sheet | Screen 10 (DI-15) |
| `transfer/otp.tsx` (formSheet) | OTP step-up | not designed (DI-15, DI-30) |
| `transfer/result/[id].tsx` | Success / pending / failed receipt | Screen 11 (DI-16) |
| `transfer/own.tsx` | Own-account transfer (from/to pickers) | not designed (DI-14) |

### 4.2 Transfer hub (`(tabs)/transfer.tsx`)

- Header: "Transfer" (stack large title).
- **Rail chooser** (segmented / 4 list rows with Lucide icons, no emoji — DI-28):
  "Between my accounts" · "To an Apex account" (intra-bank) · "Raast (instant, any bank)" · "IBFT via 1LINK".
- Search field "Search payees" (debounced 250 ms, filters the cached beneficiary list).
- Beneficiary list (FlashList): avatar initials, nickname, title, bank + masked account (`•••• 4321`), rail pill,
  cooling-off pill "New payee · reduced limit until 3:40 PM" (DI-14).
- Primary button "New payee".
- Empty state: "No saved payees yet" + "Add a payee" button.

### 4.3 Amount screen (design Screen 09, corrected)

| Element | Spec |
|---|---|
| Payee card | Initials, **title from title fetch** (bold), bank + Raast ID/IBAN **masked** (`0300 •••• 543`), badge "✓ Name verified" → Lucide `badge-check` + text (DI-28) |
| From account | Picker row "From: Apex Current •••• 1048 · Available Rs 1,849,250.00" |
| Amount input | `AmountInput` component: `Rs` prefix, numeric keypad, tabular figures, max 2 decimals, thousands separators while typing, no negative, no 0 |
| Fee row | Fee and total debit **from `POST /v1/transfers/quote`** (debounced 400 ms after the amount changes), never hardcoded "Free SBP rail" (DI-14). Shows "Fee: Rs 0.00" only when the quote says 0 |
| Limit meter | "You can send **Rs 380,000.00** more today via Raast" — remaining value from `/v1/limits` (DI-14, DI-32). Bar shows used/limit with text, not colour only |
| Cooling-off notice | If beneficiary `coolingUntil` > now: info banner "New payee: max Rs 25,000.00 until 3:40 PM" (TRF-7) |
| Purpose | Picker with SBP purpose codes, label + code, e.g. "Family support (0350)" (DI-35). Required for Raast/IBFT |
| Note | Optional, max 35 chars, shown on receipt |
| CTA | "Review transfer" (primary gradient; disabled until valid) |

Validation (zod, `schemas.ts`): amount `> 0`, `≤ available`, `≤ remaining limit`, regex `^\d{1,13}(\.\d{1,2})?$`;
purpose required for interbank rails. Errors appear under the field (not toast).

### 4.4 Review sheet (design Screen 10, corrected — DI-15)

- Native `formSheet` with drag handle; backdrop dim per design (blur fallback solid on low-end Android — DI-29).
- Rows: Sending to (title + bank + masked account), Amount, Fee, Total debit, From account, Purpose, Note, Rail
  (and "Arrives: instantly" for Raast/intra; "Usually instant" for IBFT).
- **No "Slide to send".** Replace with a primary button **"Confirm and send Rs 50,000.00"**. On tap:
  1. `authenticateForTransaction()` → biometric prompt (`expo-local-authentication`, label "Confirm transfer"),
     fallback "Use PIN" → `PinPad` sheet. Label is platform-neutral ("Use biometrics"), not "Face ID" (DI-34).
  2. On success, request is signed with the device key (`X-Device-Signature`) and sent.
- Secondary "Edit" returns to amount screen (discards key).
- Double-tap protection: button goes to `loading` immediately and is disabled while `submitting`.

### 4.5 OTP step-up sheet (not designed — DI-15/DI-30)

- Triggered by `428 CHALLENGE_REQUIRED` with `meta.challengeId`, `methods:["otp"]`.
- Copy: "Extra check for large transfers. Enter the 6-digit code sent to •••• 4567."
- `OtpInput` (6 cells, SMS autofill Android/iOS `textContentType="oneTimeCode"`), timer "Expires in 01:58",
  "Resend code" enabled after 60 s.
- On verify → `POST /v1/challenges/{id}/otp` → retry `POST /v1/transfers` with **same Idempotency-Key** + `X-Challenge-Id`.
- Errors: `OTP_INVALID` "Incorrect code. 2 attempts left."; `OTP_LOCKED` "Too many attempts. Try again in 15 minutes."
  (flow returns to review, key kept); `CHALLENGE_EXPIRED` "Code expired. Request a new one."
- Screen-capture blocked (`usePreventScreenCapture`, AUTH-8).

### 4.6 Result / receipt screen (design Screen 11, corrected — DI-16)

- Success: check icon + "Transfer complete", amount (display style, tabular), rows: To (title), Bank, Account **masked**
  (`PK•• •••• •••• 4321` / Raast ID `0300 •••• 543` — DI-16), Reference (RRN), STAN (if any), Date & time (PKT),
  Fee, Purpose, Note, Transaction ID (short).
- Pending: clock icon, "Transfer is being processed", same rows + "Status: Pending", buttons "Check status",
  "Done". Never offers "Try again" for pending (prevents double send).
- Failed: x icon, reason mapped from `failureCode` (table §5.4), "No money left your account" (only when API returns `failed`),
  button "Try again" (creates a **new** key), "Done".
- Actions: "Share receipt" (react-native-view-shot → expo-sharing; image **and** "Share as PDF" from `/receipt` data), "Save payee"
  (if new), "Done" → home.
- Remove "cryptographically verifiable / signed" copy (DI-16). Footer: "Processed via <partner bank> on Raast" (DI-33).
- Screen announces result with `accessibilityLiveRegion="polite"` / `AccessibilityInfo.announceForAccessibility`.

### 4.7 Tokens & states

- Typography: amount display 34pt bold tabular, body 17pt, captions ≥ 12pt (DI-24). Secondary text `#94A3B8`, never `#64748B` for text (DI-25).
- Pending uses warning colour **plus** clock icon and "Pending" label (DI-26).
- Currency format `Rs 1,849,250.00` everywhere via `formatMoney()` in `src/lib/money.ts` (DI-12).
- Loading: skeletons for beneficiary list and limits; button spinner with `accessibilityState.busy`.
- Offline: `NetInfo` → banner "You're offline. Transfers need a connection." and Confirm disabled; a submit already in flight
  goes to `unknown` and auto-resumes when back online.
- Errors: inline under field for validation/limits; full-screen only for result.

### 4.8 Accessibility

- All rows have labels: e.g. "Amount, 50,000 rupees". Amounts read via `accessibilityLabel={formatMoneyForSpeech()}`.
- Touch targets ≥ 44pt; Confirm reachable without gestures (WCAG 2.5.1, DI-15).
- Dynamic Type up to 200% — rows wrap, no truncation of amount.
- Biometric prompt has PIN alternative.

## 5. API integration

### 5.1 Endpoints

| Call | When | Hook |
|---|---|---|
| `GET /v1/transfers/rails` | Hub: which rails are enabled (kill switches), purpose code list | `useTransferRails()` (cached 5 min) |
| `GET /v1/accounts` | From-account picker | `useAccounts()` (shared, feature 05) |
| `GET /v1/beneficiaries` | Hub list | `useBeneficiaries()` (feature 07) |
| `POST /v1/title-fetch` → `POST /v1/beneficiaries` | New payee (must be saved before paying) | `useTitleFetch()`, `useAddBeneficiary()` (feature 07) |
| `GET /v1/limits` | Amount screen limit meter | `useLimits()` |
| `POST /v1/transfers/quote` | Amount + review: fee, total debit, remaining limits, whether OTP will be needed | `useTransferQuote()` (no side effects, no key) |
| `POST /v1/transfers` | Confirm | `useCreateTransfer()` |
| `POST /v1/challenges/{id}/otp` | Step-up | `useVerifyChallengeOtp()` |
| `GET /v1/transfers/{id}` | Pending polling | `useTransfer(id)` |
| `GET /v1/transfers?idempotencyKey=` | Recovery after app kill / unknown outcome | `useResumePendingTransfer()` |
| `GET /v1/transfers/{id}/receipt` | Receipt / share | `useTransferReceipt(id)` |

### 5.2 Create transfer request

```http
POST /v1/transfers
Authorization: Bearer <access>
X-Device-Id: <deviceId>
X-Timestamp: 2026-11-19T10:15:00Z
X-Nonce: 9f1c…
X-Device-Signature: <sig over method+path+bodyHash+timestamp+nonce>
Idempotency-Key: 0193f1c2-7a1e-7c55-9d1a-2f6b8e1d4a90
X-Challenge-Id: <only on retry after OTP>
X-Request-Id: <uuid>

{ "fromAccountId": "0193f1…", "rail": "raast", "beneficiaryId": "0193f2…",
  "amount": { "amount": "50000.00", "currency": "PKR" }, "purposeCode": "0350", "note": "Rent" }
```

Non-own rails always send `beneficiaryId`; own-account transfers send `toAccountId` instead (backend 08 §5.1).

Response `201` (completed / failed) or `202` (initiated / pending), same body shape (backend 08 §5.2):
```json
{ "id": "0193f3…", "status": "completed", "rail": "raast",
  "amount": { "amount": "50000.00", "currency": "PKR" }, "fee": { "amount": "0.00", "currency": "PKR" },
  "totalDebit": { "amount": "50000.00", "currency": "PKR" },
  "counterparty": { "title": "MUHAMMAD USMAN KHAN", "bankName": "HBL", "maskedAccount": "PK** **** **** 6543" },
  "networkRef": "RRN602614857302", "createdAt": "2026-11-19T10:15:02Z", "completedAt": "2026-11-19T10:15:03Z" }
```

### 5.3 Polling for pending

`useTransfer(id)` with `refetchInterval`: 3 s for the first 30 s, then 15 s up to 5 min, then stop and rely on push
(`payment.completed`/`payment.failed` notification deep link `app://transfer/result/{id}`). Foreground push handler
invalidates `['transfers', id]`.

### 5.4 Error → UI mapping

| HTTP / code | UI |
|---|---|
| 400 `VALIDATION_FAILED` | Field errors from `meta.fields` |
| 401 `TOKEN_EXPIRED` | Interceptor refreshes silently and retries once (same key) |
| 401 `INVALID_SIGNATURE` | "We couldn't verify this device. Please log in again." → logout |
| 403 `DEVICE_COMPROMISED` | Blocking screen (feature 04) |
| 403 `ACCOUNT_BLOCKED` | "Your account is restricted. Contact support." + link to 13 |
| 409 `IDEMPOTENCY_CONFLICT` | Should not happen; log to Sentry (no PII), discard key, return to review |
| 409 `STATE_CONFLICT` | Refresh status |
| 422 `INSUFFICIENT_FUNDS` | "Not enough balance. Available Rs X." under amount |
| 422 `LIMIT_EXCEEDED` | "You can send up to Rs {meta.remaining} more today." |
| 422 `BENEFICIARY_COOLING_OFF` | "New payee: you can send up to Rs {meta.maxAmount} until {meta.coolingUntil}." |
| 422 `NEW_DEVICE_COOLING_OFF` | "For 24 hours after moving to this phone you can send up to Rs {meta.maxAmount}." |
| 403 `RAIL_DISABLED` | "Raast transfers are paused right now. Try IBFT or later." (rail hidden on next `rails` refresh) |
| 409 `IDEMPOTENCY_IN_PROGRESS` | Keep the spinner; retry the same request after 1 s |
| 428 `CHALLENGE_REQUIRED` | Open OTP sheet |
| 429 `RATE_LIMITED` | "Too many transfers. Try again in {Retry-After}." |
| 502/504 / network error | Retry with same key (max 3) → then `unknown` status screen |
| `failureCode` `ACCOUNT_INVALID` / `ACCOUNT_CLOSED` / `BANK_UNAVAILABLE` / `REJECTED_BY_BANK` | Failed screen text per code (i18n keys `transfer.failure.<code>`) |

### 5.5 Query keys & invalidation

- `['accounts']`, `['limits']`, `['transactions', accountId]`, `['transfers', id]`, `['beneficiaries']`.
- On `completed` / `pending`: invalidate `accounts`, `limits`, `transactions`, `beneficiaries` (lastUsedAt).
- Mutations are **not** retried by TanStack's default retry; retries are controlled by the flow (same key).

## 6. Code structure

```
src/apps/mobile/src/
  app/(tabs)/transfer.tsx
  app/transfer/{new,amount,review,otp,own}.tsx
  app/transfer/result/[id].tsx
  features/transfers/
    api/queries.ts            # useLimits, useTransfer, useTransferReceipt
    api/mutations.ts          # useCreateTransfer, useVerifyChallengeOtp
    components/RailChooser.tsx  PayeeCard.tsx  LimitMeter.tsx  PurposePicker.tsx
    components/ReviewSheet.tsx  ReceiptView.tsx  StatusHeader.tsx
    hooks/useTransferFlow.ts  # reducer for §3.1
    hooks/useIdempotencyKey.ts  useResumePendingTransfer.ts  useAuthenticateTransaction.ts
    schemas.ts                # zod amount/purpose/note
    types.ts                  # TransferStatus, Rail, FailureCode
    purpose-codes.ts          # SBP codes (from API if available)
  components/ui/AmountInput.tsx  OtpInput.tsx  PinPad.tsx  Sheet.tsx  Button.tsx
  lib/money.ts                # parse/format, minor units, no float
  lib/api/client.ts           # signature + idempotency headers
```

## 7. Edge cases

- App killed between Confirm and response → resume via secure-store key on next unlock (§3.2).
- Session timeout (5 min) during review → re-auth, then flow resumes on review (state kept in memory only if < 5 min; otherwise restart).
- Amount `1,000.505` → normalised/rejected to 2 decimals; letters ignored by keypad; paste sanitised (TC-TRF-14).
- Biometric changed on device → key invalid → PIN fallback, then re-enrol prompt (feature 04).
- Limits change between amount and confirm → server 422 wins; UI updates remaining.
- Title fetch name differs from typed nickname → warning (feature 07).
- New-device cooling-off (24 h, Rs 25,000) → banner from `/v1/limits` `reason: "new_device"`.
- Push arrives for a different transfer while on result screen → only invalidates that id.
- RTL readiness: layout uses `start/end`, amounts keep LTR digits.

## 8. Acceptance checklist

- [ ] Rail chooser, new payee, own-account flows exist (DI-14).
- [ ] Review uses Confirm button + biometric/PIN; no slide-only control (DI-15, TRF-6).
- [ ] OTP sheet appears on 428; retry uses same key + `X-Challenge-Id` (TC-TRF-10).
- [ ] One key per intent; edits create new key; retries reuse key (TC-TRF-07, TC-TRF-08, TC-TRF-15).
- [ ] Timeout shows pending, never failed (TC-TRF-04).
- [ ] Limit errors show remaining from API (TC-TRF-06); cooling-off error (TC-TRF-11).
- [ ] Receipt masks parties, has RRN, date, amount; share image/PDF works (TC-TRF-13, TRF-8).
- [ ] Amount maths uses minor units; input validation (TC-TRF-14).
- [ ] Screenshots blocked on OTP sheet; receipt allows share but masks numbers (AUTH-8).
- [ ] Maestro flow `transfer.yaml` login → transfer → receipt passes (TC-ONB-12 path, TC-TRF-01/02).

## 9. Open questions

| # | Question | Owner |
|---|---|---|
| FQ-08-1 | OTP threshold value and whether it is returned by `/v1/limits` so the UI can pre-warn | Product / Backend |
| FQ-08-2 | Transfer fee model per rail (partner pricing) | Business |
| FQ-08-3 | One-off payment to an unsaved payee allowed, or must every payee be saved? | Product / Compliance |
| FQ-08-4 | Purpose code list: static in app or served by API | Backend |
