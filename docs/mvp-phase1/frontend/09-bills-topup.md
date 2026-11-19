# 09 · Bills & Mobile Top-up — Frontend

**Status:** Draft · **Phase:** 1 (P0) · **Requirements:** BIL-1, BIL-2, BIL-3, BIL-4 · **App:** `src/apps/mobile`
**Related:** [requirements.md §1.5](../../requirements.md#15-bills--top-up) · [api.md §6 Bills](../../api.md#bills) ·
[Design screen 12](../../design/banking-mvp-phase1-screens.md) · [design-issues.md](../design-issues.md) ·
Backend: [../backend/09-bills-topup.md](../backend/09-bills-topup.md) · Shared payment flow: [08-transfers.md](08-transfers.md)

---

## 1. What

Pay utility bills (electricity, gas, water, internet, telecom postpaid) and buy prepaid mobile top-ups through the bill
aggregator (1LINK 1Bill / Kuickpay). The customer picks a biller from a categorised catalogue, enters a consumer number,
sees the bill (amount, due date, status) from a live inquiry, and pays. Payment uses **the same confirmation,
authentication, idempotency and pending rules as transfers** (BIL-3). Billers can be saved with a nickname for one-tap
inquiry (BIL-4).

## 2. Use cases

| # | Scenario | Result |
|---|---|---|
| UC-1 | Pay LESCO electricity bill by consumer number | Inquiry shows Rs 18,450.00 due 25 Nov → confirm → biometric → receipt |
| UC-2 | Bill already paid | "This bill is already paid" — Pay disabled (TC-BIL-02) |
| UC-3 | Mobile top-up Rs 500 to Jazz 0300 •••• 567 | Operator auto-detected from prefix, amount chips, pay |
| UC-4 | Save biller "Home electricity" | Appears under "Saved"; tap → inquiry runs immediately (TC-BIL-06) |
| UC-5 | Aggregator timeout | Pending receipt; status updated later via push (TC-BIL-04) |
| UC-6 | Bill after due date with late surcharge | Shows "Amount after due date" from inquiry |
| UC-7 | Partial payment not allowed | Amount field read-only unless biller `partialAllowed` |
| UC-8 | Aggregator down | Banner "Bill payments are temporarily unavailable" (degraded mode) |

## 3. Life cycle

```
catalogue ─(select biller)─▶ consumer-entry ─(Fetch bill)─▶ inquiring
inquiring ──200 unpaid──▶ bill-details ──(Pay)──▶ review ──Confirm──▶ authenticating ──▶ submitting
          ──200 paid────▶ bill-details (paid, no Pay)
          ──404 NOT_FOUND▶ consumer-entry (error "Consumer number not found")
          ──502/504─────▶ consumer-entry (error "Couldn't reach biller. Try again.")
submitting → same result handling as transfers: completed | pending | failed | 428 OTP | 422 limits
```

Idempotency: identical lifecycle to transfers (§3.2 of 08) — key created on first Confirm, stored in secure-store,
reused on retries, cleared on final status. The inquiry itself is not idempotency-keyed but returns an `inquiryRef`
that must be sent with the payment.

Top-up life cycle: `operator+number entry → amount → review → auth → submit → result` (no inquiry; the API may validate the
number).

## 4. UI

### 4.1 Routes

| Route | Screen | Design ref |
|---|---|---|
| `bills/index.tsx` | Bills hub: Saved billers, categories grid, search | not designed (DI-17) |
| `bills/category/[category].tsx` | Billers in a category (list + search) | not designed (DI-17) |
| `bills/[billerId]/consumer.tsx` | Consumer-number entry (+ "Save this biller" toggle) | not designed (DI-17) |
| `bills/[billerId]/bill.tsx?inquiryRef=` | Bill details + Pay | Screen 12 (corrected) |
| `bills/review.tsx` (formSheet) | Review & confirm | reuse transfer ReviewSheet (DI-17) |
| `bills/result/[id].tsx` | Receipt (completed/pending/failed) | reuse transfer receipt (DI-16) |
| `topup/index.tsx` | Mobile top-up | not designed (DI-17) |
| `bills/saved.tsx` | Manage saved billers (rename, delete) | not designed |

Entry points: Home quick action "Pay Bills", "Top-Up" (Screen 07), Transfer tab row "Bills & top-up".

### 4.2 Bills hub

- Search bar "Search billers (e.g. LESCO, SNGPL, PTCL)" — searches catalogue (`GET /v1/billers?q=`), debounce 300 ms.
- **Saved billers** horizontal list: biller logo (from catalogue `logoUrl`, cached) or initials, nickname, last amount.
- **Categories** grid with Lucide icons (no emoji — DI-28): Electricity (`zap`), Gas (`flame`), Water (`droplet`),
  Internet (`wifi`), Telephone/Postpaid (`phone`), Mobile top-up (`smartphone`), Education (`graduation-cap`), Other (`grid`).
- Degraded banner if `/v1/billers` returns 503 or feature flag says off.

### 4.3 Consumer number entry

- Biller header: logo, name, category.
- Field label "Consumer / reference number" with helper from catalogue (`hint`, e.g. "14 digits, top-left of your bill"),
  mask from catalogue `pattern` (regex) — validated by zod before calling inquiry.
- Toggle "Save this biller" + nickname input (max 30 chars) when on.
- CTA "Fetch bill".

### 4.4 Bill details (design Screen 12, corrected)

| Element | Spec |
|---|---|
| Header | Biller name ("LESCO Electricity") + category |
| Status pill | `UNPAID` (warning + icon + text) / `PAID` (success) / `OVERDUE` (danger) — never colour alone (DI-26) |
| Consumer | Name on bill (from inquiry, e.g. "HAMZA TARIQ"), consumer number formatted **identically** wherever shown (DI-17: Screen 12 vs 14 mismatch) |
| Billing month | e.g. "Nov 2026" |
| Due date | "25 Nov 2026" |
| Amount due | `Rs 18,450.00` (display, tabular — DI-12). After-due amount row if provided |
| Pay from | Account picker: "Apex Current •••• 1048 · Rs 1,849,250.00" — no abbreviated "₨ 1.84M" (DI-12) |
| CTA | "Pay Rs 18,450.00" → review sheet |
| Paid state | Message "This bill is already paid" + paid date; CTA hidden (TC-BIL-02) |

### 4.5 Review, auth, receipt

- Review sheet rows: Biller, Consumer number, Name on bill, Amount, Fee (from API), From account.
- Button "Confirm and pay" → biometric/PIN (DI-15) → submit. 428 → OTP sheet (shared component).
- Receipt rows: Biller, Consumer number, Amount, Aggregator reference, STAN/RRN, Date & time (PKT), Status.
- Pending copy: "Payment is being processed with LESCO. Don't pay this bill again — we'll notify you." (BIL-3/TRF-3).

### 4.6 Top-up screen

- Mobile number field (+92 prefix, contact picker via `expo-contacts` with permission on tap only), operator auto-detected from prefix
  (Jazz/Zong/Telenor/Ufone/Onic) with manual override picker.
- Amount chips (Rs 100, 200, 500, 1,000) + custom amount; min/max from biller catalogue.
- Same review → auth → receipt flow.

### 4.7 States, tokens, a11y

- Loading: catalogue skeleton grid; inquiry button spinner ("Fetching bill…").
- Empty search: "No billers match 'xyz'".
- Offline: banner; Fetch/Pay disabled.
- Text sizes per corrected scale (DI-24); secondary text `#94A3B8` (DI-25).
- Category tiles have `accessibilityRole="button"` and label "Electricity billers".
- Status announced: "Bill status unpaid, amount due 18,450 rupees, due 25 November".

## 5. API integration

Contract owner: [backend/09 §5](../backend/09-bills-topup.md#5-api).

| Call | Hook | Notes |
|---|---|---|
| `GET /v1/biller-categories` | `useBillerCategories()` | Category grid (ordered, icon keys); staleTime 24 h |
| `GET /v1/billers?category=&q=&cursor=` | `useBillers({category,q})` | staleTime 24 h (catalogue synced daily); `serviceStatus` drives the "biller unavailable" banner |
| `POST /v1/bills/inquiry` | `useBillInquiry()` (mutation) | `{ billerId, consumerNo }`; 20 / min |
| `POST /v1/bills/payments` | `usePayBill()` | Idempotency-Key + device signature |
| `GET /v1/bills/payments/{id}` | `useBillPayment(id)` | Status polling for pending |
| `GET /v1/bills/payments/{id}/receipt` | `useBillReceipt(id)` | Receipt with aggregator reference |
| `POST /v1/topups` | `useTopup()` | `{ billerId (operator), msisdn: "03XXXXXXXXX", amount, fromAccountId }`; Idempotency-Key + signature; no inquiry |
| `GET/POST /v1/saved-billers` · `PATCH/DELETE /v1/saved-billers/{id}` | `useSavedBillers()`, `useSaveBiller()`, `useRenameSavedBiller()`, `useDeleteSavedBiller()` | POST needs an Idempotency-Key |
| `GET /v1/limits` | `useLimits()` | bills share limits with transfers (TC-BIL-05) |

Mobile operators are billers with `category=mobile_topup` (`GET /v1/billers?category=mobile_topup`).

Inquiry response (example):
```json
{ "inquiryRef": "0193f6…", "biller": { "id": "…", "name": "LESCO", "category": "electricity" },
  "consumerNo": "09281048194", "customerName": "HAMZA T*****", "billingMonth": "2026-10", "dueDate": "2026-11-25",
  "status": "unpaid", "amountDue": { "amount": "18450.00", "currency": "PKR" },
  "amountAfterDue": { "amount": "19370.00", "currency": "PKR" }, "partialAllowed": false,
  "expiresAt": "2026-11-19T10:30:00Z" }
```

Payment request:
```http
POST /v1/bills/payments
Idempotency-Key: <uuidv7>   X-Device-Signature: …   X-Timestamp / X-Nonce
{ "inquiryRef": "0193f6…", "fromAccountId": "…", "amount": { "amount": "18450.00", "currency": "PKR" } }
```

Error → UI:

| Code | UI |
|---|---|
| 400 `INVALID_CONSUMER_NO` | Inline under the field with the biller's format hint |
| 404 `BILL_NOT_FOUND` | "Consumer number not found for LESCO. Check the number on your bill." |
| 422 `BILL_ALREADY_PAID` | Paid state |
| 409 `INQUIRY_EXPIRED` / `INQUIRY_USED` | "Bill details expired. Fetch again." → re-run inquiry |
| 422 `AMOUNT_MISMATCH` | "The amount must match the bill." (non-partial billers) |
| 422 `INSUFFICIENT_FUNDS`, `LIMIT_EXCEEDED` | As transfers |
| 428 `CHALLENGE_REQUIRED` | OTP sheet |
| 503 `UPSTREAM_UNAVAILABLE` (inquiry) | "Couldn't reach the biller. Try again shortly." |
| Payment timeout | Pending receipt, never failed |

Query keys: `['billers', category, q]`, `['savedBillers']`, `['billPayments', id]`; on success invalidate `accounts`,
`transactions`, `limits`, `savedBillers` (last amount).

## 6. Code structure

```
src/apps/mobile/src/
  app/bills/{index,saved,review}.tsx  app/bills/category/[category].tsx
  app/bills/[billerId]/{consumer,bill}.tsx  app/bills/result/[id].tsx  app/topup/index.tsx
  features/bills/
    api/queries.ts mutations.ts
    components/BillerGrid.tsx BillerRow.tsx SavedBillerChip.tsx BillSummaryCard.tsx BillStatusPill.tsx OperatorPicker.tsx
    hooks/useBillPaymentFlow.ts   # wraps shared payment flow from features/transfers/hooks
    schemas.ts                    # consumerNo from biller pattern, nickname, topup number/amount
    types.ts
  features/payments-shared/       # (optional) ReviewSheet, ReceiptView, useIdempotencyKey shared with transfers
```

Shared payment UI (review sheet, auth, OTP, receipt, idempotency hook) lives once — either in `features/transfers` exported, or a
`features/payments-shared` folder. Do not copy it.

## 7. Edge cases

- Inquiry cached > N minutes (`INQUIRY_EXPIRED`) → re-inquire before pay.
- Amount changed by biller between inquiry and pay → server error; re-inquire.
- Saved biller deleted from catalogue → show "This biller is no longer available" and offer delete.
- Same bill paid twice quickly from two screens → server idempotency/aggregator rejects; UI shows already paid.
- Consumer name on bill differs from customer → allowed (paying someone else's bill), no warning.
- Top-up to a number in another operator after MNP → manual operator override.

## 8. Acceptance checklist

- [ ] Catalogue grouped by category with search (BIL-1).
- [ ] Inquiry shows amount, due date, status; paid bill blocks payment (TC-BIL-01, TC-BIL-02).
- [ ] Payment uses shared confirm + biometric/PIN + idempotency + pending rules (BIL-3, TC-BIL-03, TC-BIL-04).
- [ ] Top-up works and respects limits (TC-BIL-05).
- [ ] Save biller with nickname, one-tap inquiry (BIL-4, TC-BIL-06).
- [ ] Consumer number formatted consistently on bill, receipt and transaction detail (DI-17).
- [ ] Maestro `bill-payment.yaml` passes.

## 9. Open questions

| # | Question | Owner |
|---|---|---|
| FQ-09-1 | Does the aggregator return biller logos and consumer-number patterns? | Backend / vendor |
| FQ-09-2 | Convenience fee per biller? | Business |
| FQ-09-3 | Partial / advance payments allowed for any billers in Phase 1? | Product |
