# Frontend test plan — 09 Bills and mobile top-up

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [BIL-1, BIL-2, BIL-3, BIL-4](../../../requirements.md#15-bills--top-up) |
| Feature spec | [../../frontend/09-bills-topup.md](../../frontend/09-bills-topup.md) |
| Master test plan | [../../../testing.md §5.6](../../../testing.md#56-bills--top-up) (TC-BIL-01…06) |
| Design issues covered | [DI-15, DI-16, DI-17, DI-28](../../design-issues.md) |

In scope: biller catalogue by category + search, consumer number entry, inquiry result (Screen 12), already-paid state, pay confirmation with biometric/PIN, result success/pending/failed, saved billers, mobile top-up (operator, number, amount).

Code under test:
- `src/apps/mobile/src/app/bills/index.tsx`, `bills/[billerId].tsx`, `bills/review.tsx`, `bills/result/[id].tsx`, `topup/index.tsx`
- `src/apps/mobile/src/features/bills/api/` (`useBillers`, `useBillInquiry`, `usePayBill`, `useSavedBillers`)
- `src/apps/mobile/src/features/bills/schemas.ts` (consumer number per biller mask)

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | Consumer number validation by biller regex, top-up amount denominations, status mapping |
| Component | RNTL + MSW | Catalogue, inquiry, pay, saved billers |
| E2E | Maestro `tests/e2e/bill-payment.yaml`, `tests/e2e/topup.yaml` | Pay bill; top-up |
| Accessibility | VoiceOver/TalkBack | Biller grid labels, due date/amount read |

## 3. Test data and mocks

| Endpoint | Mocks |
|---|---|
| `GET /v1/billers?category=&q=` | categories Electricity (LESCO, K-Electric), Gas (SNGPL), Internet, Mobile (Jazz, Zong, Telenor, Ufone); empty search |
| `GET /v1/biller-categories` | ordered categories incl. `mobile_topup` |
| `POST /v1/bills/inquiry` | `200 { inquiryRef, customerName (masked), amountDue:{amount:"18450.00"}, dueDate, status:"unpaid", partialAllowed:false, expiresAt }` · `status:"paid"` · `400 INVALID_CONSUMER_NO` · `404 BILL_NOT_FOUND` · `503 UPSTREAM_UNAVAILABLE` |
| `POST /v1/bills/payments` | `201 completed {aggregatorRef}` · `202 pending` · `201 failed` · `428` · `422 INSUFFICIENT_FUNDS` · `422 LIMIT_EXCEEDED` · `422 BILL_ALREADY_PAID` · `409 INQUIRY_EXPIRED` · `422 AMOUNT_MISMATCH` |
| `POST /v1/topups` | `201 completed` · `202 pending` · `400 VALIDATION_FAILED` (msisdn) · `422 LIMIT_EXCEEDED` |
| `GET /v1/bills/payments/{id}` | `pending` → `completed` |
| `GET/POST /v1/saved-billers` · `PATCH/DELETE /v1/saved-billers/{id}` | list; `201`; `200`; `204` |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-BIL-01 | Catalogue by category | MSW | Open Pay Bills | Category tabs/grid with Lucide icons or biller logos, no emoji (DI-17, DI-28) | C | P0 | BIL-1 |
| TC-FE-BIL-02 | Search billers | — | Type "lesco" | Debounced `q=lesco`; result list | C | P1 | BIL-1 |
| TC-FE-BIL-03 | Empty search | none | Search | "No billers found" | C | P2 | — |
| TC-FE-BIL-04 | Consumer number validation | LESCO mask | Enter short/letters | Inline error; Fetch bill disabled | U/C | P0 | — |
| TC-FE-BIL-05 | Inquiry result | 200 unpaid | Fetch bill | Consumer name, amount due, due date, status "Unpaid" (icon+text) | C | P0 | TC-BIL-01 |
| TC-FE-BIL-06 | Consumer ref consistent | 200 | Inquiry and later detail | Same consumer number format in both (DI-17) | C | P2 | — |
| TC-FE-BIL-07 | Already paid | status paid | Fetch | "This bill is already paid"; Pay hidden | C | P0 | TC-BIL-02 |
| TC-FE-BIL-08 | Consumer not found | 404 | Fetch | Field error "Check the consumer number" | C | P0 | — |
| TC-FE-BIL-09 | Biller down | 503 | Fetch | Banner "LESCO payments unavailable right now" | C | P1 | — |
| TC-FE-BIL-10 | Review + auth | Unpaid | Tap Pay | Review sheet → Confirm → biometric/PIN (no slide, DI-15) | C | P0 | BIL-3 |
| TC-FE-BIL-11 | Idempotency on pay | — | Confirm | `Idempotency-Key` + signature headers; double tap → 1 request | C | P0 | BIL-3 |
| TC-FE-BIL-12 | Pay success | completed | Confirm | Receipt with aggregator ref, consumer no., amount | C | P0 | TC-BIL-03 |
| TC-FE-BIL-13 | Pay pending | pending | Confirm | "Processing" state; resolved by poll/push; never "failed" (DI-16) | C | P0 | TC-BIL-04 |
| TC-FE-BIL-14 | Pay failed | failed | Confirm | Reason + "not deducted" + retry | C | P0 | — |
| TC-FE-BIL-15 | Network drop on pay | reset | Confirm | Same key retried; one payment | C/E | P0 | TC-BIL-04 |
| TC-FE-BIL-16 | Bill already paid at pay time | 409 | Confirm | "Already paid" message | C | P1 | TC-BIL-02 |
| TC-FE-BIL-17 | Limits & funds errors | 422 | Confirm | Same mapping as transfers (remaining from meta) | C | P0 | TC-BIL-05 |
| TC-FE-BIL-18 | Step-up | 428 | Confirm | OTP sheet; retry same key | C | P1 | — |
| TC-FE-BIL-19 | Save biller with nickname | After inquiry | "Save biller" → nickname "Home LESCO" | POST; appears in saved list | C | P1 | BIL-4 |
| TC-FE-BIL-20 | One-tap inquiry | Saved biller | Tap saved | Inquiry runs immediately | C/E | P1 | TC-BIL-06 |
| TC-FE-BIL-21 | Delete saved biller | — | Delete + confirm | Removed | C | P2 | — |
| TC-FE-BIL-22 | Top-up operator & number | — | Open Top-Up | Operator picker, number (prefill own, contact picker optional), amount presets | C | P0 | TC-BIL-05 |
| TC-FE-BIL-23 | Top-up amount validation | — | Enter below min / above max | Inline error using biller min/max from API | U/C | P1 | — |
| TC-FE-BIL-24 | Top-up success | completed | Pay | Receipt | C/E | P0 | TC-BIL-05 |
| TC-FE-BIL-25 | Offline | No network | Fetch bill | Offline message + retry | C | P1 | — |
| TC-FE-BIL-26 | Screen reader | VoiceOver | Flow | Amount and due date read, status announced | A11y | P1 | — |
| TC-FE-BIL-27 | Dynamic type | 200% | Inquiry | No clipping | A11y | P2 | — |
| TC-FE-BIL-28 | Full journey | Mock | Maestro bill pay | Passes | E | P0 | testing.md §3 |

## 5. Example tests

```tsx
it('hides Pay for an already-paid bill', async () => {
  mockInquiry({ status: 'paid', amountDue: { amount: '0.00', currency: 'PKR' } });
  render(<BillerScreen billerId="lesco" />);
  fireEvent.changeText(screen.getByLabelText('Consumer number'), '09281048194001');
  fireEvent.press(screen.getByRole('button', { name: 'Fetch bill' }));
  expect(await screen.findByText(/already paid/i)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /pay/i })).toBeNull();
});
```

```yaml
# tests/e2e/bill-payment.yaml
appId: pk.example.bank
---
- runFlow: login.yaml
- tapOn: "Pay Bills"
- tapOn: "Electricity"
- tapOn: "LESCO"
- inputText: "09281048194001"
- tapOn: "Fetch bill"
- assertVisible: "Rs 18,450.00"
- tapOn: "Pay Rs 18,450.00"
- tapOn: "Confirm"
- tapOn: "Use PIN"
- inputText: "482915"
- assertVisible: "Bill paid"
```

## 6. Exit criteria

- All P0 pass; pending path verified.
- Coverage ≥ 70% `src/features/bills`.
