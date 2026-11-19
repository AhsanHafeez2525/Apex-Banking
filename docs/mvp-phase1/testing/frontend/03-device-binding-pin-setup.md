# Frontend test plan — 03 Device binding, PIN creation, biometric enrolment

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [ONB-7](../../../requirements.md#11-onboarding--kyc), [AUTH-1, AUTH-2, AUTH-6](../../../requirements.md#12-authentication--security) |
| Feature spec | [../../frontend/03-device-binding-pin-setup.md](../../frontend/03-device-binding-pin-setup.md) |
| Master test plan | [../../../testing.md §5.2](../../../testing.md#52-authentication--session) (TC-AUTH-03, TC-AUTH-04, TC-AUTH-05, TC-SEC-06, TC-SEC-08) |
| Design issues covered | [DI-07, DI-08, DI-34](../../design-issues.md) |

In scope: hardware key generation, `POST /v1/devices`, integrity token, create PIN + confirm PIN (separate screens, DI-07), weak-PIN rules, biometric opt-in screen (DI-08), device-compromised block screen.

Code under test:
- `src/apps/mobile/src/app/(auth)/bind-device.tsx`, `(auth)/set-pin.tsx`, `(auth)/confirm-pin.tsx`, `(auth)/biometric-setup.tsx`, `(auth)/device-blocked.tsx`
- `src/apps/mobile/src/lib/security/device-keys.ts`, `biometrics.ts`, `rasp.ts`, `secure-storage.ts`
- `src/apps/mobile/src/features/auth/components/PinPad.tsx`, `schemas.ts` (`pinSchema`)

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | `pinSchema` (sequential, repeated, length), signature header builder (`method+path+bodyHash+timestamp+nonce`), secure-storage wrapper only uses SecureStore |
| Component | RNTL; native modules mocked (`react-native-biometrics`, `expo-local-authentication`, freeRASP) | Screens and error mapping |
| E2E | Maestro `tests/e2e/device-binding.yaml`; real devices for Secure Enclave/StrongBox | Key creation, biometric prompt |
| Security e2e | Rooted Android / jailbroken iPhone / emulator | Block screen |
| Accessibility | VoiceOver/TalkBack | PIN pad keys labelled, digits announced as "dot" not the value |

## 3. Test data and mocks

| Mock | Response |
|---|---|
| `generateKeyPair()` | `{ publicKey: "MFkw…" }`; failure variant (no hardware keystore) |
| `getIntegrityToken()` | valid / throws |
| `POST /v1/devices` | `201 { deviceId }` · `403 DEVICE_COMPROMISED` · `409 DEVICE_ALREADY_BOUND` · `401 TOKEN_EXPIRED` |
| `POST /v1/auth/pin` | `204` · `400 VALIDATION_FAILED` (`WEAK_PIN`) · `401 INVALID_SIGNATURE` |
| Biometrics | available Face ID / fingerprint / none; user cancel; lockout |
| PINs | valid `482915`; weak `123456`, `111111`, `654321`, `121212` |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-PIN-01 | Order of steps | KYC approved | Continue from account-ready | Device bind runs before PIN set (architecture §5.2) | C | P0 | — |
| TC-FE-PIN-02 | Key pair created in hardware | Real device | Bind | Key in Secure Enclave/StrongBox; only public key sent | E | P0 | ONB-7 |
| TC-FE-PIN-03 | Device bind request body | MSW | Bind | Body has `publicKey, platform, model, integrityToken`; no private key, no IMEI | C | P0 | — |
| TC-FE-PIN-04 | deviceId stored securely | Bind OK | Inspect storage | `deviceId` in SecureStore/Keychain, not AsyncStorage/MMKV | E | P0 | TC-SEC-08 |
| TC-FE-PIN-05 | Compromised device | MSW 403 `DEVICE_COMPROMISED` | Bind | Block screen with explanation; no way forward; support link | C | P0 | TC-SEC-06 |
| TC-FE-PIN-06 | RASP detects root locally | freeRASP root callback | Launch | Block screen before any API call | C/E | P0 | TC-SEC-06 |
| TC-FE-PIN-07 | No hardware keystore | generateKeyPair throws | Bind | Clear error; cannot continue on unsupported device | C | P1 | — |
| TC-FE-PIN-08 | Weak PIN rejected locally | — | Enter `123456`, `111111`, `654321` | Inline "Avoid simple sequences" ; no request | U/C | P0 | TC-AUTH-03 |
| TC-FE-PIN-09 | PIN length | — | Enter 5 digits | Continue disabled until 6 | C | P0 | — |
| TC-FE-PIN-10 | Separate confirm screen | Valid PIN | Enter PIN | Navigates to confirm screen (DI-07) | C | P0 | — |
| TC-FE-PIN-11 | Confirm mismatch | — | Confirm with different PIN | "PINs don't match", back to create | C | P0 | — |
| TC-FE-PIN-12 | Server weak PIN | MSW 400 VALIDATION_FAILED (WEAK_PIN) | Confirm | Error mapped to same message as local rule | C | P1 | TC-AUTH-03 |
| TC-FE-PIN-13 | PIN request signed | MSW | Confirm | Headers `X-Device-Id`, `X-Device-Signature`, `X-Timestamp`, `X-Nonce` present | C | P0 | TC-SEC-03 |
| TC-FE-PIN-14 | PIN never stored | After set | Inspect storage, logs, Redux/Zustand devtools | PIN not persisted anywhere; memory cleared on unmount | E | P0 | TC-SEC-08 |
| TC-FE-PIN-15 | PIN pad masking | — | Type digits | Dots shown; screen reader says "digit entered", not the value | A11y | P0 | — |
| TC-FE-PIN-16 | PIN pad no scramble required | — | Render | Fixed layout; keys ≥ 44 pt | A11y | P1 | — |
| TC-FE-PIN-17 | Biometric opt-in screen | Face ID available | After PIN | Opt-in screen with "Enable Face ID" / "Not now" (DI-08) | C | P0 | AUTH-2 |
| TC-FE-PIN-18 | Platform-neutral label | Android fingerprint | Render | "Use fingerprint" (not "Face ID") (DI-34) | C | P1 | — |
| TC-FE-PIN-19 | Biometric key enrolment | Accept | Enable | Biometric-gated key created; success toast; skip leaves PIN only | E | P0 | TC-AUTH-04 |
| TC-FE-PIN-20 | Biometric cancel | User cancels | Enable | Stays on screen, can choose "Not now" | C | P1 | — |
| TC-FE-PIN-21 | No biometrics on device | none | After PIN | Opt-in skipped; goes to home | C | P1 | — |
| TC-FE-PIN-22 | Signature fails | MSW 401 INVALID_SIGNATURE | Confirm | "Something went wrong, re-secure this phone" → rebind | C | P1 | — |
| TC-FE-PIN-23 | Screenshot blocked | PIN screens | Screenshot | Blocked | E | P0 | AUTH-8 |
| TC-FE-PIN-24 | App killed between bind and PIN | Bound, no PIN | Relaunch | Resumes at set-PIN | E | P1 | — |
| TC-FE-PIN-25 | Offline on confirm | Network off | Confirm | Retry prompt; PIN not stored | C | P1 | — |
| TC-FE-PIN-26 | Dynamic type | 200% | PIN screens | Pad remains usable | A11y | P1 | — |
| TC-FE-PIN-27 | Full flow | Mock backend | Maestro bind → PIN → confirm → biometric → home | Passes iOS & Android | E | P0 | TC-ONB-12 |

## 5. Example tests

```ts
// src/apps/mobile/src/features/auth/schemas.test.ts
import { pinSchema } from './schemas';
test.each(['123456', '111111', '654321', '121212', '000000'])('rejects weak PIN %s', (pin) => {
  expect(pinSchema.safeParse(pin).success).toBe(false);
});
test('accepts a non-trivial PIN', () => expect(pinSchema.safeParse('482915').success).toBe(true));
```

```yaml
# tests/e2e/device-binding.yaml
appId: pk.example.bank
---
- runFlow: onboarding-kyc.yaml
- tapOn: "Secure this phone"
- assertVisible: "Create your 6-digit PIN"
- inputText: "482915"
- assertVisible: "Confirm your PIN"
- inputText: "482915"
- assertVisible: { text: "Enable .*", regex: true }
- tapOn: "Not now"
- assertVisible: "Available balance"
```

## 6. Exit criteria

- All P0 pass; root/jailbreak blocking verified on physical devices.
- Coverage ≥ 70% `src/features/auth` (binding/PIN) and ≥ 90% `src/lib/security`.
- Storage inspection (TC-SEC-08) clean.
