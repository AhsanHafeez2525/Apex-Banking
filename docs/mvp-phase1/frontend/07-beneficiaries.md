# Frontend: 07 Beneficiaries (Payees) & Title Fetch

**App:** `src/apps/mobile` · **Feature folder:** `src/features/beneficiaries/` · **Requirements:** [TRF-7](../../requirements.md), [TRF-2](../../requirements.md) (title fetch), [TRF-6](../../requirements.md) (step-up) · **API:** `/v1/title-fetch`, `/v1/beneficiaries` ([api.md](../../api.md)) · **Design:** payee card on Screen 09 only; management screens missing (DI-14, DI-22) · **Backend:** [../backend/07-beneficiaries.md](../backend/07-beneficiaries.md)

---

## 1. What

Customers save people they pay: a Raast ID (mobile number), an IBAN, or a bank account number on a chosen bank. Before saving, the app shows the **account title** returned by the network (title fetch) so the user can confirm the right person. New beneficiaries have a **cooling-off period** (default 6 h, from config) with a reduced limit; the app explains this. Adding a beneficiary may require an OTP step-up (`428`). Users can edit the nickname and delete beneficiaries.

| In scope | Out of scope |
|---|---|
| Beneficiary list, search, add, edit nickname, delete | Contacts-based Raast lookup with `expo-contacts` (proposal: P1, optional) |
| Rail selection (Raast ID, Raast IBAN, IBFT account/IBAN, intra-bank) | Scam warning interstitials (Phase 2, SEC-1) |
| Bank picker for IBFT | In-app approval instead of OTP (Phase 2) |
| Title fetch + "name doesn't match" warning | |
| Cooling-off badge and remaining reduced limit | |

## 2. Use cases

### UC-07.1 Add beneficiary (primary)
1. Entry: Home quick action **Beneficiaries** → `/beneficiaries` → **Add**; or Transfer → "New payee" ([08](08-transfers.md)).
2. Choose how to pay: **Raast ID (mobile)**, **IBAN**, **Account number** (needs bank), **Apex account** (intra-bank).
3. Enter identifier; for account number pick bank from searchable list.
4. Optional: "Name you expect" (used for mismatch warning, TC-TRF-12).
5. Tap **Verify** → `POST /v1/title-fetch` → title card "MUHAMMAD USMAN KHAN · HBL · ✓ Title verified".
6. If expected name entered and differs → warning "The account name doesn't match what you typed. Check before saving."
7. Enter nickname (default = title in title case) → **Save** → `POST /v1/beneficiaries` (Idempotency-Key, device signature).
8. If 428 → OTP sheet ([04 §4.8](04-login-session.md)) → retry same key.
9. Success → beneficiary detail with cooling-off notice: "New payee — until 4:30 PM today you can send up to Rs 10,000 to Usman."

### UC-07.2 Manage
- **Search** list by nickname/title (client-side filter; list ≤ 200).
- **Edit nickname** → `PATCH /v1/beneficiaries/{id}`.
- **Delete** → native confirm alert "Remove Usman? You can add them again later." → `DELETE`.
- **Pay** → `/transfer?beneficiaryId=…`.

### Alternate flows
| # | Trigger | Behaviour |
|---|---|---|
| A1 | Account not found | "We couldn't find this account. Check the number and bank." |
| A2 | Title fetch timeout / rail down | "We couldn't verify the name right now." Save disabled (never save unverified) |
| A3 | Title-fetch rate limit (scraping protection) | "Too many lookups. Try again in {m} min." |
| A4 | Duplicate beneficiary | 409 `BENEFICIARY_EXISTS` → open existing |
| A5 | Own account typed | `OWN_ACCOUNT` → "This is your own account" (use own-account transfer) |
| A6 | Kill switch `new_beneficiaries_disabled` | "Adding payees is temporarily unavailable." |
| A7 | OTP sheet cancelled | Nothing saved; form keeps data |

## 3. Life cycle

```
/beneficiaries ──Add──> /beneficiaries/new (rail + identifier [+ bank])
                              │ Verify (title-fetch)
                              ▼
                       title card (+ mismatch warning)
                              │ Save (POST, may 428 → OTP sheet → retry same key)
                              ▼
                     /beneficiaries/[id]  (cooling-off notice) ──Pay──> /transfer
```

Form state machine: `editing → verifying → verified | verifyFailed → saving → (challenge → saving) → saved`. Editing the identifier after `verified` resets to `editing` (title must match the identifier that is saved). The server also re-checks: the save request carries `titleFetchId` returned by title fetch, valid 10 min.

Background/kill: form data is in memory; if killed, the user starts again. Idempotency key generated when **Save** is first tapped and kept in the form state until success (reused on 428 retry and network retries).

## 4. UI

### 4.1 Beneficiaries list — `/beneficiaries` (new, DI-22)
- Header "Payees" + "Add" button (Lucide `user-plus`).
- Search field.
- Rows: avatar initials, nickname, sub "HBL · •••• 6543" or "Raast · 0300 ••• 6543", trailing **New** amber chip with clock icon + text while cooling-off (DI-26).
- Swipe actions? No — use row → detail with actions (accessibility, discoverability).
- Empty: "No payees yet. Add someone to send money faster." + Add.

### 4.2 Add payee — `/beneficiaries/new`
- Segmented / list choice: Raast ID · IBAN · Account number · {Brand} account.
- Fields:
  | Rail | Field | Keyboard / mask | Validation |
  |---|---|---|---|
  | Raast ID | Mobile number | number-pad, `3XX XXX XXXX` | PK mobile |
  | IBAN | IBAN | default, uppercase, groups of 4 | 24 chars, `PK\d{2}[A-Z]{4}\d{16}`, mod-97 check |
  | Account number | Bank (picker) + account no. | number-pad | 6–20 digits |
  | Intra-bank | Account number / IBAN | | |
- Bank picker `/beneficiaries/bank-picker` (sheet): search, bank logos (vector or text avatars), list from `GET /v1/banks` (cached 24 h).
- "Verify account" primary button.
- **Title card** (reuses Design Screen 09 payee card): initials, title uppercase, bank, masked identifier, emerald `badge-check` "Name verified". Design's "✓ TITLE FETCHED" label → "Name verified" (plain language).
- Mismatch warning card (amber, `alert-triangle`, text).
- Nickname input (max 30).
- Cooling-off info (cyan info card): "New payees have a lower limit of Rs {coolingLimit} for {hours} hours." Values from `GET /v1/limits` (DI-32).
- **Save payee** (primary).

### 4.3 Payee detail — `/beneficiaries/[id]`
- Title, nickname (edit pencil), rail, bank, masked account, added date, last paid.
- Cooling-off progress: "Full limit from 4:30 PM" (time from `coolingUntil`).
- Actions: **Send money** (primary), **Edit nickname**, **Remove** (destructive, `btn-sleek-danger`).

### Accessibility
- IBAN read in groups ("P K 3 6, A P E X, …") via `accessibilityLabel` formatting.
- Title-verified state announced.
- Errors next to fields with `accessibilityHint`.

## 5. API integration

```json
// GET /v1/banks → 200 (cached 24h)
{ "data": [ { "code": "HBL", "name": "Habib Bank Limited", "rails": ["raast", "ibft"], "imd": "588974" } ] }

// POST /v1/title-fetch   (rate-limited; access token + device headers)
{ "rail": "raast", "accountOrRaastId": "+923009876543", "bankCode": null }
// 200
{ "titleFetchId": "0193tf…", "title": "MUHAMMAD USMAN KHAN", "maskedAccount": "0300•••6543",
  "bankCode": "HBL", "bankName": "Habib Bank Limited", "expiresAt": "…(10 min)" }

// GET /v1/beneficiaries → 200
{ "data": [ { "id": "0193b…", "nickname": "Usman", "title": "MUHAMMAD USMAN KHAN", "rail": "raast",
  "bankCode": "HBL", "maskedAccount": "0300•••6543", "coolingUntil": "2026-11-19T16:30:00Z",
  "coolingLimit": { "amount": "10000.00", "currency": "PKR" }, "lastUsedAt": null, "createdAt": "…" } ],
  "nextCursor": null }

// POST /v1/beneficiaries   Idempotency-Key, X-Device-Signature, [X-Challenge-Id]
{ "titleFetchId": "0193tf…", "nickname": "Usman" }
// 201 beneficiary object  |  428 { "code": "CHALLENGE_REQUIRED", "meta": { "challengeId": "…", "methods": ["otp"] } }

// PATCH /v1/beneficiaries/{id}   { "nickname": "Usman bhai" }     // 200
// DELETE /v1/beneficiaries/{id}                                   // 204
```
Saving by `titleFetchId` (not raw account number) ensures the saved account is exactly the one whose title the user saw. `GET /v1/banks` and `titleFetchId` are additions to api.md flagged for the backend spec.

### Error → UI
| Code | UI |
|---|---|
| 404 `ACCOUNT_NOT_FOUND` (title fetch) | "We couldn't find this account." |
| 502/504 `UPSTREAM_*` | "Couldn't verify right now. Try again." |
| 429 `RATE_LIMITED` | Countdown message |
| 409 `BENEFICIARY_EXISTS` (`meta.beneficiaryId`) | "Already saved" → open it |
| 422 `OWN_ACCOUNT` | "This is your own account." |
| 422 `TITLE_TOKEN_EXPIRED` | Re-verify automatically |
| 428 `CHALLENGE_REQUIRED` | OTP sheet then retry |
| 503 `FEATURE_DISABLED` | Kill-switch message |
| 404 on PATCH/DELETE | Refetch list |

### Query keys
- `['beneficiaries']` list (staleTime 5 min); `['beneficiaries', id]` detail (initialData from list).
- `['banks']` staleTime 24 h.
- Title fetch is a mutation (`useTitleFetch`), not cached (rate-limited, sensitive).
- Create/edit/delete → `invalidateQueries(['beneficiaries'])`; after a transfer, `lastUsedAt` refresh via same invalidation.

## 6. Code structure

```
src/apps/mobile/src/
  app/beneficiaries/index.tsx
  app/beneficiaries/new.tsx
  app/beneficiaries/bank-picker.tsx     # formSheet
  app/beneficiaries/[id].tsx
  features/beneficiaries/
    api/queries.ts          # useBeneficiaries, useBeneficiary, useBanks
    api/mutations.ts        # useTitleFetch, useCreateBeneficiary (wrapped by useStepUp), useUpdateNickname, useDeleteBeneficiary
    components/beneficiary-row.tsx  title-card.tsx  mismatch-warning.tsx  cooling-off-notice.tsx  bank-list.tsx
    hooks/use-add-beneficiary-form.ts   # state machine + idempotency key
    lib/iban.ts             # format, validate mod-97
    lib/name-match.ts       # normalised fuzzy compare for mismatch warning
    schemas.ts
```

```ts
export const addBeneficiarySchema = z.discriminatedUnion('rail', [
  z.object({ rail: z.literal('raast'), raastId: pkMobile }),
  z.object({ rail: z.literal('raast_iban'), iban: ibanPk }),
  z.object({ rail: z.literal('ibft'), bankCode: z.string().min(2), accountNumber: z.string().regex(/^\d{6,20}$/) }),
  z.object({ rail: z.literal('intra'), accountNumber: z.string() }),
]).and(z.object({ expectedName: z.string().max(60).optional(), nickname: z.string().trim().min(1).max(30) }));
```

No beneficiary data persisted on device beyond the in-memory query cache.

## 7. Edge cases
- Name match: ignore case, extra spaces, titles (Mr, Muhammad/Mohammad variants) — warning only, never blocks.
- Title with Urdu characters → render with Noto Nastaliq Urdu fallback.
- Bank supports only IBFT, user chose Raast → bank picker filtered by rail.
- Cooling-off ends while screen open → chip disappears on next refetch (focus).
- Deleting a beneficiary with a pending transfer → allowed; pending transfer unaffected.
- 200+ payees → FlashList and server pagination (cursor) already supported.

## 8. Acceptance checklist
- [ ] Title shown before save; mismatch warning when typed name differs (TC-TRF-12)
- [ ] Unverified accounts can't be saved
- [ ] 428 → OTP → retry with same Idempotency-Key succeeds (TC-TRF-10 pattern)
- [ ] Cooling-off notice and reduced limit shown from API (TC-TRF-11)
- [ ] Title-fetch rate limit message (TC-SEC-12)
- [ ] Edit / delete; other customer's beneficiary id → not found (TC-SEC-01)

## 9. Open questions
- Is OTP step-up required for **every** new beneficiary in Phase 1, or only above a risk threshold? (security.md implies in-app challenge; Phase 1 = OTP.)
- Cooling-off reduced limit amount (config) — confirm default with risk team.
- Should intra-bank (same partner bank) beneficiaries skip cooling-off?
