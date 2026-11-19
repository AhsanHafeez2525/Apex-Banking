# Frontend: 03 Device Binding, PIN Setup & Biometric Enrolment

**App:** `src/apps/mobile` · **Feature folders:** `src/features/devices/`, `src/features/auth/` · **Requirements:** [ONB-7, AUTH-1, AUTH-2, AUTH-6](../../requirements.md) · **API:** `POST /v1/devices`, `POST /v1/auth/pin` ([api.md](../../api.md)) · **Design:** Screens 05 (PIN part), 06 · **Backend:** [../backend/03-device-binding-pin-setup.md](../backend/03-device-binding-pin-setup.md)

---

## 1. What

After KYC approval the phone becomes the customer's **bound device**: the app generates a hardware-backed key pair (Secure Enclave / Android Keystore, StrongBox when available), sends the public key with an integrity attestation to the server, then lets the user create a 6-digit PIN (sent once over TLS, hashed with argon2id on the server) and optionally enrol biometrics. From then on every login and every money-moving request is signed with the device key ([api.md §2](../../api.md)).

The order follows architecture §5.2: **device bound → PIN set → biometric opt-in → home** (DI-07). The design puts PIN creation on the liveness screen with "Activate account"; this spec splits it into its own screens.

| In scope | Out of scope |
|---|---|
| Key generation, public key registration, Play Integrity / App Attest token | Trusted devices list (Phase 2, AUTH-10) |
| PIN create + confirm, weak-PIN rules | In-app push approvals (Phase 2) |
| Biometric opt-in and biometric-gated signing key | Changing PIN from settings (covered in [04](04-login-session.md) §4.9) |
| Device-integrity blocked screen (shared with 04) | |

## 2. Use cases

### UC-03.1 Bind device (primary)
1. KYC status `approved` → user taps **Continue** → `/(onboarding)/device-setup`.
2. Screen explains: "We're registering this phone as your secure device."
3. App runs RASP checks (freeRASP) → requests attestation (`Play Integrity` token with server nonce / `App Attest` assertion).
4. App generates key pair `device-signing-key` (ECDSA P-256, non-exportable, `requireUserAuthentication=false` for this key; see biometric key below).
5. `POST /v1/devices { publicKey, platform, model, osVersion, integrityToken, keyAttestation }` with onboarding token.
6. Response `deviceId` → stored in secure store. Progress "Step 5 of 5 · Security".

### UC-03.2 Create PIN (primary)
1. `/(onboarding)/create-pin`: custom PIN pad, 6 dots.
2. Client rejects weak PINs immediately (sequences, repeats, DOB from KYC, last 6 of phone).
3. `/(onboarding)/confirm-pin`: re-enter; mismatch → "PINs don't match" and back to create.
4. `POST /v1/auth/pin { pin }` signed with device key, onboarding token. Server also rejects weak PINs (single source of truth).
5. Response returns first token pair (`accessToken`, `refreshToken`) → logged in.

### UC-03.3 Enable biometrics (optional)
1. `/(onboarding)/biometric-setup` (new screen, DI-08), shown only if `LocalAuthentication.hasHardwareAsync()` and enrolled.
2. Label adapts: "Face ID" / "Touch ID" / "Fingerprint" / "Face unlock" (DI-34).
3. **Turn on** → creates second key `biometric-login-key` with `setUserAuthenticationRequired(true)` + `setInvalidatedByBiometricEnrollment(true)` (Android) / `.biometryCurrentSet` access control (iOS). Public key sent `POST /v1/devices/{id}/biometric-key`.
4. **Not now** → PIN-only; can enable later in settings.
5. → `/(tabs)/home`.

### Alternate flows
| # | Trigger | Behaviour |
|---|---|---|
| A1 | Rooted / jailbroken / emulator / hooked | `/blocked` screen (no retry); server would also reject `DEVICE_COMPROMISED` (AUTH-6). |
| A2 | Attestation unavailable (old Google Play services) | Send `integrityToken: null` with `reason`; server policy decides (may allow with reduced limits). |
| A3 | Key generation fails (Keystore error) | Retry once; then "This phone can't create a secure key" + support link. |
| A4 | Weak PIN | Inline "Choose a PIN that's harder to guess" + rule hint; pad clears. |
| A5 | Network drop after `POST /devices` succeeded | Retry with same `Idempotency-Key`; server returns same `deviceId`. |
| A6 | App killed after binding, before PIN | Relaunch: secure store has `deviceId` but no tokens → resume at create-pin. |
| A7 | Biometrics changed later | Key invalidated → login falls back to PIN, then offers re-enrol (TC-AUTH-05). |

## 3. Life cycle

```
kyc-status (approved)
   ▼
/(onboarding)/device-setup ── RASP fail ──> /blocked
   │  attestation + keygen + POST /devices
   ▼
/(onboarding)/create-pin ──> /(onboarding)/confirm-pin ── POST /auth/pin ──┐
   ▲            mismatch / weak ◄──────────┘                              │ 201 tokens
   ▼                                                                       ▼
/(onboarding)/biometric-setup (if hardware) ──────────────> /(tabs)/home
```

**Client state (`onboarding.store`):** `binding → bound → pinCreating → pinConfirming → pinSet → biometricOffered → done`. Persisted progress markers only (`deviceId`, `pinSet: boolean`) in secure store; never the PIN.

**Background/kill:** the PIN never leaves memory; it is held in a `useRef` and zeroed (`''`) after the request or on `AppState` change to background. If the app goes to background on create/confirm PIN, the entered digits are cleared.

## 4. UI

Tokens as design system; PIN dots use `text-primary` filled / `border-glass` empty; error coral with icon + text.

### 4.1 Device setup — `/(onboarding)/device-setup`
- Progress "Step 5 of 5 · Security".
- Icon Lucide `smartphone` + `shield`, title "Securing this phone", body "We create a security key that never leaves this device. If you get a new phone, you'll verify again with SMS code and selfie." (DI-05 wording; no "SIM binding").
- Auto-starts; shows three checklist rows with progress: "Checking device safety", "Creating security key", "Registering device".
- Error state: message + "Try again".

### 4.2 Create PIN — `/(onboarding)/create-pin` (from Design Screen 05 lower half)
- Title "Create your 6-digit PIN", sub "You'll use it to log in and approve payments."
- Rules hint (always visible): "Avoid 123456, 111111 or your birth date."
- 6 dots + custom PIN pad (3×4: 1–9, empty, 0, backspace). Keys ≥ 64 dp, haptic on press, `accessibilityLabel="digit 5"`. Pad layout is fixed (not shuffled) for accessibility; screenshot blocked (AUTH-8 style).
- Design "Transaction PIN" naming changed to just "PIN": Phase 1 has one PIN for login and approvals (AUTH-1).
- No IBAN / Raast ID on this screen (moved to KYC approved state).

### 4.3 Confirm PIN — `/(onboarding)/confirm-pin`
- "Enter your PIN again". Mismatch → shake animation (respects reduce-motion) + "PINs don't match. Start again."

### 4.4 Biometric setup — `/(onboarding)/biometric-setup` (new, DI-08)
- Platform icon (Lucide `scan-face` or `fingerprint`), title "Log in with {biometricLabel}?", body "Faster log in. You can still use your PIN any time."
- Buttons "Turn on {biometricLabel}" (primary), "Not now" (ghost).

### 4.5 Blocked — `/blocked` (shared, defined in [04 §4.7](04-login-session.md))

**Accessibility:** PIN dots announce "3 of 6 digits entered" (never the digits); errors announced via live region; supports switch control (pad keys are buttons).

## 5. API integration

```json
// POST /v1/devices    Authorization: Bearer <onboardingToken>, Idempotency-Key
{ "publicKey": "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE…", "keyAlgorithm": "ES256",
  "platform": "android", "model": "SM-A245F", "osVersion": "14", "appVersion": "1.0.0",
  "integrityToken": "eyJ…", "attestationNonce": "n-0193…" }
// 201
{ "deviceId": "0193f…", "status": "active", "boundAt": "2026-11-19T10:20:00Z" }
```
The nonce comes from `POST /v1/devices/integrity-nonce` (prevents replayed attestations).

```json
// POST /v1/auth/pin   Authorization: Bearer <onboardingToken>
// X-Device-Id, X-Device-Signature, X-Timestamp, X-Nonce, Idempotency-Key
{ "pin": "482915" }
// 201
{ "accessToken": "…", "accessTokenExpiresAt": "…", "refreshToken": "…", "customer": { "id": "…", "firstName": "Hamza" } }
```

```json
// POST /v1/devices/{deviceId}/biometric-key   (access token + device signature)
{ "publicKey": "…", "keyAlgorithm": "ES256" }   // 204
```

### Signing (`lib/security/device-keys.ts`)
`signature = ECDSA_P256_SHA256(privateKey, method + "\n" + path + "\n" + sha256(body) + "\n" + timestamp + "\n" + nonce)`; base64url in `X-Device-Signature`. Nonce = UUIDv4 per request.

### Error mapping
| Code | UI |
|---|---|
| 403 `DEVICE_COMPROMISED` | `/blocked` |
| 409 `DEVICE_ALREADY_BOUND` | "This account is active on another phone" → new-device flow ([04](04-login-session.md)) |
| 400 `VALIDATION_FAILED` (field reason `WEAK_PIN`) | Weak PIN message |
| 401 `INVALID_SIGNATURE` | Regenerate key and re-bind (rare) |
| 401 `TOKEN_EXPIRED` (onboarding) | Re-OTP, resume |

TanStack: mutations only (`useBindDevice`, `useSetPin`, `useRegisterBiometricKey`); on `useSetPin` success write tokens to secure store and `queryClient.clear()`.

## 6. Code structure

```
src/apps/mobile/src/
  app/(onboarding)/device-setup.tsx
  app/(onboarding)/create-pin.tsx
  app/(onboarding)/confirm-pin.tsx
  app/(onboarding)/biometric-setup.tsx
  app/blocked.tsx
  features/devices/
    api/mutations.ts           # useAttestationNonce, useBindDevice, useRegisterBiometricKey
    hooks/use-device-setup.ts  # orchestrates RASP → attest → keygen → bind
  features/auth/
    components/pin-pad.tsx
    components/pin-dots.tsx
    hooks/use-pin-entry.ts     # ref-held digits, auto-clear on background
    pin-rules.ts               # isWeakPin(pin, { dob, phone })
    schemas.ts                 # pinSchema
  lib/security/
    device-keys.ts             # generate, sign, delete (react-native-biometrics / keychain)
    attestation.ts             # Play Integrity / App Attest wrappers
    rasp.ts                    # freeRASP init + callbacks
    secure-storage.ts          # typed wrapper around expo-secure-store
```

```ts
// pin-rules.ts
export function isWeakPin(pin: string, ctx: { dob?: string; phone?: string }) {
  const seq = '0123456789', rev = '9876543210';
  return /^(\d)\1{5}$/.test(pin) || seq.includes(pin) || rev.includes(pin)
    || /^(\d\d)\1\1$/.test(pin) || (ctx.dob && dobVariants(ctx.dob).includes(pin))
    || (ctx.phone && ctx.phone.endsWith(pin));
}
```

Secure-store keys: `device.id`, `auth.refreshToken`, `auth.biometricEnabled`. Private keys live only in the Keystore/Keychain (never exported). Access token in memory only.

## 7. Edge cases
- Device without secure lock screen → biometric option hidden; PIN still works.
- Android StrongBox missing → fall back to TEE-backed key; record `keyStorage: "tee"` for risk.
- User restores the app from an iCloud/Google backup on a new phone → keys do not transfer (`THIS_DEVICE_ONLY`); app detects missing key → new-device flow.
- Two quick taps on "Continue" → mutation `isPending` disables the button.
- Accessibility services (TalkBack) active → allowed; RASP overlay detection only blocks untrusted overlays.

## 8. Acceptance checklist
- [ ] Key pair hardware-backed and non-exportable; public key registered (ONB-7)
- [ ] Weak PINs rejected client and server side (TC-AUTH-03)
- [ ] PIN never stored or logged on the device (TC-SEC-08)
- [ ] Biometric key invalidated when biometrics change (TC-AUTH-05)
- [ ] Rooted/jailbroken device blocked (TC-SEC-06)
- [ ] Onboarding ends on Home with valid tokens (TC-ONB-12)

## 9. Open questions
- Policy when Play Integrity is unavailable: block or allow with reduced limits?
- Should PIN be sent with an extra layer (e.g. encrypted to a server public key) in addition to TLS + pinning? Security team decision.
