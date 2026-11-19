# Frontend test plan — 08 Transfers (own, intra-bank, Raast, IBFT) and receipts

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [TRF-1…TRF-6, TRF-8](../../../requirements.md#14-transfers) |
| Feature spec | [../../frontend/08-transfers.md](../../frontend/08-transfers.md) |
| Master test plan | [../../../testing.md §5.4](../../../testing.md#54-transfers--beneficiaries) (TC-TRF-01…15) |
| Design issues covered | [DI-12, DI-14, DI-15, DI-16, DI-32, DI-35](../../design-issues.md) |

In scope: send-money form (Screen 09) with rail selection, amount input, purpose code, note; limits widget; review sheet (Screen 10) — **Confirm button + biometric/PIN, no slide-to-send (DI-15)**; OTP step-up (428); result screens success / pending / failed (Screen 11 + missing states, DI-16); receipt share (masked parties).

Code under test:
- `src/apps/mobile/src/app/transfer/index.tsx`, `transfer/review.tsx`, `transfer/result/[id].tsx`
- `src/apps/mobile/src/features/transfers/api/` (`useCreateTransfer`, `useTransferStatus`, `useLimits`, `useReceipt`)
- `src/apps/mobile/src/features/transfers/components/AmountInput.tsx`, `ReviewSheet.tsx`, `ReceiptCard.tsx`
- `src/apps/mobile/src/features/transfers/hooks/useIdempotencyKey.ts`, `src/apps/mobile/src/lib/money.ts`

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | Amount parsing (string minor units, 2 decimals), `useIdempotencyKey` (one key per draft, reused on retry, new after success/edit), status → screen mapping |
| Component | RNTL + MSW | Form, review, auth prompt, challenge, result states |
| E2E | Maestro `tests/e2e/transfer.yaml`, `tests/e2e/transfer-network-drop.yaml` | Full flow; kill network after Confirm |
| Accessibility | VoiceOver/TalkBack | Confirm is a single-tap button (WCAG 2.5.1) |
| Device | Low-end Android | Review sheet open < 300 ms |

## 3. Test data and mocks

| Endpoint | Mocks |
|---|---|
| `GET /v1/limits` | `{ raast: { perTxn, dailyRemaining:{amount:"380000.00"}, monthlyRemaining }, ibft, intra }` |
| `GET /v1/transfers/rails` | all rails enabled · Raast disabled (kill switch) |
| `POST /v1/transfers/quote` | `{ fee:{amount:"0.00"}, totalDebit, remaining, challengeRequired:false }` · fee > 0 · `challengeRequired:true` |
| `POST /v1/transfers` | `201 completed {networkRef}` · `202 pending` · `201 failed {failureCode}` · `428 CHALLENGE_REQUIRED` · `422 INSUFFICIENT_FUNDS` · `422 LIMIT_EXCEEDED meta.remaining` · `422 BENEFICIARY_COOLING_OFF meta.maxAmount meta.coolingUntil` · `422 NEW_DEVICE_COOLING_OFF` · `409 IDEMPOTENCY_CONFLICT` · `409 IDEMPOTENCY_IN_PROGRESS` · `401 INVALID_SIGNATURE` · `429 RATE_LIMITED` · `403 RAIL_DISABLED` · timeout / connection reset |
| `GET /v1/transfers?idempotencyKey=` | `{ data: [pending transfer] }` · `{ data: [] }` |
| `GET /v1/transfers/{id}` | `pending` → `completed` / `failed` |
| `GET /v1/transfers/{id}/receipt` | masked receipt `{ from:{name,maskedAccount}, to:{title,bankName,maskedAccount:"0300 ***6543"}, networkRef, stan, fee, statusNote, failureCode }` |
| Biometric mock | success / cancel / lockout; PIN fallback |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-TRF-01 | Rail selection | — | Open Send | Own account / same bank / Raast / IBFT selectable (DI-14) | C | P0 | — |
| TC-FE-TRF-02 | Pick beneficiary or new | — | Tap "To" | List of beneficiaries + "New payee" → beneficiary add flow | C | P0 | — |
| TC-FE-TRF-03 | Title shown | Beneficiary picked | Form | Verified title + bank + masked ID | C | P0 | TRF-2 |
| TC-FE-TRF-04 | Amount input rules | — | Enter `1,000.505`, `-5`, `0`, `abc`, `00012` | Rejected or normalised to `1000.50`; no float maths | U | P0 | TC-TRF-14 |
| TC-FE-TRF-05 | Amount above available | balance 10,000 | Enter 12,000 | Inline "Not enough balance" before review | C | P1 | — |
| TC-FE-TRF-06 | Limits widget | MSW limits | Form | Shows "You can send Rs 380,000.00 more today" from API; no hardcoded caps (DI-32) | C | P0 | TRF-5 |
| TC-FE-TRF-07 | Fee from API | — | Review | Fee value from API response, not "Free SBP rail" literal (DI-14) | C | P1 | — |
| TC-FE-TRF-08 | Purpose code | — | Open purpose | List maps to SBP purpose codes; body sends `purposeCode` (DI-35) | C | P1 | — |
| TC-FE-TRF-09 | Note field | — | Enter 140 chars | Max length enforced; sent as `note` | C | P2 | — |
| TC-FE-TRF-10 | Review sheet | Valid form | Tap "Review" | Native sheet: to, amount, fee, from, total; close button + swipe | C | P0 | TRF-6 |
| TC-FE-TRF-11 | No slide-to-send | Review | Render | Single-tap "Confirm" button; no slider (DI-15) | C/A11y | P0 | — |
| TC-FE-TRF-12 | Confirm requires biometric/PIN | Review | Tap Confirm | Biometric prompt (PIN fallback); request sent only after success | C | P0 | TRF-6 |
| TC-FE-TRF-13 | Biometric cancelled | — | Cancel prompt | No request; stays on review | C | P0 | — |
| TC-FE-TRF-14 | Signed request headers | — | Confirm | `Idempotency-Key`, `X-Device-Signature`, `X-Timestamp`, `X-Nonce` present | C | P0 | TC-SEC-03 |
| TC-FE-TRF-15 | Double tap Confirm | — | Tap twice | Exactly one request | C | P0 | TC-TRF-07 |
| TC-FE-TRF-16 | Success screen | 200 completed | Confirm | Success with amount, masked recipient, RRN, time PKT; Done → home (balance refetched) | C | P0 | TC-TRF-01/02 |
| TC-FE-TRF-17 | Pending screen | 200 pending | Confirm | "Processing — we'll notify you"; never "failed" (DI-16) | C | P0 | TC-TRF-04 |
| TC-FE-TRF-18 | Pending resolves | pending → completed | Poll / push | Screen updates to success | C | P0 | TC-TRF-04 |
| TC-FE-TRF-19 | Failed screen | 200 failed | Confirm | Failure reason, "Money not deducted / returned to your account", retry (new key) | C | P0 | TC-TRF-03 |
| TC-FE-TRF-20 | Step-up OTP | 428 | Confirm | OTP sheet; retry same key + `X-Challenge-Id` → result | C | P0 | TC-TRF-10 |
| TC-FE-TRF-21 | Insufficient funds | 422 | Confirm | Inline on review, back to amount | C | P0 | TC-TRF-05 |
| TC-FE-TRF-22 | Limit exceeded | 422 meta.remaining | Confirm | "You can send up to Rs 12,500.00 more today" (from meta) | C | P0 | TC-TRF-06 |
| TC-FE-TRF-23 | Cooling-off | 422 BENEFICIARY_COOLING_OFF | Confirm | Explains reduced limit until time from meta | C | P0 | TC-TRF-11 |
| TC-FE-TRF-24 | Idempotency conflict | 409 | Confirm | Generic error; app creates new draft key only after user edits | C | P1 | TC-TRF-08 |
| TC-FE-TRF-25 | Network drop after Confirm | Connection reset | Confirm | Shows "Checking status…"; retries POST with SAME key; final status shown; one debit | C/E | P0 | TC-TRF-15 |
| TC-FE-TRF-26 | App killed after Confirm | — | Kill, relaunch | Pending draft (key, no amounts in plain storage beyond id) leads to status check, not resend with new key | E | P0 | TC-TRF-15 |
| TC-FE-TRF-27 | Rail disabled | 403 RAIL_DISABLED | Open/Confirm | Banner "Raast unavailable, try IBFT" | C | P1 | — |
| TC-FE-TRF-28 | Rate limited | 429 | Confirm | "Too many transfers, try in X min" | C | P1 | TC-SEC-12 |
| TC-FE-TRF-29 | Receipt masked | completed | Share receipt | Image shows masked accounts/Raast ID, amount, RRN, date (DI-16) | C | P1 | TC-TRF-13 |
| TC-FE-TRF-30 | Receipt share file cleanup | — | Share | Temp image removed after share sheet closes | E | P2 | — |
| TC-FE-TRF-31 | Own-account transfer | 2 accounts | From A to B | Rail own; completes < 2 s | E | P0 | TC-TRF-01 |
| TC-FE-TRF-32 | Inactivity on review | Review open 5 min | Wait | Re-auth; draft not auto-submitted | E | P1 | TC-AUTH-08 |
| TC-FE-TRF-33 | Screen reader | VoiceOver | Full flow | Amounts read correctly, result announced | A11y | P0 | testing.md §8 |
| TC-FE-TRF-34 | Dynamic type | 200% | Review sheet | Scrollable; Confirm reachable | A11y | P1 | — |
| TC-FE-TRF-35 | Full journey | Mock | Maestro login → transfer → receipt | Passes iOS & Android | E | P0 | testing.md §3 |
| TC-FE-TRF-36 | New payee is saved before paying | No beneficiaries | New payee → IBAN + bank → title fetch → Continue | `POST /v1/beneficiaries` is called (OTP sheet if 428) **before** the amount screen; amount screen shows the cooling-off banner; no `POST /v1/transfers` without `beneficiaryId` | C | P0 | TC-TRF-11, TC-TRF-12 |
| TC-FE-TRF-37 | Fee comes from the quote | Quote mock fee Rs 15.00 | Enter amount | Fee row "Rs 15.00" and total debit from the quote; never the hardcoded "Free" (DI-14) | C | P0 | — |
| TC-FE-TRF-38 | Rail kill switch | `rails` mock: Raast disabled | Open hub | Raast row disabled with "Paused" text; `403 RAIL_DISABLED` on submit shows the paused message | C | P1 | TC-P2-35 |
| TC-FE-TRF-39 | Recovery after kill | Key in secure store, app killed after Confirm | Relaunch | `GET /v1/transfers?idempotencyKey=` → pending/final screen shown; no second `POST` with a new key | C | P0 | TC-TRF-15 |

## 5. Example tests

```tsx
// src/apps/mobile/src/features/transfers/components/review-sheet.test.tsx
it('requires biometric auth before sending and has no slider (DI-15)', async () => {
  const auth = mockBiometric('success');
  render(<ReviewSheet draft={draft()} />);
  expect(screen.queryByLabelText(/slide/i)).toBeNull();
  fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));
  await waitFor(() => expect(auth).toHaveBeenCalled());
  expect(lastRequest('/v1/transfers').headers['idempotency-key']).toBe(draft().idempotencyKey);
});
```

```yaml
# tests/e2e/transfer-network-drop.yaml
appId: pk.example.bank
---
- runFlow: login.yaml
- tapOn: "Send Money"
- tapOn: "Muhammad Usman Khan"
- inputText: "5000"
- tapOn: "Review"
- runScript: { file: mock-server-drop-next-response.js }
- tapOn: "Confirm"
- tapOn: "Use PIN"
- inputText: "482915"
- extendedWaitUntil: { visible: "Transfer complete", timeout: 30000 }
- runScript: { file: assert-single-debit.js }
```

## 6. Exit criteria

- All P0 pass on iOS and Android, including network-drop and kill cases.
- Coverage ≥ 80% `src/features/transfers` (money path), 100% `useIdempotencyKey`.
- No "failed" shown for unknown outcomes in any test.
