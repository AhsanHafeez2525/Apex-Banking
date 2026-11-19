# Frontend Security — 02 KYC: CNIC, Selfie Liveness, NADRA, Account Opening

**Requirements:** ONB-2, ONB-3, ONB-4, ONB-5, ONB-6 · **Screens:** 04 CNIC scan, 05 Liveness (split per DI-07), KYC status screens (DI-07)
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/02-kyc-identity-verification.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Capture CNIC front and back (OCR, editable fields), selfie liveness through the vendor SDK, poll KYC status until approved / rejected / manual review / pending external. |
| Data handled | CNIC images, CNIC number, name, DOB, issue/expiry date, selfie / liveness video frames, vendor SDK token, pre-signed S3 upload URLs, `caseId`, `onboardingToken`. All are high-sensitivity PII. |
| Endpoints / SDKs | `POST /v1/onboarding/kyc` (upload URLs + SDK token), direct `PUT` to S3 pre-signed URLs, KYC vendor SDK, `GET /v1/onboarding/kyc/{caseId}` |
| Trust boundary | The client never decides a KYC outcome. OCR values are user-editable hints; the server and vendor decide. |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Spoofing | Identity fraud with a stolen CNIC | Photo of someone else's CNIC | Mule account | High | Liveness through vendor SDK + NADRA photo match server-side; client cannot skip SDK | T1, T2 |
| 2 | Spoofing | Injected camera feed / virtual camera | Emulator or hooked camera feeds pre-recorded video | Liveness bypass | Medium | RASP emulator/hook detection; vendor SDK injection detection; server checks vendor result, not client flags | T4 |
| 3 | Tampering | Client sends a fake "liveness passed" | Frida hooks SDK callback to return success | KYC approved without liveness | Medium | Server reads the result only from the vendor (webhook / `getResult`), never from the app | T4 |
| 4 | Tampering | OCR fields edited to another person's CNIC number | User edits number after OCR | Mismatch hidden | Medium | Server matches number + name + photo with NADRA; edited fields flagged to the server (`ocrEdited: true`) | — |
| 5 | Info disclosure | CNIC images left on the device | Images saved to gallery or cache dir | PII leak on lost phone / backup | High | Capture into app-private temp dir; never into Photos; delete after upload succeeds; excluded from backups | T10 |
| 6 | Info disclosure | Pre-signed URL leaked | URL in logs or Sentry | Upload/overwrite by attacker during validity | Low | URL never logged; ≤5 min validity; single object key; `Content-MD5`/sha256 sent | T10 |
| 7 | Info disclosure | Screenshots / screen-sharing of CNIC and selfie | Scam caller asks user to share the screen | Identity data leaked | Medium | `FLAG_SECURE` on CNIC review and status screens with identity data | T3 |
| 8 | Info disclosure | PII in crash reports | Crash during OCR includes field values in breadcrumbs | PII to Sentry | Medium | Sentry scrubbing of `cnic`, `name`, `dob`, image URIs; no PII in navigation params | — |
| 9 | Elevation | Deep link to "account ready" | Open status/success route directly | User thinks account is open; phishing confusion | Low | Status screen always reads `GET /kyc/{caseId}`; no client-side success state | T2 |
| 10 | Spoofing | Fake KYC screens (phishing) | Clone app asks for CNIC photos | Identity theft | Medium | Store-only distribution; education copy; App Attest/Play Integrity at device binding | T2 |
| 11 | DoS | Repeated case creation | Script creates many cases | Vendor cost | Low | Server rate limits per `onboardingToken`/device; client disables CTA while pending | T6 |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | CNIC and selfie images only in the app's cache directory (`FileSystem.cacheDirectory`), marked excluded from iCloud/Android backup (`android:allowBackup="false"`, `NSURLIsExcludedFromBackupKey`). Delete immediately after a 2xx upload and on cancel. Never write to the photo library. OCR field values in memory only (react-hook-form state), not persisted. `caseId` may be stored in `expo-secure-store` to resume. |
| CRYPTO | Compute sha256 of each image on device and send it with the upload so the server can verify integrity. No custom crypto. |
| AUTH | All KYC calls carry `onboardingToken` in memory/secure-store. KYC outcome comes only from the API. |
| NETWORK | API calls pinned. S3 uploads go to the allow-listed S3 host only (pinned as well, or at least TLS-only with ATS); reject any upload URL whose host is not on the allowlist. Vendor SDK traffic follows the vendor's pinning. |
| PLATFORM | Camera permission requested at the moment of capture with a clear purpose string. `FLAG_SECURE` on CNIC capture/review, selfie and KYC status screens. App-switcher blur. Deep links into KYC routes are blocked unless the onboarding session is valid and at that step. |
| CODE | zod: CNIC `^\d{5}-\d{7}-\d$`, name letters/spaces 2–60, DOB in the past and ≥18 years. Strip control characters. Vendor SDK version pinned and reviewed (supply chain T11). |
| RESILIENCE | RASP must be active during capture: emulator, hook, virtual camera, debugger. On detection, abort the SDK session and show the blocked screen. |
| PRIVACY | Explain why each image is needed. Show masked CNIC (`35201-•••••••-9`) on any screen after review. Data-safety / privacy labels list camera, photos (no), identity documents. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-KYC-01 | Images left on device | Complete CNIC + selfie; inspect sandbox via objection / jailbroken iPhone / `adb shell run-as` | No images or frames left in cache, documents, gallery | P0 | TC-SEC-08 |
| TC-SEC-FE-KYC-02 | Backup exposure | `adb backup` and iTunes encrypted backup after KYC | No KYC images or PII in backup | P0 | TC-SEC-08 |
| TC-SEC-FE-KYC-03 | Forged liveness callback | Frida hook on vendor SDK success callback | Server status still from vendor; case not approved | P0 | TC-SEC-07 |
| TC-SEC-FE-KYC-04 | Virtual camera / emulator | Run capture on emulator with virtual camera | RASP or vendor SDK blocks; no approval | P0 | TC-SEC-06 |
| TC-SEC-FE-KYC-05 | Upload URL host swap | Hook response to return an attacker host as upload URL | Client refuses non-allowlisted host | P0 | — |
| TC-SEC-FE-KYC-06 | Upload interception | Burp with user CA on S3 upload | Connection refused (TLS/pinning) | P0 | TC-SEC-05 |
| TC-SEC-FE-KYC-07 | Integrity of upload | Modify image bytes in transit (debug proxy on test build) | Server rejects sha256 mismatch; client shows retry | P1 | — |
| TC-SEC-FE-KYC-08 | Screenshot on CNIC review | Screenshot / screen record | Blocked / blank | P0 | — |
| TC-SEC-FE-KYC-09 | App switcher | Background on review and status screens | Overlay shown | P1 | TC-SEC-16 |
| TC-SEC-FE-KYC-10 | PII in logs | grep `logcat` / Sentry for CNIC, name, DOB, pre-signed URL | None | P0 | TC-SEC-09 |
| TC-SEC-FE-KYC-11 | OCR field injection | Edit name to `<img onerror>`, SQL, 500 chars, RTL override chars | Rejected by zod; no crash | P0 | TC-SEC-10 |
| TC-SEC-FE-KYC-12 | Mass assignment | Add `status: approved`, `tier: 2` to the create-case body via Frida | Server rejects unknown fields (400) | P0 | TC-SEC-11 |
| TC-SEC-FE-KYC-13 | Deep link to success | Open the account-ready / status route with another `caseId` | Status from API; 404 for not-owned case | P0 | TC-SEC-01, TC-SEC-15 |
| TC-SEC-FE-KYC-14 | Camera permission denied | Deny permission | Clear explanation, settings link, no crash, no fallback to gallery upload | P2 | — |
| TC-SEC-FE-KYC-15 | Gallery injection | Try to pick an image instead of live capture | Not offered (live capture only) | P1 | — |
| TC-SEC-FE-KYC-16 | SDK token reuse | Reuse an old vendor SDK token after expiry | SDK refuses; app requests a new one | P1 | — |
| TC-SEC-FE-KYC-17 | Static scan of SDK | MobSF + SCA on vendor SDK version | No known critical CVEs; permissions match purpose | P0 | TC-SEC-19 |

## 5. Design-related security notes

- **DI-07** — Screen 05 shows "NADRA BIOMETRIC MATCHED 100%" plus IBAN and Raast ID instantly. KYC is asynchronous and can be `pending_external`, `manual_review` or `rejected`. The UI must render only the server status. Showing success before approval trains users to trust fake screens.
- **DI-06** — Only the CNIC front is designed. Back capture, the editable OCR review screen and the blur/glare rejection state are missing. The review screen must mask nothing the user needs to correct, but must be `FLAG_SECURE`.
- **DI-28** — Emoji in the CNIC screen; replace with icons (not a security issue on its own, but consistent visuals help users spot clones).
- Never show a confidence score ("100%") to the user; it leaks vendor tuning and is meaningless to customers.

## 6. Release checklist (this feature)

- [ ] Images deleted after upload; excluded from backups (KYC-01/02)
- [ ] Vendor SDK result never trusted from the client (KYC-03)
- [ ] Upload host allowlist (KYC-05)
- [ ] `FLAG_SECURE` on capture, review, status
- [ ] No PII in logs/Sentry; masked CNIC after review
- [ ] Vendor SDK version reviewed and pinned; DPA signed (integrations.md §4)
