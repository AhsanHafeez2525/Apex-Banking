# Frontend Security — 04 Login, Session, New-Device Login, Device Integrity

**Requirements:** AUTH-1 … AUTH-8 · **Screens:** 06 Biometric lock / PIN, session-timeout re-auth, new-device flow, lockout, integrity-blocked (DI-08)
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/04-login-session.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Login via signed server nonce + biometric key or PIN; access JWT (10 min) + rotating refresh token; silent refresh; 5-min inactivity re-auth; logout / logout everywhere; new-device login (OTP + selfie, old device revoked, 24 h reduced limits); RASP blocking; TLS pinning; screenshot blocking. |
| Data handled | Access token, refresh token, nonce, device signature, PIN (memory only), customer first name for greeting. |
| Endpoints | `/v1/auth/login/challenge`, `/v1/auth/login`, `/v1/auth/token/refresh`, `/v1/auth/logout`, new-device: `/v1/onboarding/otp*`, KYC selfie re-check, `/v1/devices` |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Spoofing | Token theft from storage | Malware / backup reads tokens | Session hijack | Medium | Refresh token in `expo-secure-store` `ThisDeviceOnly`; access token in memory only | T10 |
| 2 | Spoofing | Refresh token replay | Stolen old refresh token used | Long-lived hijack | Low | Rotation + reuse detection revokes family; client handles `401` by full re-login | T8 |
| 3 | Spoofing | SIM swap + new phone | Attacker gets OTP on new phone | ATO | Medium | New-device needs OTP **and** selfie re-check; old device revoked; 24 h cooling-off limit; security alert to old device | T1 |
| 4 | Tampering | PIN screen bypass by hooking | Frida skips the lock screen | Access to cached UI data | Medium | Lock screen is not a security boundary: data comes only after server-issued tokens; cache cleared on lock | T4 |
| 5 | Info disclosure | Shoulder surfing / app switcher | Balance visible in recent apps | Privacy leak | High | Privacy overlay on `AppState` change to `inactive`/`background` | — |
| 6 | Info disclosure | MITM | User CA / corporate proxy | Token theft | Low | Pinning with backup; no user CAs | T5 |
| 7 | Elevation | Session left open | Unattended unlocked phone | Misuse | Medium | 5-min inactivity timer + server idle timeout; re-auth on every money action | — |
| 8 | DoS | Lockout abuse | Attacker enters wrong PIN 5 times on a stolen phone | Victim locked 30 min | Low | Accepted; lockout message with recovery path; security alert | T6 |
| 9 | Spoofing | Phishing deep links | `app://login?token=…` | Session fixation | Low | No token-carrying deep links; deep links require login then confirmation | T2 |
| 10 | Tampering | Runtime hooking / repackaging | Modified app disables pinning | MITM | Medium | RASP (hook, repackaging, debugger) + server attestation on login | T4 |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | Refresh token → `expo-secure-store` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`). Access token → memory (Zustand non-persisted). On logout / lock / reuse-detected 401: wipe tokens, TanStack Query cache (`queryClient.clear()`), Zustand stores, image cache of sensitive views. Never AsyncStorage/MMKV for tokens or customer data. |
| CRYPTO | Login signature over the server nonce with the device key (PIN path) or biometric key (biometric path). Keys described in [03](03-device-binding-pin-setup.md). |
| AUTH | Biometric path must perform a **key operation** (sign) — never only `LocalAuthentication.authenticateAsync()` returning true. PIN is sent to the server and checked there. Single-flight refresh: one refresh at a time; queued requests wait; on refresh failure → logout. Re-auth before money actions (biometric or PIN). |
| NETWORK | Pinning (`react-native-ssl-public-key-pinning`) with primary + backup SPKI hashes; pin failure → hard error screen, never fallback to unpinned. `Authorization`, `X-Device-Id`, signature headers added only by the axios client. |
| PLATFORM | Privacy overlay in app switcher; `FLAG_SECURE` on PIN pad, OTP and selfie re-check. Deep links: allowlist of routes; any deep link while locked → login first, then show the target with explicit confirmation (TC-SEC-15). Inactivity timer pauses only for system dialogs (biometric prompt). |
| CODE | Error mapping uses stable `code` values; no raw server messages shown. No tokens in Sentry (scrub `Authorization`, `refreshToken`). |
| RESILIENCE | freeRASP callbacks: `privilegedAccess`, `debug`, `simulator`, `appIntegrity`, `hooks`, `unofficialStore`, `overlay`(Android). Policy: block on root/jailbreak/hook/tamper; warn on unofficial store. Integrity token sent at login for server verification. Minimum-version check → force update screen. |
| PRIVACY | Greeting shows first name only. No balance on the lock screen. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-AUTH-01 | Pinning | Burp/mitmproxy with user CA during login | Refused; no traffic decrypted | P0 | TC-SEC-05 |
| TC-SEC-FE-AUTH-02 | Pinning bypass via Frida | `objection android sslpinning disable` / iOS equivalent | RASP detects hooks and blocks; if bypassed, server attestation fails login | P0 | TC-SEC-07 |
| TC-SEC-FE-AUTH-03 | Token storage | Inspect secure-store attributes, files, MMKV, AsyncStorage, NSUserDefaults | Refresh token only in Keychain/Keystore `ThisDeviceOnly`; access token absent from disk | P0 | TC-SEC-08 |
| TC-SEC-FE-AUTH-04 | Biometric bypass | Frida forces biometric success | No signature → login fails | P0 | TC-SEC-07 |
| TC-SEC-FE-AUTH-05 | Lock screen bypass | Hook navigation to jump to Home while locked | Home shows no data (no tokens, cache cleared); redirected to lock | P0 | TC-SEC-07 |
| TC-SEC-FE-AUTH-06 | Inactivity | Idle 5 min on Home | Re-auth screen; data hidden | P0 | TC-AUTH-08 |
| TC-SEC-FE-AUTH-07 | App switcher | Background on Home, Cards, History | Overlay shown | P1 | TC-SEC-16 |
| TC-SEC-FE-AUTH-08 | Refresh reuse handling | Replay an old refresh token with a proxy on a test build | 401; app wipes session and shows login | P0 | TC-AUTH-07 |
| TC-SEC-FE-AUTH-09 | Concurrent refresh | Expire access token, fire 10 parallel requests | Exactly one refresh call; no family revocation | P0 | TC-AUTH-06 |
| TC-SEC-FE-AUTH-10 | Logout wipe | Logout; inspect Query cache persistence, secure-store, image cache | All customer data removed | P0 | TC-SEC-08 |
| TC-SEC-FE-AUTH-11 | Rooted / jailbroken | Launch on Magisk (with Zygisk hide) and jailbroken iPhone | Blocked screen; server rejects integrity token | P0 | TC-SEC-06 |
| TC-SEC-FE-AUTH-12 | Debugger attach | Attach debugger / run debuggable build signature | Blocked in release | P0 | TC-SEC-07 |
| TC-SEC-FE-AUTH-13 | Repackaging | Resign APK, install | Blocked | P0 | TC-SEC-06 |
| TC-SEC-FE-AUTH-14 | Deep link while logged out | `adb shell am start -d "app://transfer?amount=50000"` | Login required; no prefilled send without confirmation | P0 | TC-SEC-15 |
| TC-SEC-FE-AUTH-15 | New device flow | Login on second phone | OTP + selfie required; cooling-off banner; old device gets security alert and is logged out | P0 | TC-AUTH-09 |
| TC-SEC-FE-AUTH-16 | Lockout UX | 5 wrong PINs | Lockout with time remaining; no further attempts sent | P0 | TC-AUTH-02 |
| TC-SEC-FE-AUTH-17 | Screenshot PIN pad | Screenshot | Blocked | P0 | — |
| TC-SEC-FE-AUTH-18 | Error leakage | Force 500 from mock | Generic message, no stack or server text | P1 | TC-SEC-17 |
| TC-SEC-FE-AUTH-19 | Force update | Server min version above app | Blocking update screen | P1 | — |
| TC-SEC-FE-AUTH-20 | MobSF | Static + dynamic scan of release | No high/critical; no cleartext; `allowBackup=false`; no debuggable | P0 | TC-SEC-19 |

## 5. Design-related security notes

- **DI-08** — Missing screens: session-timeout re-auth, lockout (PIN 30 min), new-device login with cooling-off notice, device-integrity blocked, force update, app-switcher overlay. All are required for AUTH-4/5/6.
- **DI-34** — Screen 06 shows "Face ID" only; use the available biometric type.
- **DI-30** — Design system says high-value actions use push signing instead of SMS OTP. In Phase 1 the step-up is **OTP** (`428 CHALLENGE_REQUIRED`, `methods: ["otp"]`); push approval is Phase 2 (AUTH-9). Do not build a fake push-approval UI.
- Screen 06 greets "Welcome Back, Hamza" before authentication; first name is acceptable, never show balance or masked account before login.

## 6. Release checklist (this feature)

- [ ] Pinning + backup pin, expiry > 60 days
- [ ] Tokens only in secure-store / memory; wiped on logout/lock
- [ ] Biometric login uses key signing
- [ ] Inactivity 5 min; app-switcher overlay
- [ ] RASP policy enabled in release; debug off
- [ ] Deep-link allowlist with auth gate
