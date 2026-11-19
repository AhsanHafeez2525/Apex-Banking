# Frontend test plan — 01 Onboarding: mobile number + OTP

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [ONB-1](../../../requirements.md#11-onboarding--kyc), ONB-7 (device-binding notice copy) |
| Feature spec | [../../frontend/01-onboarding-otp.md](../../frontend/01-onboarding-otp.md) |
| Master test plan | [../../../testing.md §5.1](../../../testing.md#51-onboarding--kyc) (TC-ONB-01…04, TC-SEC-12, TC-SEC-13) |
| Design issues covered | [DI-01, DI-02, DI-03, DI-04, DI-05, DI-28, DI-33](../../design-issues.md) |

In scope: splash/welcome (Screen 01), phone entry (Screen 02), OTP entry (Screen 03), resend timer, lockout screen, consent.
Out of scope: OTP generation and storage on the server (see [backend test plan](../backend/01-onboarding-otp.md)).

Code under test:
- `src/apps/mobile/src/app/(auth)/welcome.tsx`, `(auth)/phone.tsx`, `(auth)/otp.tsx`
- `src/apps/mobile/src/features/onboarding/api/mutations.ts` (`useRequestOtp`, `useVerifyOtp`)
- `src/apps/mobile/src/features/onboarding/schemas.ts` (`phoneSchema`, `otpSchema`)
- `src/apps/mobile/src/features/onboarding/components/OtpInput.tsx`, `ResendTimer.tsx`
- `src/apps/mobile/src/features/onboarding/hooks/useOtpCountdown.ts`

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | `phoneSchema` (PK mobile formats), `otpSchema`, `normalisePkPhone()`, countdown hook with fake timers |
| Component | React Native Testing Library + MSW (axios adapter) | Screens render each state, error mapping, button enable/disable, focus |
| E2E | Maestro `tests/e2e/onboarding-otp.yaml` | Real build on iOS + Android simulators, mock backend in `local` env |
| Accessibility | RNTL role/label queries + manual VoiceOver/TalkBack, Dynamic Type 200% | Labels on each OTP cell, timer announced, no clipping |
| Device matrix | [testing.md §8](../../../testing.md#8-accessibility-and-device-matrix) | iOS 16/17/18 (SE, standard, Pro Max), Android 9/12/14 (low-end 2–3 GB) |

Fixed clock (`jest.useFakeTimers()`), no real network, MSW handlers reset per test.

## 3. Test data and mocks

| Fixture | Value |
|---|---|
| Valid phone | `3001234567` → sent as `+923001234567` |
| Invalid phones | `2001234567` (bad prefix), `30012345` (short), `300123456789` (long), `abc` |
| Valid OTP (mock) | `582913` |
| onboardingToken | `onb_test_token` (opaque string) |

| Endpoint | Mock response | Used by |
|---|---|---|
| `POST /v1/onboarding/otp` | `202 { expiresInSec: 120, resendAfterSec: 60 }` | happy path |
| same | `429 RATE_LIMITED` + `Retry-After: 1800` | resend limit |
| same | `400 VALIDATION_FAILED` `meta.fields.phone` | server-side validation |
| same | `503 UPSTREAM_UNAVAILABLE` | SMS gateway down |
| `POST /v1/onboarding/otp/verify` | `200 { onboardingToken, next: "kyc" }` | happy path |
| same | `422 OTP_INVALID` `meta.attemptsRemaining: 2` | wrong code |
| same | `422 OTP_EXPIRED` | expired |
| same | `429 OTP_LOCKED` `meta.lockedUntil` | 3 failures |
| same | `200 { next: "existing_customer" }` | duplicate CNIC / known number → login (TC-ONB-11) |
| any | network error / timeout | offline |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-OTP-01 | Welcome screen renders | Fresh install | Launch app | Logo, 3 value props with Lucide icons (no emoji, DI-28), "Open a new account", "Log in", partner-bank regulatory footnote (DI-33) | C | P1 | — |
| TC-FE-OTP-02 | Phase 2 copy absent | — | Render welcome | No "Smart Vaults / automated savings" text (DI-09) | C | P2 | — |
| TC-FE-OTP-03 | Phone schema accepts PK mobile | — | `phoneSchema.parse('3001234567')`, `'03001234567'`, `'+923001234567'` | All normalise to `+923001234567` | U | P0 | TC-ONB-01 |
| TC-FE-OTP-04 | Phone schema rejects invalid | — | Parse each invalid fixture | Zod error with localized message key | U | P0 | — |
| TC-FE-OTP-05 | Numeric keyboard | — | Focus phone input | `keyboardType="number-pad"`, `textContentType="telephoneNumber"`, full 0–9 keypad (DI-03) | C | P1 | — |
| TC-FE-OTP-06 | Consent unticked by default | — | Render phone screen | Both consents (Terms, NADRA verification) separate and unchecked; CTA disabled (DI-04) | C | P0 | — |
| TC-FE-OTP-07 | CTA enable logic | — | Enter valid number, tick both consents | "Send verification code" enabled only when number valid AND both consents ticked | C | P0 | — |
| TC-FE-OTP-08 | Device-binding notice copy | — | Render phone screen | Text speaks of "this phone" / device key; no "SIM binding" claim (DI-05) | C | P2 | — |
| TC-FE-OTP-09 | Request OTP happy path | MSW 202 | Submit valid number | Loading state on button (disabled, `busy`), navigates to OTP screen with masked number `+92 300 •••• 567` | C | P0 | TC-ONB-01 |
| TC-FE-OTP-10 | Double tap send | MSW delayed 1 s | Tap CTA twice quickly | Exactly one request sent | C | P0 | — |
| TC-FE-OTP-11 | OTP input has 6 cells | On OTP screen | Render | 6 cells, each labelled "Digit n of 6" (DI-02) | C | P0 | — |
| TC-FE-OTP-12 | OTP schema | — | Parse `582913`, `58291`, `58291a` | Only 6 numeric digits accepted | U | P0 | — |
| TC-FE-OTP-13 | Auto-submit on 6th digit | MSW 200 | Type 6 digits | Verify called once; on success routes to `(onboarding)/cnic-scan`; token kept in memory/SecureStore only (not AsyncStorage) | C | P0 | TC-ONB-01, TC-SEC-08 |
| TC-FE-OTP-14 | Paste / SMS autofill | Android | Paste `582913` into first cell | All 6 cells filled; `textContentType="oneTimeCode"` (iOS) / SMS Retriever (Android) wired | C | P1 | — |
| TC-FE-OTP-15 | Expiry countdown | Fake timers | Advance 120 s | Timer shows 02:00 → 00:00; then "Code expired, request a new one" and input disabled | U/C | P0 | TC-ONB-02 |
| TC-FE-OTP-16 | Resend gated at 60 s | Fake timers | Tap resend at 30 s, then at 60 s | Disabled with "Resend in 30s"; enabled at 60 s and calls request OTP | C | P0 | TC-ONB-04 |
| TC-FE-OTP-17 | Wrong code mapping | MSW `OTP_INVALID` attemptsRemaining 2 | Enter wrong code | Inline error near input "Incorrect code. 2 attempts left", cells cleared, focus to cell 1 | C | P0 | TC-ONB-03 |
| TC-FE-OTP-18 | Expired code mapping | MSW `OTP_EXPIRED` | Enter code | "Code expired" + resend button highlighted | C | P0 | TC-ONB-02 |
| TC-FE-OTP-19 | Lockout screen | MSW `OTP_LOCKED` lockedUntil +15 min | Enter code | Lockout screen with time remaining (not a dead end; "Contact support" link) (DI-08) | C | P0 | TC-ONB-03 |
| TC-FE-OTP-20 | Rate limited resend | MSW 429 Retry-After 1800 | Tap resend | Message "Too many requests, try again in 30 min"; resend disabled for Retry-After | C | P0 | TC-ONB-04, TC-SEC-12 |
| TC-FE-OTP-21 | Existing customer | MSW `next: existing_customer` | Verify OTP | Routed to login / new-device flow, not to KYC | C | P0 | TC-ONB-11 |
| TC-FE-OTP-22 | Same UI for unknown vs known number | — | Request OTP for both | Identical copy and timing on screen (no enumeration hint) | C | P1 | TC-SEC-13 |
| TC-FE-OTP-23 | Offline | Network off | Tap send | Offline banner "No internet connection", retry button; no crash | C | P0 | — |
| TC-FE-OTP-24 | Upstream down | MSW 503 | Tap send | Friendly "SMS service busy, try again" with retry | C | P1 | — |
| TC-FE-OTP-25 | Step indicator correct | — | Walk phone → OTP | Step labels progress correctly (e.g. 1 of 5, 2 of 5); never two screens with same step (DI-01) | C | P1 | — |
| TC-FE-OTP-26 | App backgrounded on OTP | On OTP screen | Background 30 s, return | Timer reflects real elapsed time (based on `expiresAt`, not interval count); app-switcher shows privacy overlay | E | P1 | TC-AUTH-08 |
| TC-FE-OTP-27 | App killed mid-flow | OTP requested | Kill and relaunch | Starts at welcome; no stale token used | E | P1 | — |
| TC-FE-OTP-28 | Screenshot blocked on OTP | Android | Attempt screenshot | Blocked (FLAG_SECURE) | E | P0 | TC-CRD-06 (AUTH-8) |
| TC-FE-OTP-29 | Screen reader | VoiceOver/TalkBack | Navigate phone and OTP screens | All controls labelled; timer and errors announced via live region | A11y | P0 | testing.md §8 |
| TC-FE-OTP-30 | Dynamic type 200% | Largest text | Render screens | No clipped text; CTA reachable; touch targets ≥ 44 pt | A11y | P1 | testing.md §8 |
| TC-FE-OTP-31 | Full journey | Mock backend | Maestro flow welcome → phone → OTP → CNIC screen | Passes on iOS and Android | E | P0 | TC-ONB-12 |
| TC-FE-OTP-32 | No PII in logs | Dev build log capture | Run flow | Phone and OTP never appear in console/Sentry breadcrumbs | C/E | P0 | TC-SEC-09 |

## 5. Example tests

```tsx
// src/apps/mobile/src/features/onboarding/components/otp-screen.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { server, rest } from '@/test/msw';
import { OtpScreen } from '@/screens/onboarding/otp';

it('maps OTP_INVALID to an inline error with attempts left', async () => {
  server.use(rest.post('*/v1/onboarding/otp/verify', (_req, res, ctx) =>
    res(ctx.status(422), ctx.json({ code: 'OTP_INVALID', meta: { attemptsRemaining: 2 } }))));
  render(<OtpScreen phone="+923001234567" />);
  '111111'.split('').forEach((d, i) =>
    fireEvent.changeText(screen.getByLabelText(`Digit ${i + 1} of 6`), d));
  expect(await screen.findByText(/2 attempts left/i)).toBeOnTheScreen();
  await waitFor(() => expect(screen.getByLabelText('Digit 1 of 6')).toHaveDisplayValue(''));
});
```

```yaml
# tests/e2e/onboarding-otp.yaml
appId: pk.example.bank
---
- launchApp: { clearState: true }
- tapOn: "Open a new account"
- tapOn: { id: "phone-input" }
- inputText: "3001234567"
- tapOn: { id: "consent-terms" }
- tapOn: { id: "consent-nadra" }
- tapOn: "Send verification code"
- assertVisible: "Enter the 6-digit code"
- inputText: "582913"
- assertVisible: "Scan your CNIC"
```

## 6. Exit criteria

- All P0 cases pass on iOS and Android in CI (component) and nightly (Maestro).
- Branch coverage ≥ 70% for `src/features/onboarding` (OTP parts).
- No open S1/S2 defects; accessibility pass recorded for this release.
