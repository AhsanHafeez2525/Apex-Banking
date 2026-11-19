# Frontend: 02 KYC & Identity Verification (CNIC, Selfie, NADRA, Account Opening)

**App:** `src/apps/mobile` · **Feature folder:** `src/features/kyc/` · **Requirements:** [ONB-2, ONB-3, ONB-4, ONB-5, ONB-6](../../requirements.md) · **API:** [api.md §6](../../api.md) · **Design:** Screens 04–05 in [banking-mvp-phase1-screens.md](../../design/banking-mvp-phase1-screens.md) · **Backend:** [../backend/02-kyc-identity-verification.md](../backend/02-kyc-identity-verification.md)

---

## 1. What

After OTP the user proves who they are: CNIC front and back (with on-device quality checks and OCR), personal details review, a liveness selfie through the eKYC vendor SDK, and then waits while the backend runs NADRA Verisys, liveness and sanctions/PEP checks. The result is shown on a **KYC status screen** that handles every state of the KYC state machine. On approval the partner account is opened and the user moves to device binding and PIN setup ([03](03-device-binding-pin-setup.md)).

| In scope | Out of scope |
|---|---|
| CNIC intro, front capture, back capture, quality rejection | Video KYC (Phase 2, ONB-8) |
| OCR review / edit form | NICOP / passport (Phase 2) |
| Liveness selfie via vendor SDK | Tier upgrade (Phase 3) |
| Upload to S3 via pre-signed URLs (images never through our API) | Back-office review UI ([14](14-back-office.md)) |
| KYC status screen: `checks_running`, `pending_external`, `manual_review`, `rejected`, `approved` | |
| Push "account ready" deep link | |

**Design correction (DI-06, DI-07):** the design merges liveness and PIN into one screen and shows "NADRA BIOMETRIC MATCHED 100%" with IBAN instantly. KYC is asynchronous (webhooks, NADRA can be down), so the app shows a status screen instead, and the PIN is created later in its own screens after device binding.

## 2. Use cases

**Actors:** applicant, eKYC vendor SDK, API, NADRA (indirect), compliance officer (indirect, manual review).

### UC-02.1 Capture CNIC (primary)
1. From OTP success the app shows **CNIC intro**: what is needed (original CNIC, good light), camera permission explanation.
2. User grants camera permission (`react-native-vision-camera`).
3. **Front capture:** frame overlay; on-device checks for 4 corners, blur (Laplacian variance) and glare. Auto-capture when all pass; manual shutter after 5 s.
4. Preview "Is everything readable?" → **Use photo** / **Retake**.
5. Same for **back**.
6. App calls `POST /v1/onboarding/kyc` (if no case yet) → gets `caseId`, pre-signed upload URLs and the vendor SDK token.
7. Images upload directly to S3 with `PUT` (progress shown). SHA-256 of each file is sent with the confirm call.

### UC-02.2 Review details (primary)
1. OCR fields (from vendor/OCR result) prefill: full name, father/husband name, CNIC number, date of birth, date of issue, date of expiry, gender.
2. User can edit any field (ONB-2). Edited fields are flagged `userEdited: true` so compliance sees it.
3. User adds mother's maiden name? **No** — only fields the partner requires (open question).
4. Taps **Confirm details**.

### UC-02.3 Liveness selfie (primary)
1. **Selfie intro** screen: remove glasses, good light, "We'll compare your face with your CNIC photo held by NADRA."
2. Vendor SDK opens with the token; user follows head-movement prompts.
3. SDK returns success/failure to the app; the definitive result arrives at the backend via webhook.
4. On SDK failure, the app offers retry; after the 3rd failure the case goes to manual review (ONB-3), and the app shows the manual-review status (not "rejected").

### UC-02.4 Wait for result (primary)
1. App calls `POST /v1/onboarding/kyc/{caseId}/submit` and navigates to **KYC status**.
2. Status is polled `GET /v1/onboarding/kyc/{caseId}` (every 3 s for 60 s, then every 15 s while foreground) and also updated by push `kyc.status_changed`.
3. `approved` → "Your account is ready" with masked IBAN + Raast ID → **Continue** → feature 03.

### Alternate flows
| # | Trigger | Behaviour |
|---|---|---|
| A1 | Camera permission denied | Explain + "Open settings" button; cannot continue without camera. |
| A2 | Blurry / glare / corners missing | Real-time hint chip ("Too much glare — tilt the card"), no upload (TC-ONB-05). |
| A3 | Upload fails | Retry per file with backoff; after 3 failures "Upload failed — check your connection". |
| A4 | Pre-signed URL expired (403 from S3) | Request fresh URLs `POST /v1/onboarding/kyc/{caseId}/uploads/refresh`, retry silently. |
| A5 | `pending_external` (NADRA down) | Status: "Still checking with NADRA. We'll notify you — you can close the app." |
| A6 | `manual_review` | "Our team is reviewing your application. Usually within 1 working day." |
| A7 | `rejected` with reason code | Reason-specific next steps (table §5). |
| A8 | Duplicate CNIC | `DUPLICATE_CNIC` → "This CNIC already has an account. Log in instead." → login (TC-ONB-11). |
| A9 | Onboarding token expired mid-flow | Re-verify phone with OTP; resume same `caseId`. |
| A10 | CNIC expired (OCR expiry < today) | Block before upload: "Your CNIC has expired. Renew it with NADRA to continue." |

## 3. Life cycle

```
/(onboarding)/cnic-intro
   ▼
/(onboarding)/cnic-capture?side=front ──> preview ──> ?side=back ──> preview
   ▼ (POST /kyc → upload URLs; PUT S3 x2; confirm)
/(onboarding)/review-details  (edit OCR)
   ▼
/(onboarding)/selfie-intro ──> vendor SDK (native modal)
   ▼ (POST /kyc/{id}/submit)
/(onboarding)/kyc-status
   ├─ checks_running   (spinner + steps)
   ├─ pending_external (can close app; push later)
   ├─ manual_review    (can close app; push later)
   ├─ rejected         (reason + next steps)
   └─ approved ───────> /(onboarding)/device-setup   (feature 03)
```

### Server KYC states shown in the app
`started → documents_submitted → checks_running → (approved | rejected | manual_review | pending_external)` ([architecture §5.2](../../architecture.md)). The app never decides a state; it only renders `GET /kyc/{caseId}`.

### Client resume rules
- `caseId` and `currentStep` (`cnic_front | cnic_back | review | selfie | submitted`) are stored in secure storage (`kyc.caseId`, `kyc.step`). No images are stored after upload; temp files are deleted from the cache folder right after a successful `PUT`.
- On relaunch with a valid onboarding token: `GET /kyc/{caseId}` → route to the step the server reports (`missingDocuments[]`), or to the status screen if submitted.
- **Background during upload:** uploads continue while the app is foregrounded only; on return, unfinished uploads restart from zero (files are small, ~300 KB JPEG at quality 0.8, max 1600 px long edge).
- **Network drop on submit:** submit is idempotent per case; retry is safe.

## 4. UI

Tokens: `canvas-root`, `card-glass-base`, info cyan `#38BDF8` for verification notices, success `#10B981` for "approved", coral `#EF4444` for rejection. Body text ≥ 15 pt (DI-24). No emoji (DI-28).

### 4.1 CNIC intro — `/(onboarding)/cnic-intro`
- Progress "Step 3 of 5 · CNIC" (DI-01).
- Illustration (vector, not emoji), checklist: "Original CNIC (not a photocopy)", "Good light, no glare", "All 4 corners visible".
- CTA "Scan CNIC". Secondary "Why we need this" → bottom sheet with legal reason.

### 4.2 CNIC capture — `/(onboarding)/cnic-capture` (Design Screen 04)
- Full-screen camera, darkened mask with card-shaped cut-out (ID-1 ratio 85.6×54 mm).
- Header "Front of CNIC" / "Back of CNIC" + step chip "1 of 2" / "2 of 2" (DI-06: back side added).
- Live quality chips (each icon + text): "Corners", "Focus", "Glare". The design's "✓ Real-time match with NADRA Verisys" is removed — matching does not happen on the device.
- Torch toggle (Lucide `flashlight`) and manual shutter (shown after 5 s), both ≥ 48 dp.
- The design card mock with sample name "HAMZA TARIQ" is only a placeholder; the real screen shows the camera feed.
- Screenshot blocking on (`expo-screen-capture`) because the CNIC is PII.

### 4.3 Capture preview — modal inside capture route
- Captured image, "Check that all text is clear", buttons **Retake** (secondary) / **Use photo** (primary).

### 4.4 Review details — `/(onboarding)/review-details` (new screen, DI-06)
- Form (react-hook-form + zod), each field with a visible label and helper text:
  | Field | Input | Validation |
  |---|---|---|
  | Full name (as on CNIC) | text, autoCapitalize words | 2–60 letters, spaces, `.` `-` |
  | Father / husband name | text | same |
  | CNIC number | `number-pad`, mask `XXXXX-XXXXXXX-X` | 13 digits |
  | Date of birth | date picker | age ≥ 18 |
  | Date of issue / expiry | date pickers | expiry ≥ today |
  | Gender | segmented (M/F/X as on CNIC) | required |
- Fields filled by OCR show a small "From your CNIC" caption; edited fields show "Edited".
- CTA "Confirm details". Error shown next to the field.

### 4.5 Selfie intro + SDK — `/(onboarding)/selfie-intro`
- Progress "Step 4 of 5 · Selfie".
- Tips list; CTA "Start selfie check". Opens vendor SDK (Sumsub/Onfido/local — adapter `lib/kyc-sdk.ts` hides which).
- After failure: "We couldn't confirm it's you. {2} attempts left." After 3rd: go to status (manual review).

### 4.6 KYC status — `/(onboarding)/kyc-status` (replaces the instant result on Design Screen 05, DI-07)
| State | Visual | Copy | Actions |
|---|---|---|---|
| `checks_running` | Step list with spinners: Documents ✓, Selfie ✓, NADRA ⏳, Screening ⏳ | "Checking your details. This usually takes under 2 minutes." | none (wait) |
| `pending_external` | Lucide `clock` (amber + label "Waiting") | "NADRA is taking longer than usual. We'll notify you when it's done." | "Close app", "Turn on notifications" |
| `manual_review` | `user-check` | "A member of our team is reviewing your application." + expected time | "Contact support" |
| `rejected` | `x-circle` coral | Reason-specific copy (see §5) | Reason-specific (retake CNIC, visit branch, contact support) |
| `approved` | `check-circle` emerald | "Your account is ready" · IBAN `PK•• •••• •••• •••• •••• 2910` (masked, DI-11) · Raast ID = phone masked | "Continue" → feature 03 |
- Status never shows a percentage "matched 100%" (vendor scores are internal).
- `accessibilityLiveRegion="polite"` announces state changes.

## 5. API integration

Contract owner: [backend/02 §5](../backend/02-kyc-identity-verification.md#5-api).

| Endpoint | Purpose | Auth |
|---|---|---|
| `POST /v1/onboarding/kyc` | Create or resume the case → `caseId`, pre-signed upload URLs (CNIC front, back, selfie), vendor SDK token | `Authorization: Bearer <onboardingToken>`, `Idempotency-Key` |
| `PUT <s3 pre-signed URL>` | Upload each image straight to S3 (never through our API) | URL signature only |
| `POST /v1/onboarding/kyc/{caseId}/uploads/refresh` | New upload URLs when the 5-min URLs expire (max 10 / case / hour) | onboarding token |
| `POST /v1/onboarding/kyc/{caseId}/submit` | Confirm documents (sha256) **and** the reviewed OCR details in one call → starts checks | onboarding token, `Idempotency-Key` |
| `GET /v1/onboarding/kyc/{caseId}` | Poll status (60 / min / case) | onboarding token |

There is no separate "confirm documents" call: the review screen's data and the document hashes go together in `submit`.

```json
// POST /v1/onboarding/kyc  → 201 (200 with fresh URLs when resuming an open case)
{ "caseId": "0193f…", "status": "started",
  "uploads": [
    { "type": "cnic_front", "url": "https://s3…", "method": "PUT", "headers": { "Content-Type": "image/jpeg" }, "expiresIn": 300, "maxBytes": 5242880 },
    { "type": "cnic_back",  "url": "https://s3…", "method": "PUT", "expiresIn": 300, "maxBytes": 5242880 },
    { "type": "selfie",     "url": "https://s3…", "method": "PUT", "expiresIn": 300, "maxBytes": 5242880 }
  ],
  "vendor": { "name": "kyc-vendor", "sdkToken": "…", "expiresIn": 900 } }

// POST /v1/onboarding/kyc/{caseId}/submit  → 202 { "status": "checks_running" }
{ "documents": [ { "type": "cnic_front", "sha256": "ab12…" }, { "type": "cnic_back", "sha256": "cd34…" }, { "type": "selfie", "sha256": "c4…" } ],
  "identity": { "cnicNumber": "3520112345679", "fullName": "…", "fatherOrHusbandName": "…", "dateOfBirth": "1995-04-02",
                "cnicIssueDate": "2020-01-10", "cnicExpiryDate": "2030-01-10", "gender": "M", "editedFields": ["fullName"] },
  "address": { "line1": "…", "city": "Lahore", "province": "Punjab" },
  "occupation": "salaried", "sourceOfFunds": "salary", "expectedMonthlyTurnover": "100000_500000", "pepSelfDeclared": false }

// GET /v1/onboarding/kyc/{caseId} → 200
{ "caseId": "0193f…", "status": "approved", "reasonCode": null,
  "nextSteps": null, "documentAttemptsRemaining": 2,
  "account": { "maskedIban": "PK** …6702", "raastId": "0300*****67" },
  "next": "device_bind", "updatedAt": "2026-11-17T10:15:00Z" }
```

Submit errors: `400 VALIDATION_FAILED` (field errors shown inline on the review screen), `409 STATE_CONFLICT`,
`422 DOCUMENT_MISSING` (re-upload the named image), `422 UNDERAGE`.

### Reason codes → UI
| `reasonCode` | Copy | Action |
|---|---|---|
| `ID_UNREADABLE` | "We couldn't read your CNIC." | Retake CNIC (reopens capture, same case) |
| `ID_EXPIRED` | "Your CNIC has expired." | Info link to NADRA |
| `NADRA_MISMATCH` | "Your details don't match NADRA records." | Contact support / visit branch (TC-ONB-07) |
| `LIVENESS_FAILED` | (only after manual review rejects) "We couldn't verify your selfie." | Contact support |
| `UNDERAGE` | "You must be 18 or older to open an account." | End onboarding |
| `SANCTIONS_HIT` | Never shown verbatim. Generic: "We can't open an account right now." | Contact support |
| `DUPLICATE_CNIC` | "This CNIC already has an account." | Go to login |

Other errors: 401 `TOKEN_EXPIRED` (onboarding token) → re-OTP; 413 file too large → recompress and retry; 429 → backoff.

### TanStack Query
- `kycKeys.case(caseId)` → `useQuery` with `refetchInterval` (3 s for first 60 s, then 15 s; stop on terminal state; paused when app in background via `focusManager`).
- Push handler `kyc.status_changed` → `invalidateQueries(kycKeys.case(caseId))`.
- Mutations: `useCreateKycCase`, `useUploadDocument` (plain axios PUT without our auth interceptor), `useRefreshUploadUrls`, `useSubmitKyc`.

## 6. Code structure

```
src/apps/mobile/src/
  app/(onboarding)/cnic-intro.tsx
  app/(onboarding)/cnic-capture.tsx        # ?side=front|back
  app/(onboarding)/review-details.tsx
  app/(onboarding)/selfie-intro.tsx
  app/(onboarding)/kyc-status.tsx
  features/kyc/
    api/queries.ts            # useKycCase
    api/mutations.ts          # create, upload, confirm, submit, refreshUrls
    components/cnic-camera.tsx        # vision-camera + frame processor
    components/quality-chips.tsx
    components/capture-preview.tsx
    components/kyc-status-view.tsx   # per-state renderers
    components/check-step-list.tsx
    hooks/use-image-quality.ts        # blur/glare/corner detection
    hooks/use-kyc-resume.ts
    lib/kyc-sdk.ts                    # vendor SDK wrapper (interface)
    lib/image-prep.ts                 # resize, jpeg, sha256 (expo-crypto)
    schemas.ts                        # cnicDetailsSchema
    reason-copy.ts                    # reasonCode -> i18n key
```

```ts
export const cnicDetailsSchema = z.object({
  fullName: z.string().trim().min(2).max(60).regex(/^[A-Za-z .'-]+$/),
  fatherName: z.string().trim().min(2).max(60),
  cnic: z.string().regex(/^\d{13}$/),
  dob: z.string().refine(isAdult18, 'under_18'),
  issueDate: z.string(),
  expiryDate: z.string().refine(notExpired, 'cnic_expired'),
  gender: z.enum(['M', 'F', 'X']),
});
```

Storage: `caseId`, `step` in secure store; images only in the temp cache dir, deleted after upload; no CNIC in Zustand persist or logs.

## 7. Edge cases
- Old (non-smart) green CNIC → accepted if NADRA supports; OCR may fail → user types fields.
- User captures back as front → OCR detects missing photo → "This looks like the back of the card."
- Low-end Android: frame processor throttled to 5 fps; fallback manual capture if detection is too slow.
- User locks phone during SDK → SDK cancels; return shows selfie intro with "Try again".
- Push arrives while on another screen → in-app banner "Your account is ready".
- User uninstalls during `manual_review` → reinstall + OTP on the same number resumes the same case (server finds it by phone hash).
- Time zone for dates: DOB sent as plain date `YYYY-MM-DD`, not timestamp.

## 8. Acceptance checklist
- [ ] Front and back captured; blurry/glare rejected on device, nothing uploaded (TC-ONB-05)
- [ ] OCR fields editable and edits flagged (ONB-2)
- [ ] Images go straight to S3 via pre-signed URL; never through the API
- [ ] Matching data → approved, account shown masked (TC-ONB-06)
- [ ] Mismatch → rejected screen with `NADRA_MISMATCH` next steps (TC-ONB-07)
- [ ] NADRA down → "still checking" and push later (TC-ONB-08)
- [ ] 3 liveness failures → manual review, not rejection (TC-ONB-09)
- [ ] Sanctions hit → manual review shown neutrally (TC-ONB-10)
- [ ] Duplicate CNIC routed to login (TC-ONB-11)
- [ ] Screenshots blocked on CNIC capture and review screens
- [ ] Part of the full journey TC-ONB-12

## 9. Open questions
- Which eKYC vendor (Q6)? The SDK wrapper hides it, but OCR output fields depend on it.
- Does the partner require extra fields (mother's name, address, occupation, source of income) for a Tier 1 account? If yes, add a "Personal info" screen before selfie.
- Expected manual review SLA to show users.
