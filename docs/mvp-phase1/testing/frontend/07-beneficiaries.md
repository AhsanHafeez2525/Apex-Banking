# Frontend test plan — 07 Beneficiaries

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [TRF-7](../../../requirements.md#14-transfers), TRF-2 (title fetch), TRF-6 (step-up) |
| Feature spec | [../../frontend/07-beneficiaries.md](../../frontend/07-beneficiaries.md) |
| Master test plan | [../../../testing.md §5.4](../../../testing.md#54-transfers--beneficiaries) (TC-TRF-10, TC-TRF-11, TC-TRF-12, TC-SEC-12) |
| Design issues covered | [DI-14, DI-22](../../design-issues.md) |

In scope: beneficiary list (missing in design, DI-22), add beneficiary (rail, bank picker, IBAN/account/Raast ID), title fetch with name-mismatch warning, OTP step-up on add (428), cooling-off badge, edit nickname, delete.

Code under test:
- `src/apps/mobile/src/app/beneficiaries/index.tsx`, `beneficiaries/add.tsx`, `beneficiaries/[id].tsx`
- `src/apps/mobile/src/features/beneficiaries/api/`, `schemas.ts` (`ibanSchema`, `raastIdSchema`, `accountNumberSchema`)
- `src/apps/mobile/src/features/challenges/components/OtpChallengeSheet.tsx` (shared step-up)

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | PK IBAN validation (24 chars, mod-97), Raast ID (mobile `03XXXXXXXXX` or alias), name similarity for mismatch warning |
| Component | RNTL + MSW | Add flow, title fetch, challenge retry with same Idempotency-Key |
| E2E | Maestro `tests/e2e/beneficiary-add.yaml` | Add → OTP → saved |
| Accessibility | VoiceOver/TalkBack | Bank picker search, title result announced |

## 3. Test data and mocks

| Fixture | Value |
|---|---|
| Valid IBAN | `PK36SCBL0000001123456702` |
| Invalid IBAN | `PK36SCBL000000112345670` (23), bad checksum |
| Raast ID | `03009876543` |

| Endpoint | Mocks |
|---|---|
| `POST /v1/title-fetch` | `200 { title: "MUHAMMAD USMAN KHAN", maskedAccount: "•••• 6702" }` · `404 ACCOUNT_NOT_FOUND` · `429 RATE_LIMITED` · `504 UPSTREAM_TIMEOUT` |
| `GET /v1/beneficiaries` | list incl. `coolingUntil` future; empty |
| `POST /v1/beneficiaries` | `428 CHALLENGE_REQUIRED meta.challengeId, methods:["otp"]` → after OTP `201` · `409 IDEMPOTENCY_CONFLICT` · `409 BENEFICIARY_EXISTS` |
| `POST /v1/challenges/{id}/otp` | `200` · `422 OTP_INVALID` · `422 CHALLENGE_EXPIRED` |
| `PATCH/DELETE /v1/beneficiaries/{id}` | `200/204` · `404` |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-BEN-01 | List renders | 3 beneficiaries | Open | Avatar initials, nickname/title, bank, masked account, last used | C | P1 | — |
| TC-FE-BEN-02 | Empty list | none | Open | Empty state + "Add beneficiary" | C | P1 | — |
| TC-FE-BEN-03 | Search list | 20 items | Type "usman" | Filtered locally | C | P2 | — |
| TC-FE-BEN-04 | Rail choice | Add | Open add | Choose Raast ID / IBAN (Raast or IBFT) / same-bank account (DI-14) | C | P0 | — |
| TC-FE-BEN-05 | IBAN validation | — | Enter invalid fixtures | Inline errors; title fetch not called | U/C | P0 | — |
| TC-FE-BEN-06 | IBAN formatting | — | Paste with spaces/lowercase | Normalised uppercase, grouped by 4 for display | U | P1 | — |
| TC-FE-BEN-07 | Bank picker | IBFT | Open picker | Searchable list; IBAN bank code auto-selects bank | C | P1 | — |
| TC-FE-BEN-08 | Title fetch shown before save | MSW 200 | Continue | Title + "✓ Name verified" (icon + text); Save enabled only after fetch | C | P0 | TC-TRF-12 |
| TC-FE-BEN-09 | Name mismatch warning | User typed "Ali Raza", title differs | Fetch | Warning "Name doesn't match the account holder" requiring explicit confirm | C | P0 | TC-TRF-12 |
| TC-FE-BEN-10 | Account not found | 404 | Fetch | "We couldn't find this account" | C | P0 | — |
| TC-FE-BEN-11 | Title fetch rate limited | 429 | Fetch repeatedly | "Too many lookups, try later"; button disabled for Retry-After | C | P0 | TC-SEC-12 |
| TC-FE-BEN-12 | Title fetch timeout | 504 | Fetch | Retry option; no save without a title | C | P1 | — |
| TC-FE-BEN-13 | Step-up OTP on add | 428 | Save | OTP sheet opens with challengeId | C | P0 | TC-TRF-10 |
| TC-FE-BEN-14 | Retry with same key | OTP OK | Complete OTP | Original POST retried with SAME Idempotency-Key + `X-Challenge-Id` | C | P0 | TC-TRF-10 |
| TC-FE-BEN-15 | OTP invalid/expired | 422 | Enter OTP | Inline errors; expired → resend new challenge | C | P0 | — |
| TC-FE-BEN-16 | Cooling-off badge | coolingUntil future | List & detail | "New — reduced limit until 16:30" badge (icon + text) | C | P0 | TC-TRF-11 |
| TC-FE-BEN-17 | Duplicate beneficiary | 409 DUPLICATE | Save | "Already saved as …" → open existing | C | P2 | — |
| TC-FE-BEN-18 | Edit nickname | — | Edit → save | PATCH sent; list updated optimistically, rolled back on error | C | P1 | — |
| TC-FE-BEN-19 | Delete with confirm | — | Delete | Native confirm alert; DELETE; removed from list | C | P1 | — |
| TC-FE-BEN-20 | Delete 404 | 404 | Delete | Removed locally, list refetched | C | P2 | — |
| TC-FE-BEN-21 | Pay from beneficiary | — | Tap "Send money" | Transfer form pre-filled with beneficiaryId | C | P1 | — |
| TC-FE-BEN-22 | Offline add | No network | Save | Error; nothing saved locally | C | P1 | — |
| TC-FE-BEN-23 | Kill during OTP | Challenge pending | Kill app, relaunch | Add form restarted; no half-saved beneficiary | E | P2 | — |
| TC-FE-BEN-24 | Masking | — | List | Only masked account numbers outside detail | C | P0 | TRF-8 |
| TC-FE-BEN-25 | Screen reader | VoiceOver | Add flow | Fields labelled; verified title announced | A11y | P1 | — |
| TC-FE-BEN-26 | Dynamic type | 200% | Screens | No clipping | A11y | P2 | — |
| TC-FE-BEN-27 | Full flow | Mock | Maestro add → OTP → list | Passes | E | P0 | TC-TRF-12 |

## 5. Example tests

```tsx
it('retries the add with the same Idempotency-Key after OTP', async () => {
  const keys: string[] = [];
  server.use(rest.post('*/v1/beneficiaries', (req, res, ctx) => {
    keys.push(req.headers.get('Idempotency-Key')!);
    return keys.length === 1
      ? res(ctx.status(428), ctx.json({ code: 'CHALLENGE_REQUIRED', meta: { challengeId: 'ch1', methods: ['otp'] } }))
      : res(ctx.status(201), ctx.json({ id: 'b1' }));
  }));
  await addBeneficiaryAndEnterOtp('123456');
  expect(keys[0]).toBe(keys[1]);
});
```

```yaml
# tests/e2e/beneficiary-add.yaml
appId: pk.example.bank
---
- runFlow: login.yaml
- tapOn: "Beneficiaries"
- tapOn: "Add beneficiary"
- tapOn: "Raast ID"
- inputText: "03009876543"
- tapOn: "Verify name"
- assertVisible: "MUHAMMAD USMAN KHAN"
- tapOn: "Save"
- inputText: "123456"
- assertVisible: "Beneficiary added"
```

## 6. Exit criteria

- All P0 pass; same-key retry after challenge proven.
- Coverage ≥ 70% `src/features/beneficiaries`.
