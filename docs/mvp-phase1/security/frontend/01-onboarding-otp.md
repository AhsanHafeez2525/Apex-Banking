# Frontend Security — 01 Onboarding: Mobile Number + OTP

**Requirements:** ONB-1 · **Screens:** 01 Splash, 02 Enter Mobile Number, 03 Verify OTP
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/01-onboarding-otp.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | User enters a Pakistani mobile number, accepts consents, receives a 6-digit SMS OTP and exchanges it for a short-lived `onboardingToken`. |
| Data handled on the device | Phone number (PII), OTP (secret, in memory only), `onboardingToken` (secret), consent flags and timestamp. |
| Endpoints called | `POST /v1/onboarding/otp`, `POST /v1/onboarding/otp/verify` |
| Trust boundary | The OTP and token are secrets. The phone number is PII. Nothing on this flow is trusted by the server without its own checks (rate limits, lockout, OTP hash). |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Spoofing | SIM swap / OTP interception | Fraudster ports the victim's number and receives the OTP | Account opened or recovered in the victim's name | Medium | OTP is only the first anchor. KYC (CNIC + selfie + NADRA) and device binding are required before any account access | T1 |
| 2 | Spoofing | OTP brute force from a modified client | Script calls `/otp/verify` with all codes | Token issued to an attacker | Low (server lockout) | Server: 3 attempts → 15 min lockout. Client: shows the lockout and never retries automatically | T6 |
| 3 | Info disclosure | OTP read by malware from notifications or SMS | Android trojan with notification listener reads the SMS | OTP stolen | Medium | Use SMS Retriever API (app-hash, no `READ_SMS` permission). RASP flags accessibility/overlay abuse | T3 |
| 4 | Info disclosure | OTP visible in screenshots / screen recording | Screen-sharing scam ("share your screen with support") | OTP leaked | Medium | `FLAG_SECURE` / `expo-screen-capture` on the OTP screen | T3 |
| 5 | Info disclosure | OTP or phone in logs / Sentry breadcrumbs | Debug log or crash report contains request body | PII and secret in third-party systems | Medium | Sentry `beforeSend` + breadcrumb scrubbing; no `console.log` in release builds | — |
| 6 | Info disclosure | Account enumeration | Attacker sees different messages for registered vs new numbers | Target list for phishing | Medium | Client shows one generic message for every outcome of `/otp` | T6 |
| 7 | Tampering | MITM on rogue Wi-Fi | User-installed CA intercepts OTP verify | Token stolen | Low | Public-key pinning (primary + backup), ATS / network security config without user CAs | T5 |
| 8 | Tampering | Consent bypass | Pre-ticked or bundled consent | Invalid legal consent; regulatory finding | High (current design) | Separate, unticked consents; CTA disabled until both ticked; consent version sent to the server | — (see DI-04) |
| 9 | Elevation | Token reused after leaving onboarding | `onboardingToken` left in storage | Session hijack of an unfinished sign-up | Low | Token kept in memory (Zustand, non-persisted) or `expo-secure-store` only while onboarding; deleted on completion, cancel and logout | T10 |
| 10 | DoS | SMS bombing using the app | Attacker spams "Resend" for a victim number | Cost and annoyance | Medium | Client: resend disabled for 60 s, counter shown; server: 3/hour/phone, 20/hour/IP; bot protection on sign-up | T6, T12 |
| 11 | Spoofing | Phishing clone app | Fake app collects numbers and OTPs | Credential theft | Medium | Store-only distribution, Play Integrity / App Attest checked at device binding, OTP SMS text says "never share this code" | T2 |

## 3. Required client controls (MASVS)

| MASVS | Control on this feature |
|---|---|
| STORAGE | Phone number may be kept in memory and, if needed to resume onboarding, in `expo-secure-store` (Keychain `WHEN_UNLOCKED_THIS_DEVICE_ONLY`). **Never** store the OTP anywhere. `onboardingToken` → memory or secure-store only, never AsyncStorage/MMKV. Disable OS autofill caching on the OTP input except `textContentType="oneTimeCode"` / `autoComplete="sms-otp"`. |
| CRYPTO | No client-side crypto here. No secret keys or API keys for SMS in the binary. |
| AUTH | OTP verified only on the server. The client never decides "OTP is correct". Lockout and remaining attempts come from the API response (`code`, `meta`). |
| NETWORK | TLS 1.2+, public-key pinning via `react-native-ssl-public-key-pinning` with at least one backup pin; no cleartext (`usesCleartextTraffic=false`, ATS on). `X-Request-Id` on every call. |
| PLATFORM | `FLAG_SECURE` on screen 03 (OTP). App-switcher blur overlay on all onboarding screens. Deep links cannot jump into onboarding steps past the current step. SMS Retriever (Android) and iOS one-time-code autofill instead of reading SMS. Clipboard: do not offer "copy OTP"; if the user pastes, clear the input buffer after submit. |
| CODE | zod schema: phone `^3\d{9}$` after stripping `+92`/`0`, OTP `^\d{6}$`. Reject everything else before sending. No `console.*` in release (babel plugin). Sentry scrubs `phone`, `otp`, `onboardingToken`, `Authorization`. |
| RESILIENCE | freeRASP initialised before the first screen: root/jailbreak, emulator, debugger, hook (Frida), repackaging, overlay. On a threat, show the blocked screen and do not call `/otp`. |
| PRIVACY | Ask for no permissions on this flow. Mask phone in UI after entry (`+92 300 •••4567`) on later screens. Consent text links to Terms and Privacy Notice; consent version and time recorded by the server. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-OTP-01 | TLS interception | Route the device through Burp/mitmproxy with a user-installed CA; request an OTP | Connection refused; generic network error; no request reaches the proxy in clear | P0 | TC-SEC-05 |
| TC-SEC-FE-OTP-02 | Pin rotation | Ship a build whose primary pin no longer matches but backup does | App still connects | P0 | TC-SEC-05 |
| TC-SEC-FE-OTP-03 | OTP in local storage | Complete OTP; pull sandbox with `adb backup` / objection `env` + file listing; jailbroken iPhone file browse | No OTP, no token in files, AsyncStorage, MMKV, NSUserDefaults, SharedPreferences | P0 | TC-SEC-08 |
| TC-SEC-FE-OTP-04 | OTP in logs | Run flow on a debug-off release build; `adb logcat`, Xcode console, Sentry test event | No phone, OTP or token values | P0 | TC-SEC-09 |
| TC-SEC-FE-OTP-05 | Screenshot of OTP screen | Take screenshot / start screen recording on screen 03 | Android blocked; iOS capture blank or overlay shown | P0 | — |
| TC-SEC-FE-OTP-06 | App switcher | Background the app on screens 02 and 03 | Switcher shows the privacy overlay | P1 | TC-SEC-16 |
| TC-SEC-FE-OTP-07 | Client-side lockout bypass | Frida hook to reset the client's attempt counter, then try more codes | Server still returns lockout; client shows lockout from the response | P0 | TC-SEC-12 |
| TC-SEC-FE-OTP-08 | Resend throttle bypass | Hook the 60 s timer or tap resend via `adb shell input` rapidly | Server returns `429 RATE_LIMITED` + `Retry-After`; UI shows wait time | P0 | TC-SEC-12 |
| TC-SEC-FE-OTP-09 | Enumeration via UI | Request OTP for a registered and an unregistered number | Same screen, same text, similar timing | P1 | TC-SEC-13 |
| TC-SEC-FE-OTP-10 | Input injection | Paste `'; DROP`, `<script>`, emoji, 20-digit strings into the phone field | Rejected by zod before the request; no crash | P0 | TC-SEC-10 |
| TC-SEC-FE-OTP-11 | Rooted / jailbroken device | Launch on Magisk-rooted Android and a jailbroken iPhone | Blocked screen before the number screen | P0 | TC-SEC-06 |
| TC-SEC-FE-OTP-12 | Frida attached | Start the app with `frida -U -f <bundle>` | RASP detects and closes / blocks | P0 | TC-SEC-07 |
| TC-SEC-FE-OTP-13 | Repackaged APK | Re-sign the APK with another key and install | RASP repackaging check fails; blocked | P0 | TC-SEC-06 |
| TC-SEC-FE-OTP-14 | SMS permission | Inspect `AndroidManifest.xml` with MobSF | No `READ_SMS`/`RECEIVE_SMS`; SMS Retriever used | P1 | TC-SEC-19 |
| TC-SEC-FE-OTP-15 | Consent tampering | Hook the form state to submit without consents | Server rejects missing consent version; CTA disabled in UI by default | P0 | TC-SEC-11 |
| TC-SEC-FE-OTP-16 | Deep link skip | Open `app://onboarding/kyc` without a verified OTP | Redirected to the number screen | P0 | TC-SEC-15 |
| TC-SEC-FE-OTP-17 | Token cleanup | Cancel onboarding, then inspect secure-store and memory dump (objection `memory search`) | `onboardingToken` removed | P1 | TC-SEC-08 |
| TC-SEC-FE-OTP-18 | Overlay attack | Run an overlay test app (`SYSTEM_ALERT_WINDOW`) over screen 03 | Overlay detected; warning or block; touches filtered (`filterTouchesWhenObscured`) | P1 | — |
| TC-SEC-FE-OTP-19 | Static scan | MobSF on release build | No hard-coded secrets, debug flags or cleartext domains | P0 | TC-SEC-19 |

## 5. Design-related security notes

- **DI-04** — Screen 02 has one pre-ticked checkbox that bundles Terms with NADRA authorisation. Implement two separate, unticked consents. A pre-ticked consent is not valid consent.
- **DI-05** — "Ensure this SIM is active… SIM binding" is misleading. We bind a **device key**, not the SIM. Wording must not suggest the SIM itself protects the user, or users will think a SIM swap is harmless.
- **DI-02 / DI-03** — The OTP shows 4 boxes and the keypad only 1–6. Build 6 boxes and the system number pad with one-time-code autofill. A custom keypad without randomisation adds no security and breaks autofill.
- **DI-33** — "Regulated by the State Bank of Pakistan" on the splash must name the partner bank. A false regulatory claim is also a phishing signal that users learn to ignore.
- OTP SMS template (backend) must say "Never share this code. The bank will never ask for it."

## 6. Release checklist (this feature)

- [ ] Pinning active with a backup pin; tested with Burp
- [ ] `FLAG_SECURE` on the OTP screen; app-switcher overlay on onboarding
- [ ] No OTP / token / phone in storage, logs or Sentry (TC-SEC-FE-OTP-03/04)
- [ ] SMS Retriever / one-time-code autofill; no SMS permissions
- [ ] Two separate unticked consents; consent version sent
- [ ] Generic messages for all OTP request outcomes
- [ ] RASP blocks rooted, jailbroken, hooked and repackaged builds before this flow
