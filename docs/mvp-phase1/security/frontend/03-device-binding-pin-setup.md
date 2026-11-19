# Frontend Security — 03 Device Binding + PIN Setup + Biometric Enrolment

**Requirements:** ONB-7, AUTH-1, AUTH-2, AUTH-6 · **Screens:** PIN create / confirm (split from 05 per DI-07), biometric opt-in (DI-08)
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/03-device-binding-pin-setup.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Generate a hardware-backed key pair, register the public key with an integrity token (`POST /v1/devices`), set a 6-digit PIN (`POST /v1/auth/pin`), optionally enrol biometrics bound to a key. |
| Data handled | Device private key (non-exportable, Secure Enclave / StrongBox), public key, `deviceId`, integrity token (Play Integrity / App Attest), PIN (in memory only), biometric-bound key. |
| Trust boundary | This is the root of trust for every later login and money movement. A weakness here breaks all features. |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Spoofing | Key extraction | Private key exported from a rooted device | Attacker signs logins from another device | Low | Non-exportable key in Secure Enclave / StrongBox (fallback TEE); RASP blocks rooted devices | T4 |
| 2 | Spoofing | Software key on emulator | Emulator generates keys in software | Bound "device" is a bot | Medium | Server verifies Play Integrity `MEETS_DEVICE_INTEGRITY` / App Attest; key attestation chain sent on Android | T4, T6 |
| 3 | Tampering | Integrity token replay | Capture a valid token from a real device and reuse | Bypass attestation | Low | Token bound to a server nonce; single use | T8 |
| 4 | Info disclosure | PIN captured | Keylogger / accessibility service / screen recording on PIN pad | PIN stolen | Medium | Custom PIN pad (no system keyboard), `FLAG_SECURE`, accessibility-service detection, PIN never stored or logged | T3 |
| 5 | Info disclosure | PIN stored locally | Dev caches PIN for "convenience" | Offline PIN theft | Medium | Rule: PIN only in memory for the request; sent over pinned TLS; hashed server-side | — |
| 6 | Spoofing | Biometric bypass | Frida hooks `LocalAuthentication` to return true | Login without user presence | Medium | Biometric must unlock a key (`setUserAuthenticationRequired(true)`, iOS `.biometryCurrentSet` access control); a yes/no prompt alone is never trusted | T4 |
| 7 | Spoofing | New fingerprint enrolled by attacker | Attacker adds own finger to an unlocked phone | Biometric login by attacker | Low | `setInvalidatedByBiometricEnrollment(true)` / `.biometryCurrentSet` → key invalidated → PIN required → re-enrol | T4 |
| 8 | Tampering | Weak PIN | `123456`, `111111`, DOB | Easy guessing | High | Client blocklist + server validation (AUTH-1) | — |
| 9 | Repudiation | Binding without user knowledge | Silent rebinding on reinstall | Unnoticed device change | Low | Server sends a mandatory security alert on every binding (NOT-3) | T1 |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | `deviceId` in `expo-secure-store` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`, not synced to iCloud). Private keys only in Keychain/Keystore, never exported. PIN never stored anywhere. Do not store "biometric enabled" as the only gate — the key's existence is the gate. |
| CRYPTO | ECDSA P-256 keys via `react-native-biometrics` / `react-native-keychain` (Secure Enclave on iOS, StrongBox → TEE on Android). Android: request key attestation and send the chain. Two keys: a **device key** (no biometric, used with PIN path) and a **biometric key** (`setUserAuthenticationRequired(true)`, `setInvalidatedByBiometricEnrollment(true)`; iOS `kSecAccessControlBiometryCurrentSet`). No custom crypto. |
| AUTH | `POST /v1/auth/pin` sends onboarding token + device signature. PIN entered twice; zod checks 6 digits, not sequential, not repeated, not DOB-derived (if DOB known). |
| NETWORK | Pinned TLS. Signature headers (`X-Device-Signature`, `X-Timestamp`, `X-Nonce`) built in one place (`lib/security/device-keys.ts`). |
| PLATFORM | `FLAG_SECURE` on PIN screens. PIN pad: own component, `importantForAutofill="no"`, no system keyboard, no clipboard paste. Haptic feedback, no echo of digits (dots only). |
| CODE | Signing helper is the only module touching keys. Unit tests for canonical string (method + path + body hash + timestamp + nonce). |
| RESILIENCE | RASP checks before key generation; integrity token requested with a server nonce. If StrongBox/Secure Enclave unavailable, server policy decides (TEE allowed; software keys blocked). |
| PRIVACY | Biometric opt-in screen explains that biometric data never leaves the phone. Device model sent for the devices list only. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-PIN-01 | Key non-exportable | objection `android keystore list` / `ios keychain dump` on test device | Private key attributes show non-exportable / Secure Enclave; no raw key material | P0 | TC-SEC-08 |
| TC-SEC-FE-PIN-02 | Biometric callback hook | Frida script forces `authenticate` success without a key operation | Login fails: no valid signature produced | P0 | TC-SEC-07 |
| TC-SEC-FE-PIN-03 | Enrolment change | Add a new fingerprint / Face ID appearance | Biometric key invalidated; PIN required; re-enrol prompt | P0 | TC-AUTH-05 |
| TC-SEC-FE-PIN-04 | Weak PINs | Enter `123456`, `654321`, `111111`, `121212` | Rejected inline; server also returns `VALIDATION_FAILED` if hooked past the client | P0 | TC-AUTH-03 |
| TC-SEC-FE-PIN-05 | PIN in storage / memory | After setup, scan files and `memory search "<pin>"` with objection | PIN not found | P0 | TC-SEC-08 |
| TC-SEC-FE-PIN-06 | PIN in logs | grep logcat / Sentry | Not found | P0 | TC-SEC-09 |
| TC-SEC-FE-PIN-07 | Screenshot on PIN pad | Screenshot / record | Blocked | P0 | — |
| TC-SEC-FE-PIN-08 | Accessibility keylogger | Install test accessibility service and type PIN | RASP warns/blocks; custom pad exposes no digit values to accessibility events beyond "digit entered" | P1 | — |
| TC-SEC-FE-PIN-09 | Emulator binding | Run on emulator | Integrity verdict fails; binding refused; blocked screen | P0 | TC-SEC-06 |
| TC-SEC-FE-PIN-10 | Integrity token replay | Capture token, replay with new key | Server rejects (nonce mismatch) | P0 | TC-SEC-04 |
| TC-SEC-FE-PIN-11 | Missing signature | Hook to drop `X-Device-Signature` on `/auth/pin` | 401 `INVALID_SIGNATURE` | P0 | TC-SEC-03 |
| TC-SEC-FE-PIN-12 | iCloud keychain sync | Check secure-store items' accessibility attribute | `ThisDeviceOnly`; not synced | P0 | TC-SEC-08 |
| TC-SEC-FE-PIN-13 | Reinstall | Delete and reinstall the app | Old keys unusable; user must go through new-device flow | P0 | TC-AUTH-09 |
| TC-SEC-FE-PIN-14 | Paste into PIN | Try paste / autofill | Not possible | P2 | — |
| TC-SEC-FE-PIN-15 | Security alert | Complete binding | Mandatory security notification received | P1 | TC-NOT-03 |

## 5. Design-related security notes

- **DI-07** — Liveness and PIN creation share one screen and there is no PIN confirm step or weak-PIN error. Split into PIN create → PIN confirm, with the weak-PIN error state.
- **DI-08** — No biometric enrolment opt-in, no device-integrity blocked screen. Both are required screens.
- The design calls it "Transaction PIN" on one screen and "App PIN" on another (screen 42). Phase 1 has **one** 6-digit PIN; use one name to avoid users creating two mental PINs.
- **DI-34** — Use platform-neutral biometric labels (Face ID / Touch ID / Fingerprint) based on available hardware.
- **DI-05** — Wording "SIM binding" must become "device binding".

## 6. Release checklist (this feature)

- [ ] Keys hardware-backed, non-exportable, `ThisDeviceOnly`
- [ ] Biometric key invalidated on enrolment change
- [ ] Weak PIN blocklist in client and server
- [ ] `FLAG_SECURE` + custom PIN pad without autofill/paste
- [ ] Integrity token with server nonce; emulator blocked
- [ ] No PIN in memory after submit (cleared from state)
