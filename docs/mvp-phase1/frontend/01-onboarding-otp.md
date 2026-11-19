# Frontend: 01 Onboarding — Mobile Number + OTP

**App:** `src/apps/mobile` · **Feature folder:** `src/features/onboarding/` · **Requirements:** [ONB-1](../../requirements.md), [ONB-7](../../requirements.md) (disclosure only) · **API:** [api.md §6 Onboarding & auth](../../api.md) · **Design:** Screens 01–03 in [banking-mvp-phase1-screens.md](../../design/banking-mvp-phase1-screens.md) · **Backend counterpart:** [../backend/01-onboarding-otp.md](../backend/01-onboarding-otp.md)

---

## 1. What

The first step of account opening. The user types a Pakistani mobile number, agrees to the terms and to NADRA verification, gets a 6-digit SMS OTP and enters it. A correct OTP gives the app a short-lived **onboarding token**. The token unlocks KYC ([02](02-kyc-identity-verification.md)), device binding and PIN setup ([03](03-device-binding-pin-setup.md)).

| In scope | Out of scope |
|---|---|
| Splash / welcome screen with "Open account" and "Log in" | Login of an existing customer ([04](04-login-session.md)) |
| Phone entry with +92 prefix, mask and validation | Overseas / foreign numbers (Phase 2, ONB-9) |
| Two separate, unticked consents (Terms, NADRA/KYC authorisation) | Video KYC (Phase 2) |
| OTP entry (6 digits), 120 s expiry timer, 60 s resend cooldown | Urdu UI (open question Q5, strings are externalised anyway) |
| Lockout, rate-limit and error states | |
| Android SMS auto-read, iOS one-time-code autofill | |

**Acceptance criteria (ONB-1):** OTP is 6 digits, valid 120 s, max 3 attempts then 15-min lockout; resend after 60 s, max 3 per hour. The client never stores the OTP.

## 2. Use cases

**Actors:** new customer, SMS gateway (indirect), API.

### UC-01.1 Request OTP (primary)
1. User opens the app for the first time → Splash (Screen 01).
2. Taps **Open a new account** → Phone entry (Screen 02).
3. Types `3001234567`. The field formats it as `300 123 4567`.
4. Ticks **Terms & Privacy** and, separately, **NADRA / KYC verification consent** (both start unticked, see DI-04).
5. Taps **Send code**. The app calls `POST /v1/onboarding/otp`.
6. The app moves to OTP entry (Screen 03). The 120 s timer and 60 s resend cooldown start.

### UC-01.2 Verify OTP (primary)
1. The SMS arrives; Android auto-reads it (SMS Retriever); iOS suggests it above the keyboard.
2. The 6th digit triggers `POST /v1/onboarding/otp/verify` automatically (no extra tap).
3. On success the onboarding token is stored in secure storage and the app routes to `/(onboarding)/cnic-intro`.

### Alternate flows
| # | Trigger | Behaviour |
|---|---|---|
| A1 | Wrong code (attempt 1–2) | Inline error "That code isn't right. 2 tries left." Field clears, keeps focus. |
| A2 | 3rd wrong code | Lockout screen: "Too many attempts. Try again in 15:00." Countdown from `Retry-After`. |
| A3 | Code expired (> 120 s) | "This code has expired." Resend becomes primary action. |
| A4 | Resend tapped after 60 s | New `POST /v1/onboarding/otp`; timer restarts; old code invalid. |
| A5 | 4th resend in an hour | 429 → "You've asked for too many codes. Try again in 42 min." |
| A6 | Wrong number | **Change number** link goes back to Screen 02 with the number prefilled. |
| A7 | Number already belongs to a customer | The response is identical (anti-enumeration, TC-SEC-13). After OTP verify, the API returns `next: "existing_customer"` → app routes to login / new-device flow ([04](04-login-session.md)). |
| A8 | Offline when tapping Send | Banner "No internet connection"; button disabled until reconnect. |
| A9 | Device integrity check fails at launch | Blocked screen from [04 §4.7](04-login-session.md) before any onboarding screen. |

## 3. Life cycle

```
App launch
  └─ RASP + integrity check (lib/security/rasp.ts) ── fail ──> /blocked
        │ pass
        ▼
/(auth)/welcome  (Screen 01)
  ├─ "Log in" ─────────────────────────────> /(auth)/login   (feature 04)
  └─ "Open a new account"
        ▼
/(onboarding)/phone  (Screen 02)  ──POST /onboarding/otp──┐
        ▼                                                 │ 202
/(onboarding)/otp    (Screen 03)  <───────────────────────┘
  ├─ wrong x3 ─> /(onboarding)/otp-locked
  ├─ verify ok, next=kyc ─> /(onboarding)/cnic-intro   (feature 02)
  └─ verify ok, next=existing_customer ─> /(auth)/new-device (feature 04)
```

### Client state machine (`useOtpFlow`)

| State | Enter when | Leaves to |
|---|---|---|
| `idle` | Screen 02 mounted | `sending` |
| `sending` | Send tapped | `awaitingCode` (202) · `rateLimited` (429) · `idle` (error) |
| `awaitingCode` | OTP sent | `verifying` (6 digits) · `expired` (timer 0) |
| `verifying` | 6 digits entered | `verified` · `awaitingCode` (wrong, attempts left) · `locked` |
| `expired` | 120 s passed | `sending` (resend) |
| `locked` | 3 wrong / server `OTP_LOCKED` | `idle` after `Retry-After` |
| `verified` | 200 with token | terminal → navigation |

### App kill / background / network
- **Background:** timers are computed from `expiresAt` / `resendAvailableAt` returned by the API (absolute timestamps), not from a JS interval, so they stay correct after backgrounding.
- **App killed after OTP sent:** on relaunch the app starts at Welcome. The flow state (phone, `expiresAt`) is kept in memory only; the user simply requests a new code. Nothing about the OTP is persisted.
- **App killed after verify:** the onboarding token lives in `expo-secure-store` (`onboarding.token`, `onboarding.expiresAt`). On relaunch, if it is still valid, the app resumes at the KYC step returned by `GET /v1/onboarding/kyc/{caseId}` (feature 02).
- **Network drop during verify:** the mutation is retried once automatically (verify is idempotent for the same code); on second failure, an inline "Couldn't check the code. Tap to retry." keeps the entered digits.

## 4. UI

Tokens: `canvas-root #080D1A`, `card-glass-base`, `text-primary`, `text-secondary #94A3B8`, `accent-gold`, `accent-cyan`, `ctaPrimary` gradient. Typography uses the corrected scale (body ≥ 15–17 pt, captions ≥ 12 pt, Dynamic Type on; DI-24). Icons are Lucide (DI-28).

### 4.1 Welcome — `/(auth)/welcome` (Design Screen 01)
- **Layout:** brand mark, headline, 3 value props as icon + text rows, primary CTA, secondary text button, regulatory footer.
- **Value props (Phase 1 only, DI-09):** "Instant Raast transfers", "Open an account in about 10 minutes", "Debit card controls". Replace "Titanium Debit & Smart Vaults / automated savings" (Phase 2) and emoji icons (DI-28) with Lucide `zap`, `shield-check`, `credit-card`.
- **CTA:** "Open a new account" (`Button variant="primary"`), "I already have an account · Log in" (`variant="ghost"`).
- **Footer copy (DI-33):** "Banking services provided by {PartnerBankName}, regulated by the State Bank of Pakistan." Value from remote config / i18n, never hardcoded to our brand.
- **Background:** solid `canvas-root` with the splash gradient; no blur effects (DI-29).

### 4.2 Phone entry — `/(onboarding)/phone` (Design Screen 02)
- **Progress:** "Step 1 of 5 · Mobile number" (steps: Mobile, Verify, CNIC, Selfie, Security). Corrects DI-01.
- **Field:** fixed prefix pill `+92` (not a dropdown in Phase 1, Pakistan only), input `keyboardType="number-pad"`, `textContentType="telephoneNumber"`, `autoComplete="tel"`. Uses the system keypad, not the custom 1–6 keypad in the design (DI-03).
- **Mask:** `3XX XXX XXXX`; accepts paste of `03001234567`, `+923001234567`, `923001234567` and normalises to E.164 `+923001234567`.
- **Info card (DI-05):** "This phone will be registered to your account with a security key stored on the device. If you change phones later, you'll need to verify again." No "SIM binding" claim.
- **Consents (DI-04):** two separate checkboxes, both unticked:
  1. "I agree to the [Terms of Service] and [Privacy Notice]."
  2. "I authorise {PartnerBank} to verify my identity with NADRA and screening services."
  Links open in an in-app browser (`expo-web-browser`), not a WebView.
- **CTA:** "Send code", disabled until valid number + both consents.
- **States:** sending (button spinner + `accessibilityState.busy`), error inline below field, offline banner, rate-limited message with countdown.

### 4.3 OTP entry — `/(onboarding)/otp` (Design Screen 03)
- **Progress:** "Step 2 of 5 · Verify" (DI-01).
- **Title:** "Enter the 6-digit code" · sub: "Sent to +92 300 ••• 4567 · Change". Number is partially masked.
- **Input:** **6** cells (design shows 4, DI-02), single hidden `TextInput` with `textContentType="oneTimeCode"`, `autoComplete="sms-otp"`, `keyboardType="number-pad"`, `maxLength=6`. Android auto-read via SMS Retriever (`react-native-otp-verify`), no READ_SMS permission.
- **Timer:** "Code expires in 1:42" (`text-secondary`, info cyan icon). When < 30 s, label turns warning with icon + text, not colour alone.
- **Resend:** text button "Resend code in 0:42" → "Resend code".
- **Error:** inline under cells, `accessibilityLiveRegion="polite"` / `AccessibilityInfo.announceForAccessibility`.
- **No PIN or security key messaging here** (that belongs to feature 03).

### 4.4 OTP locked — `/(onboarding)/otp-locked`
- Lucide `lock` icon, "Too many attempts", "For your security, try again in 14:59.", countdown from `Retry-After`, secondary "Contact support" → FAQ ([13](13-support.md)).

### Accessibility
- Every OTP cell group has one label: "Verification code, 6 digits, 3 entered".
- Touch targets ≥ 44 pt; checkbox rows are fully tappable.
- Screen reader reads timer updates at most every 30 s (no spam).
- Supports 200% text: layout scrolls; CTA sticks above the keyboard (`KeyboardAvoidingView`).

## 5. API integration

| Endpoint | When | Headers |
|---|---|---|
| `POST /v1/onboarding/otp` | Send / resend | `X-Request-Id`, `X-App-Version`, `X-Platform` |
| `POST /v1/onboarding/otp/verify` | 6 digits entered | same |

**Request OTP**
```json
// POST /v1/onboarding/otp
{ "phone": "+923001234567", "consents": { "terms": "2026-11-01", "kyc": "2026-11-01" } }
// 202 Accepted (identical shape for new and existing numbers)
{ "otpSessionId": "0193f…", "expiresAt": "2026-11-19T10:02:00Z", "resendAvailableAt": "2026-11-19T10:01:00Z", "codeLength": 6 }
```
Consent values are the version identifiers of the documents accepted (backend stores them with a timestamp).

**Verify OTP**
```json
// POST /v1/onboarding/otp/verify
{ "otpSessionId": "0193f…", "code": "582913" }
// 200
{ "onboardingToken": "eyJ…", "expiresAt": "2026-11-19T10:31:00Z", "next": "kyc" }   // or "existing_customer"
```

### Error → UI mapping
| HTTP / `code` | UI |
|---|---|
| 400 `VALIDATION_FAILED` (`meta.fields.phone`) | "Enter a valid Pakistani mobile number." |
| 422 `OTP_INVALID` (`meta.attemptsRemaining`) | "That code isn't right. {n} tries left." |
| 422 `OTP_EXPIRED` | "This code has expired. Request a new one." |
| 423/429 `OTP_LOCKED` + `Retry-After` | Navigate to otp-locked with countdown |
| 429 `RATE_LIMITED` + `Retry-After` | "Too many codes requested. Try again in {mm} min." |
| 403 `DEVICE_COMPROMISED` | `/blocked` |
| 5xx / network | "Something went wrong. Try again." with retry |

### TanStack Query
- Both calls are `useMutation` (`onboardingKeys.otp`, `onboardingKeys.verify`); nothing is cached.
- `retry: 0` for send (the server counts sends); `retry: 1` for verify on network errors only.
- On verify success: `secureStore.set('onboarding.token')`, `queryClient.removeQueries(onboardingKeys.all)`.

## 6. Code structure

```
src/apps/mobile/src/
  app/(auth)/welcome.tsx                 # renders <Welcome/>
  app/(onboarding)/_layout.tsx           # stack, progress header, guards token
  app/(onboarding)/phone.tsx
  app/(onboarding)/otp.tsx
  app/(onboarding)/otp-locked.tsx
  features/onboarding/
    api/mutations.ts                     # useRequestOtp, useVerifyOtp
    components/phone-input.tsx           # +92 pill + masked input
    components/consent-checkbox.tsx
    components/otp-input.tsx             # 6 cells, oneTimeCode
    components/countdown-text.tsx
    hooks/use-otp-flow.ts                # state machine above
    hooks/use-sms-retriever.ts           # Android auto-read
    schemas.ts                           # zod
    types.ts
    onboarding-token.ts                  # secure-store get/set/clear
  lib/i18n/en.json                       # onboarding.* strings
```

```ts
// features/onboarding/schemas.ts
export const phoneSchema = z.object({
  phone: z.string().transform(normalisePkMobile).refine(v => /^\+923\d{9}$/.test(v), 'invalid_phone'),
  termsAccepted: z.literal(true),
  kycConsent: z.literal(true),
});
export const otpSchema = z.object({ code: z.string().regex(/^\d{6}$/) });
```

**Storage:** onboarding token → `expo-secure-store` with `keychainAccessible: WHEN_UNLOCKED_THIS_DEVICE_ONLY`. Phone number and timers → in-memory Zustand `onboarding.store.ts` (not persisted). Nothing in AsyncStorage/MMKV (CLAUDE.md rule 10).

## 7. Edge cases
- User pastes a 6-digit code into the first cell → fill all cells and submit.
- iOS autofill inserts code with spaces → strip non-digits.
- Device clock wrong → use server `expiresAt` minus server `Date` header offset for timers.
- Dual-SIM phone, SMS arrives on the other SIM → manual entry still works; no SIM checks in Phase 1.
- User backgrounds the app to open SMS app → returning keeps focus on OTP input.
- Number with a leading 0 typed after +92 (`+92 0300…`) → drop the extra 0.
- Screen rotated / large font → scrollable, no clipped CTA.
- Analytics events never include the phone number or code (masking logger, CLAUDE.md rule 7).

## 8. Acceptance checklist
- [ ] 6 OTP cells, autofill works on iOS and Android (TC-ONB-01)
- [ ] Expiry message after 120 s (TC-ONB-02)
- [ ] Lockout screen after 3 wrong codes, countdown from `Retry-After` (TC-ONB-03)
- [ ] 4th resend in an hour shows rate-limit message (TC-ONB-04)
- [ ] Same UI for existing and new numbers until verify (TC-SEC-13)
- [ ] Consents unticked and separate; Send disabled until both ticked (DI-04)
- [ ] Onboarding token only in secure store (TC-SEC-08)
- [ ] Full journey part of TC-ONB-12 (Maestro `onboarding.yaml`)
- [ ] VoiceOver/TalkBack can complete the flow

## 9. Open questions
- Final partner bank name and legal copy for the welcome footer (Q1, Q3).
- Do we keep a "Change country" control for Phase 2 overseas onboarding, or hide it fully in Phase 1? (Proposal: hide.)
- Should the existing-customer case after OTP go straight to new-device login, or ask "Is this a new phone?" first?
