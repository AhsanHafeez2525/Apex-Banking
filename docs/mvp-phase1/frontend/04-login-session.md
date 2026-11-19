# Frontend: 04 Login, Session & Device Security

**App:** `src/apps/mobile` · **Feature folder:** `src/features/auth/` · **Requirements:** [AUTH-1 … AUTH-8](../../requirements.md) · **API:** `/v1/auth/*`, `/v1/challenges/{id}/otp` ([api.md](../../api.md)) · **Design:** Screen 06; settings part of Screen 42 · **Backend:** [../backend/04-login-session.md](../backend/04-login-session.md)

---

## 1. What

Everything that keeps a customer logged in safely on their bound device: PIN and biometric login (device-signed server challenge), token handling (10-min access JWT in memory, rotating refresh token in secure storage), 5-min inactivity re-auth, app-switcher privacy, lockouts, new-device login (OTP + selfie + cooling-off), device-integrity block, TLS pinning, screenshot blocking, logout / log out everywhere, change PIN, and the shared OTP step-up sheet used by money flows.

| In scope | Out of scope |
|---|---|
| Login with PIN or biometrics (AUTH-1/2) | Trusted devices list, in-app approvals (Phase 2) |
| Silent token refresh, reuse handling (AUTH-3) | Risk-based auth (Phase 3) |
| Inactivity timeout + privacy overlay (AUTH-4) | |
| New-device login (AUTH-5) | |
| RASP + server attestation (AUTH-6), TLS pinning (AUTH-7), screenshot block (AUTH-8) | |
| Lockout screens, change PIN, logout, OTP step-up sheet | |

## 2. Use cases

### UC-04.1 Biometric login (primary)
1. App opens (cold or after timeout) → `/(auth)/login` (Design Screen 06).
2. If biometric enabled → system prompt appears automatically.
3. Success unlocks `biometric-login-key`; app calls `POST /v1/auth/login/challenge` → `nonce`, signs it, calls `POST /v1/auth/login { method: "biometric" }`.
4. Tokens stored → `/(tabs)/home` (or the deep-link target saved before login).

### UC-04.2 PIN login
1. User taps **Use PIN** (or biometrics not enabled / failed 3 times).
2. Enters 6 digits → challenge → `POST /v1/auth/login { method: "pin", pin, signature }` (device key signature).
3. Wrong PIN → "Wrong PIN. 3 tries left." 5th wrong → lockout screen 30 min (TC-AUTH-02).

### UC-04.3 Silent refresh
Axios interceptor: on 401 `TOKEN_EXPIRED` → single-flight `POST /v1/auth/token/refresh` → retry original request once. If refresh returns 401 `TOKEN_REUSED` (family revoked) → wipe tokens; 401 `SESSION_IDLE` → re-auth overlay (UC-04.4), go to login with "For your security, please log in again." (TC-AUTH-07).

### UC-04.4 Inactivity
No touch for 5 min while foreground, or app in background > 5 min (or immediately on background for screens flagged sensitive) → session store `locked` → re-auth screen overlay (biometric/PIN) without losing navigation state. Server also enforces idle timeout.

### UC-04.5 New-device login (AUTH-5)
Contract: [backend/04 §5.6](../backend/04-login-session.md#56-device-change).
1. User installs on a new phone → Welcome → **Log in** → phone number → `POST /v1/auth/device-change/start { phone }` (always `202`, enumeration-safe; OTP is sent if the number has an account).
2. OTP screen (feature 01 component) → `POST /v1/auth/device-change/verify-otp { challengeId, code }` → `{ selfieSdkToken }`.
3. **Selfie re-check** with the vendor SDK (feature 02 component) → `POST /v1/auth/device-change/selfie { vendorRef }` → `{ deviceChangeToken }` (or `422 FACE_MISMATCH` → "We couldn't match your selfie", retry / support).
4. Generate the device key (feature 03 `useDeviceSetup`) → existing PIN → `POST /v1/auth/device-change/complete { pin }` signed by the new device key → tokens + `coolingOffUntil`. The old device is revoked by the server.
5. Notice screen: "Your account was moved to this phone. Your old phone has been logged out. For 24 hours, transfers are limited to Rs 25,000." (amount from API, DI-32).
6. Old device: its token family is revoked; the next login returns 403 `DEVICE_NOT_BOUND` → shows "This phone is no longer registered".

### UC-04.6 OTP step-up (shared)
Any request returning 428 `CHALLENGE_REQUIRED` with `methods: ["otp"]` opens the **OtpChallengeSheet**: SMS sent automatically, user enters code → `POST /v1/challenges/{id}/otp` → the original request is retried by the caller with the **same Idempotency-Key** + `X-Challenge-Id`. Used by transfers ([08](08-transfers.md)), beneficiaries ([07](07-beneficiaries.md)), card limits, PIN change.

### UC-04.7 Change PIN / logout
- Settings → Security → Change PIN: current PIN → new PIN → confirm → `PUT /v1/auth/pin` (may return 428). Security notification is sent by server (NOT-3).
- Logout: `POST /v1/auth/logout` → wipe tokens, keep `deviceId` and keys (device stays bound). "Log out everywhere" → `POST /v1/auth/logout-all` (TC-AUTH-10).

### Alternate flows
| # | Trigger | Behaviour |
|---|---|---|
| A1 | Biometric cancelled | Stay on login, show PIN pad |
| A2 | Biometric key invalidated (new fingerprint) | "Biometrics changed. Log in with PIN, then turn it on again." |
| A3 | Account locked (`AUTH_LOCKED`, `Retry-After`) | Lockout screen with countdown + support |
| A4 | Account blocked by bank (`ACCOUNT_BLOCKED`) | Blocked info screen + complaint link |
| A5 | Pinning failure (cert mismatch) | "Secure connection couldn't be established" — no bypass |
| A6 | Force update (`426` / `APP_UPDATE_REQUIRED`) | Full-screen "Update required" with store link (DI-22) |
| A7 | Offline at launch | Login screen with offline banner; cached data is NOT shown before auth |

## 3. Life cycle

```
Cold start
  ├─ init pinning + RASP ── threat ──> /blocked
  ├─ min-version check (GET /v1/app-config) ── unsupported ──> /update-required
  ├─ no deviceId ───────────────> /(auth)/welcome (feature 01)
  ├─ deviceId, key missing ─────> new-device flow
  └─ deviceId ok ───────────────> /(auth)/login
                                     ├─ ok ──> (tabs)/home or saved deep link
                                     ├─ 5 wrong PIN ──> /(auth)/locked
                                     └─ DEVICE_NOT_BOUND ──> /(auth)/device-revoked
In-session
  active ──5 min idle / background──> locked (overlay /(auth)/reauth) ──ok──> active
  any 401 TOKEN_EXPIRED ──refresh ok──> active │ refresh fail ──> loggedOut ──> login
```

### Session store (`stores/session.store.ts`, Zustand, NOT persisted)
`{ status: 'loggedOut'|'active'|'locked', accessToken?: string (memory), accessExpiresAt, lastInteractionAt, pendingDeepLink? }`. Refresh token is read from secure store only inside the refresh function.

### Background / kill
- `AppState` `inactive|background` → show privacy overlay (blur/solid view with logo) immediately so the app switcher snapshot hides balances (AUTH-4, TC-SEC-16). On iOS also `expo-screen-capture` `preventScreenCaptureAsync` on sensitive screens.
- Return within 5 min → overlay removed. After 5 min → `locked`.
- Kill → access token lost (memory). Next launch always goes through device-signed login, which issues a new token pair. The stored refresh token is used only for silent refresh during a live session; on logout or a new login the server revokes the old token family.

## 4. UI

### 4.1 Login — `/(auth)/login` (Design Screen 06)
- Greeting "Welcome back, {firstName}" (first name cached on the device; if missing, `GET /v1/auth/login/hint?deviceId=` → `{ firstName }`; no balance shown).
- Biometric button with platform label (DI-34: not "Face ID" on Android), "Use PIN instead" ghost button.
- PIN pad (shared component from 03), "Forgot PIN?" → reset flow = OTP + selfie (same as new-device, keeps device).
- Design text "Apex Mobile Banking Protected" kept as subtitle; brand name from config (DI-27).

### 4.2 Re-auth overlay — `/(auth)/reauth` (modal, `presentation: "fullScreenModal"`)
- "Session locked" + biometric/PIN; "Log out" secondary. Underlying screens stay mounted but hidden.

### 4.3 Locked — `/(auth)/locked`
- Lucide `lock`, "Too many wrong PINs", "Try again in 29:41", "Forgot PIN?" and "Contact support". Countdown from `Retry-After`.

### 4.4 New-device notice — `/(auth)/new-device-notice`
- Info card (cyan icon) with cooling-off limit and end time "until 20 Nov, 10:20 AM".

### 4.5 Device revoked — `/(auth)/device-revoked`
- "This phone is no longer registered for your account. If this wasn't you, call {helpline}."

### 4.6 Update required — `/update-required`

### 4.7 Blocked — `/blocked` (DI-08)
- Lucide `shield-alert`, "This device isn't safe for banking", reason in plain words (rooted, debugger, unofficial app, emulator), "How to fix" list, support link. No "continue anyway".

### 4.8 OTP challenge sheet — `components/otp-challenge-sheet.tsx`
- Native bottom sheet (`@expo/ui` BottomSheet), title "Confirm it's you", "Code sent to +92 300 ••• 4567", 6-digit input (from feature 01), timer, resend. Reason line from challenge (`action`: "Transfer of Rs 75,000.00 to Usman K.").

### 4.9 Settings → Security — `/settings/security` (parts of Screen 42, DI-21)
- Rows: Biometric login (Switch: on → `POST /v1/devices/{deviceId}/biometric-key`, off → `DELETE /v1/devices/{deviceId}/biometric-key`), Change PIN (`PUT /v1/auth/pin`), Log out of all devices (`POST /v1/auth/logout-all`), Current device (model, "Registered 19 Nov 2026" from `GET /v1/devices/current`) read-only.
- Removed for Phase 1: language toggle (Q5 open), "Secure KeyStore Binding iPhone 16 Pro Enclave ACTIVE" marketing text.
- "Security alerts — always on" row with lock icon (NOT-3), not toggleable.

**Screenshot policy (AUTH-8):** `useScreenSecure()` hook enabled on: OTP screens, PIN screens, card screens, transaction detail with full account number, receipts before share. Android `FLAG_SECURE`, iOS screen-capture prevention + blank snapshot.

## 5. API integration

```json
// POST /v1/auth/login/challenge   X-Device-Id
{ "deviceId": "0193f…" }
// 200
{ "nonce": "c2VydmVyLW5vbmNl…", "expiresIn": 60 }

// POST /v1/auth/login   X-Device-Id, X-Device-Signature (over nonce), X-Timestamp, X-Nonce
{ "deviceId": "0193f…", "method": "pin", "pin": "482915", "nonce": "c2Vy…",
  "signature": "MEUCIQ…", "integrityToken": "eyJ…", "appVersion": "1.0.0" }
// method "biometric": signature made with biometric-login-key, no pin
// 200
{ "accessToken": "…", "refreshToken": "rt_…", "tokenType": "Bearer", "expiresIn": 600,
  "session": { "idleTimeoutSeconds": 300, "coolingOffUntil": null }, "minAppVersion": "1.0.0" }

// POST /v1/auth/token/refresh
{ "refreshToken": "…" }  // 200 new pair

// POST /v1/auth/logout       // 204, current device
// POST /v1/auth/logout-all   // 204, every device

// GET /v1/app-config (no auth; called at cold start)
{ "minAppVersion": "1.0.0", "latestAppVersion": "1.0.3", "storeUrl": { "ios": "…", "android": "…" },
  "features": { "raast": true, "ibft": true, "bills": true, "newBeneficiaries": true, "newDeviceLogin": true },
  "helpline": "+92 21 111 000 000", "brandName": "Apex" }

// PUT /v1/auth/pin   (change PIN; access JWT + device signature)
{ "currentPin": "482915", "newPin": "730164" }   // 204; may return 428 CHALLENGE_REQUIRED

// POST /v1/challenges/{id}/otp
{ "code": "123456" }  // 200 { "challengeId": "…", "status": "approved" }
```

### Error → UI
| Code | UI |
|---|---|
| 401 `INVALID_CREDENTIALS` (`meta.attemptsRemaining`) | "Wrong PIN. {n} tries left." |
| 429 `AUTH_LOCKED` + `Retry-After` | Locked screen |
| 403 `ACCOUNT_BLOCKED` | Blocked info |
| 403 `DEVICE_NOT_BOUND` | Device revoked screen |
| 403 `DEVICE_COMPROMISED` | `/blocked` |
| 401 `INVALID_SIGNATURE` | Treat as key loss → new-device flow |
| 401 `TOKEN_EXPIRED` | Silent refresh |
| 401 `TOKEN_REUSED` | Wipe, login with message |
| 401 `SESSION_IDLE` | Re-auth overlay |
| 422 `FACE_MISMATCH` (device change) | "We couldn't match your selfie" + retry / support |
| 428 `CHALLENGE_REQUIRED` | OTP sheet |
| 422 `OTP_INVALID` / `OTP_EXPIRED` | Inline in sheet |
| 426 `APP_UPDATE_REQUIRED` | Update required |

### HTTP client (`lib/api/client.ts`, `interceptors.ts`)
- Adds `Authorization`, `X-Device-Id`, `X-Request-Id`, `X-App-Version`; for routes flagged `signed` (money-moving/security) also signature headers.
- Refresh single-flight with a shared promise; concurrent 401s wait for it.
- On logout: `queryClient.clear()`, cancel in-flight queries, wipe secure-store tokens.
- TLS pinning via `react-native-ssl-public-key-pinning` with primary + backup SPKI hashes (AUTH-7), initialised before the first request.

## 6. Code structure

```
src/apps/mobile/src/
  app/(auth)/login.tsx  reauth.tsx  locked.tsx  new-device-notice.tsx  device-revoked.tsx
  app/blocked.tsx  app/update-required.tsx
  app/settings/security.tsx  app/settings/change-pin.tsx
  features/auth/
    api/mutations.ts      # useLoginChallenge, useLogin, useLogout, useLogoutAll, useChangePin, useVerifyChallengeOtp, useDeviceChange (start → verify-otp → selfie → complete), useAppConfig
    components/pin-pad.tsx  pin-dots.tsx  otp-challenge-sheet.tsx  privacy-overlay.tsx
    hooks/use-biometric-login.ts  use-inactivity-timer.ts  use-screen-secure.ts  use-step-up.ts
    schemas.ts
  lib/api/client.ts  interceptors.ts  signing.ts  errors.ts (problem+json → AppError)
  lib/security/pinning.ts  rasp.ts  device-keys.ts  secure-storage.ts
  stores/session.store.ts
```

```ts
// use-step-up.ts — wraps any mutation that may return 428
export function useStepUp<TVars>(mutate: (v: TVars, h?: { challengeId?: string }) => Promise<unknown>) {
  // on 428: open OtpChallengeSheet(challengeId) → on approved: mutate(vars, { challengeId }) with SAME idempotency key
}
```

## 7. Edge cases
- Clock skew > 60 s breaks signature window → client uses server time offset from `Date` header.
- Two tabs of requests hit 401 simultaneously → single refresh.
- Refresh succeeds but the app was killed before saving the new refresh token → next refresh uses old token → server treats as reuse → re-login (acceptable, secure).
- Deep link while logged out (`app://transfer?…`) → saved as `pendingDeepLink`, opened only after login and never auto-confirms (TC-SEC-15).
- Accessibility: re-auth must not trap VoiceOver focus behind overlay.
- Low memory kill during biometric prompt → login screen again.

## 8. Acceptance checklist
- [ ] PIN login gives tokens (TC-AUTH-01); 5 wrong → 30-min lock (TC-AUTH-02)
- [ ] Biometric login (TC-AUTH-04); biometric change forces PIN (TC-AUTH-05)
- [ ] Silent refresh on expiry (TC-AUTH-06); reuse → logout (TC-AUTH-07)
- [ ] 5-min idle → re-auth; app switcher blurred (TC-AUTH-08, TC-SEC-16)
- [ ] New device: OTP + selfie + cooling-off notice (TC-AUTH-09)
- [ ] Log out everywhere (TC-AUTH-10)
- [ ] Pinning blocks proxy (TC-SEC-05); rooted blocked (TC-SEC-06); Frida detected (TC-SEC-07)
- [ ] No tokens/PIN in plain storage (TC-SEC-08)
- [ ] Deep link needs login (TC-SEC-15)
- [ ] Screenshots blocked on OTP/PIN/card screens (AUTH-8, TC-CRD-06)

## 9. Open questions
- Should the 5-min idle start on background immediately for all screens (stricter) or only sensitive ones?
- "Forgot PIN" flow: is selfie re-check mandatory (proposal: yes, same as new device)?
