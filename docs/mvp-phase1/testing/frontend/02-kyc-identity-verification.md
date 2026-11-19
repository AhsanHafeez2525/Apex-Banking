# Frontend test plan — 02 KYC: CNIC, selfie liveness, verification status, account opening

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [ONB-2, ONB-3, ONB-4, ONB-5, ONB-6](../../../requirements.md#11-onboarding--kyc) |
| Feature spec | [../../frontend/02-kyc-identity-verification.md](../../frontend/02-kyc-identity-verification.md) |
| Master test plan | [../../../testing.md §5.1](../../../testing.md#51-onboarding--kyc) (TC-ONB-05…12) |
| Design issues covered | [DI-06, DI-07, DI-11, DI-28](../../design-issues.md) |

In scope: CNIC front + back capture (Screen 04 + missing back), on-device blur/glare checks, OCR review/edit form, selfie liveness via vendor SDK, KYC status screen (polling + push), rejected / manual review / pending_external states, account-ready screen.

Code under test:
- `src/apps/mobile/src/app/(onboarding)/cnic-scan.tsx`, `cnic-review.tsx`, `selfie.tsx`, `status.tsx`, `account-ready.tsx`
- `src/apps/mobile/src/features/onboarding/api/` (`useCreateKycCase`, `useKycStatus`, `uploadToPresignedUrl`)
- `src/apps/mobile/src/features/onboarding/hooks/useImageQuality.ts`, `useKycPolling.ts`
- `src/apps/mobile/src/features/onboarding/schemas.ts` (`cnicDetailsSchema`)

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | CNIC number checksum/format `#####-#######-#`, DOB/issue/expiry date rules, quality score thresholds, status → screen mapper |
| Component | RNTL + MSW; camera and vendor SDK mocked (`jest.mock('react-native-vision-camera')`, `jest.mock('@kyc-vendor/sdk')`) | Each KYC state renders, retry flows |
| E2E | Maestro `tests/e2e/onboarding-kyc.yaml` with sandbox identity images injected via simulator camera | Full CNIC → selfie → status → account ready |
| Accessibility | VoiceOver/TalkBack; camera guidance spoken | Capture button labelled, guidance announced |
| Device matrix | testing.md §8 | Low-end Android camera performance (cold camera open < 2 s) |

Upload is tested to the pre-signed URL only — the API must never receive image bytes (ONB-2).

## 3. Test data and mocks

| Fixture | Notes |
|---|---|
| `cnic-front-sharp.jpg`, `cnic-back-sharp.jpg` | Pass quality |
| `cnic-front-blurry.jpg`, `cnic-front-glare.jpg` | Fail quality (TC-ONB-05) |
| OCR result | `{ cnic: "35202-1234567-9", fullName: "TEST USER", dob: "1995-03-01", issueDate: "2021-01-10", expiryDate: "2031-01-10" }` |
| Sandbox identities | match / mismatch / sanctions / NADRA-down (vendor sandbox ranges only) |

| Endpoint | Mock | Use |
|---|---|---|
| `POST /v1/onboarding/kyc` | `201 { caseId, uploads: [{type, url, headers}], sdkToken }` | create case |
| S3 PUT (pre-signed) | `200` / `403` (expired URL) | upload |
| `GET /v1/onboarding/kyc/{caseId}` | `status`: `documents_submitted`, `checks_running`, `approved`, `rejected` (+`reasonCode`), `manual_review`, `pending_external` | status screen |
| same | `401 TOKEN_EXPIRED` (onboarding token expired) | restart |
| `POST /v1/onboarding/kyc` | `409 DUPLICATE_CNIC` | duplicate CNIC |
| any | `400 VALIDATION_FAILED` `meta.fields` | edited fields |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-KYC-01 | Camera permission prompt | First time | Open CNIC scan | Rationale screen before system prompt; deny → settings link, flow not stuck | C | P0 | — |
| TC-FE-KYC-02 | Front capture auto | Sharp image | Hold steady | Auto-capture; "Front captured" with retake option | C/E | P0 | — |
| TC-FE-KYC-03 | Back capture required | Front done | Continue | Back-side capture step shown (DI-06); cannot proceed with front only | C | P0 | — |
| TC-FE-KYC-04 | Blurry image rejected on device | Blurry fixture | Capture | Rejected with guidance "Hold still / more light"; no upload request made | C | P1 | TC-ONB-05 |
| TC-FE-KYC-05 | Glare rejected | Glare fixture | Capture | Glare guidance; no upload | C | P1 | TC-ONB-05 |
| TC-FE-KYC-06 | Guidance not emoji | — | Render scan screen | Lucide icons, text guidance; no emoji (DI-28) | C | P2 | — |
| TC-FE-KYC-07 | OCR prefill editable | OCR fixture | Open review form | Fields pre-filled and editable (DI-06) | C | P0 | — |
| TC-FE-KYC-08 | CNIC format validation | Review form | Enter `3520212345679` / `35202-1234567` | Auto-format to `35202-1234567-9`; short value → inline error | U/C | P0 | — |
| TC-FE-KYC-09 | Date validation | Review form | Expired CNIC, DOB under 18 | Inline errors "CNIC expired", "Must be 18 or older" | U | P0 | — |
| TC-FE-KYC-10 | Server field errors | MSW 400 `meta.fields.fullName` | Submit | Error shown under Full name field | C | P1 | — |
| TC-FE-KYC-11 | Direct-to-S3 upload | MSW 201 | Submit | PUT goes to pre-signed URL; no image bytes sent to `/v1/*` | C | P0 | ONB-2 |
| TC-FE-KYC-12 | Pre-signed URL expired | S3 403 | Upload | Re-requests upload URLs once, then retries; error with retry if it fails again | C | P1 | — |
| TC-FE-KYC-13 | Upload progress & cancel | Slow network | Upload | Progress bar; back button warns before discarding | C | P2 | — |
| TC-FE-KYC-14 | Liveness SDK launched with token | sdkToken | Tap "Take selfie" | SDK started with token from API (never a hardcoded key) | C | P0 | — |
| TC-FE-KYC-15 | Liveness fail & retry | SDK returns fail | Fail once, twice | Retry with tips; after 3rd fail → "We'll review manually" (not rejection) | C | P1 | TC-ONB-09 |
| TC-FE-KYC-16 | No instant "matched" claim | After selfie | Observe | Status screen "Verifying…" — no "NADRA matched 100%" or IBAN until `approved` (DI-07) | C | P0 | — |
| TC-FE-KYC-17 | Polling + push | `checks_running` then `approved` | Wait | Polls with backoff (e.g. 3s→10s→30s), stops on terminal state; push also moves screen | C | P0 | TC-ONB-06 |
| TC-FE-KYC-18 | Approved → account ready | `approved` with account | Status resolves | Account-ready screen shows masked IBAN (valid 24-char format, DI-11) and Raast ID; CTA "Secure this phone" → device binding | C | P0 | TC-ONB-06 |
| TC-FE-KYC-19 | Rejected with reason | `rejected` `NADRA_MISMATCH` | Status resolves | Clear reason + next steps (visit branch / contact support); no retry loop | C | P0 | TC-ONB-07 |
| TC-FE-KYC-20 | Pending external | `pending_external` | Status resolves | "NADRA is busy, we'll notify you"; user can close app safely | C | P0 | TC-ONB-08 |
| TC-FE-KYC-21 | Manual review | `manual_review` | Status resolves | "Under review, usually within 1 working day" + push opt-in | C | P0 | TC-ONB-10 |
| TC-FE-KYC-22 | Duplicate CNIC | MSW 409 | Submit | "You already have an account" → login / device change | C | P0 | TC-ONB-11 |
| TC-FE-KYC-23 | Resume after kill | Case in `checks_running` | Kill app, relaunch | Resumes on status screen (caseId persisted in SecureStore), not at start | E | P1 | — |
| TC-FE-KYC-24 | Onboarding token expired | MSW 401 | Any call | Friendly restart from phone step | C | P1 | — |
| TC-FE-KYC-25 | Offline during capture | Network off | Submit | Images kept in memory, retry when online; never written to shared storage | C | P1 | TC-SEC-08 |
| TC-FE-KYC-26 | Images deleted after upload | Upload success | Inspect app cache | Temp files removed | E | P0 | TC-SEC-08 |
| TC-FE-KYC-27 | Screenshot blocked | Review / account-ready | Attempt screenshot | Blocked (CNIC and IBAN on screen) | E | P0 | AUTH-8 |
| TC-FE-KYC-28 | Screen reader | VoiceOver/TalkBack | Walk flow | Capture button, guidance, status changes announced | A11y | P0 | — |
| TC-FE-KYC-29 | Dynamic type | 200% | Review form | Fields reflow, no clipping | A11y | P1 | — |
| TC-FE-KYC-30 | Full journey | Sandbox match identity | Maestro | CNIC → selfie → approved → account ready on iOS & Android | E | P0 | TC-ONB-12 |

## 5. Example tests

```tsx
// src/apps/mobile/src/screens/onboarding/status/status.test.tsx
it('never shows account details before approval (DI-07)', async () => {
  mockKycStatus({ status: 'checks_running' });
  render(<KycStatus caseId="c1" />);
  expect(await screen.findByText(/verifying your identity/i)).toBeOnTheScreen();
  expect(screen.queryByText(/IBAN/i)).toBeNull();
  mockKycStatus({ status: 'approved', account: { maskedIban: 'PK36 •••• •••• •••• •••• 4821' } });
  jest.advanceTimersByTime(3000);
  expect(await screen.findByText(/PK36/)).toBeOnTheScreen();
});
```

```yaml
# tests/e2e/onboarding-kyc.yaml
appId: pk.example.bank
---
- runFlow: onboarding-otp.yaml
- tapOn: "Capture CNIC front"
- assertVisible: "Now the back of your CNIC"
- tapOn: "Capture CNIC back"
- assertVisible: "Check your details"
- tapOn: "Confirm details"
- tapOn: "Take selfie"
- extendedWaitUntil: { visible: "Your account is ready", timeout: 60000 }
```

## 6. Exit criteria

- All P0 cases pass; each KYC status has a rendered, tested screen.
- Coverage ≥ 70% for `src/features/onboarding` (KYC parts).
- Verified that no image bytes reach `/v1/*` and no CNIC appears in logs.
