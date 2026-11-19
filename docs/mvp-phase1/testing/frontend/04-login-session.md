# Frontend test plan — 04 Login, session, new-device login, device integrity

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [AUTH-1…AUTH-8](../../../requirements.md#12-authentication--security) |
| Feature spec | [../../frontend/04-login-session.md](../../frontend/04-login-session.md) |
| Master test plan | [../../../testing.md §5.2, §6](../../../testing.md#52-authentication--session) (TC-AUTH-01…10, TC-SEC-02, 05, 06, 07, 15, 16) |
| Design issues covered | [DI-08, DI-34](../../design-issues.md) |

In scope: lock screen (Screen 06), biometric login, PIN fallback, wrong-PIN lockout, token refresh interceptor, inactivity timeout (5 min), app-switcher privacy overlay, new-device login (OTP + selfie + cooling-off notice), TLS pinning failure screen, logout / logout everywhere, forced update.

Code under test:
- `src/apps/mobile/src/app/(auth)/login.tsx`, `(auth)/new-device/*`, `(auth)/locked.tsx`, `_layout.tsx` (auth gate)
- `src/apps/mobile/src/lib/api/client.ts`, `interceptors.ts` (refresh, error mapping)
- `src/apps/mobile/src/stores/session.store.ts`, `src/apps/mobile/src/features/auth/hooks/useInactivityTimer.ts`, `useBiometricLogin.ts`
- `src/apps/mobile/src/lib/security/ssl-pinning.ts`, `rasp.ts`

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | Refresh interceptor (single-flight refresh, queueing concurrent 401s), inactivity timer, session store transitions |
| Component | RNTL + MSW | Lock screen, error mapping, lockout |
| E2E | Maestro `tests/e2e/login.yaml`, `tests/e2e/new-device.yaml` | Biometric (simulator enrol), PIN, background/foreground |
| Security | Burp proxy with user CA, Frida, rooted device | Pinning, RASP |
| Accessibility | VoiceOver/TalkBack | Lock screen and PIN pad |

## 3. Test data and mocks

| Endpoint | Mocks |
|---|---|
| `POST /v1/auth/login/challenge` | `200 { nonce, expiresAt }` |
| `POST /v1/auth/login` | `200 { accessToken, refreshToken, expiresIn: 600 }` · `401 INVALID_CREDENTIALS meta.attemptsRemaining` · `429 AUTH_LOCKED meta.lockedUntil` · `401 INVALID_SIGNATURE` · `403 DEVICE_NOT_BOUND` · `403 DEVICE_COMPROMISED` · `403 ACCOUNT_BLOCKED` · `426 APP_UPDATE_REQUIRED` |
| `POST /v1/auth/token/refresh` | `200` new pair · `401 TOKEN_REUSED` (family revoked) |
| any authed | `401 TOKEN_EXPIRED` |
| `POST /v1/auth/logout` | `204` (`{ allDevices: true }` variant) |
| New device | OTP + selfie mocks as features 01/02; response `meta.coolingOffUntil`, `meta.reducedLimit` |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-AUTH-01 | Biometric login | Enrolled | Open app | Prompt shows; on success nonce signed, tokens stored in SecureStore, home shown | E | P0 | TC-AUTH-04 |
| TC-FE-AUTH-02 | Platform label | Android fingerprint | Lock screen | Label/icon from available hardware (DI-34) | C | P1 | — |
| TC-FE-AUTH-03 | PIN fallback | — | Tap "Use PIN instead" | PIN pad; correct PIN logs in | C | P0 | TC-AUTH-01 |
| TC-FE-AUTH-04 | Wrong PIN | MSW INVALID_CREDENTIALS 3 left | Enter wrong PIN | "Incorrect PIN, 3 attempts left"; pad cleared | C | P0 | TC-AUTH-02 |
| TC-FE-AUTH-05 | Lockout | MSW 423 | 5th wrong PIN | Locked screen with countdown (30 min) and support link (DI-08) | C | P0 | TC-AUTH-02 |
| TC-FE-AUTH-06 | Biometric changed | Key invalidated | Open app | "Biometrics changed, enter PIN"; then re-enrol offer | E | P1 | TC-AUTH-05 |
| TC-FE-AUTH-07 | Biometric cancel | — | Cancel prompt | Stays on lock screen with PIN option | C | P1 | — |
| TC-FE-AUTH-08 | Silent refresh | Access expired | Call any API → 401 TOKEN_EXPIRED | Refresh once, retry original; user sees nothing | U/C | P0 | TC-AUTH-06 |
| TC-FE-AUTH-09 | Concurrent 401s | 3 parallel calls 401 | — | Exactly one refresh call; all 3 retried | U | P0 | TC-AUTH-06 |
| TC-FE-AUTH-10 | Refresh reuse | MSW 401 TOKEN_REUSED | Refresh | Tokens wiped, cache cleared, lock/login screen; message "Signed out for security" | U/C | P0 | TC-AUTH-07 |
| TC-FE-AUTH-11 | Inactivity 5 min | Logged in | No touch 5 min (fake timers) | Re-auth screen; query cache for sensitive data cleared | U/E | P0 | TC-AUTH-08 |
| TC-FE-AUTH-12 | Background timer | Logged in | Background 6 min, return | Re-auth required (wall-clock, not JS timer) | E | P0 | TC-AUTH-08 |
| TC-FE-AUTH-13 | App switcher privacy | Home | Background | Privacy overlay/blur in app switcher | E | P0 | TC-SEC-16 |
| TC-FE-AUTH-14 | New device detected | MSW 403 DEVICE_NOT_BOUND | Login on 2nd phone | New-device flow: OTP → selfie → bind → PIN (DI-08) | C/E | P0 | TC-AUTH-09 |
| TC-FE-AUTH-15 | Cooling-off notice | New device bound | Finish flow | Banner "For 24 h transfers limited to Rs 25,000" using API `meta` values (not hardcoded) | C | P0 | AUTH-5 |
| TC-FE-AUTH-16 | Old device signed out | Old device | Next API call 401/403 | Old device shows "This account is now on another phone" | E | P1 | TC-AUTH-09 |
| TC-FE-AUTH-17 | Device compromised at login | MSW 403 DEVICE_COMPROMISED | Login | Block screen | C | P0 | TC-SEC-06 |
| TC-FE-AUTH-18 | Account blocked | MSW 403 ACCOUNT_BLOCKED | Login | Explanation + contact support | C | P1 | — |
| TC-FE-AUTH-19 | Force update | MSW 426 | Launch | Blocking update screen with store link | C | P1 | — |
| TC-FE-AUTH-20 | Pinning failure | Burp with user CA | Launch | Requests fail; "Secure connection could not be established"; no data | E | P0 | TC-SEC-05 |
| TC-FE-AUTH-21 | Frida hook | Frida attached | Launch / PIN screen | RASP closes app | E | P0 | TC-SEC-07 |
| TC-FE-AUTH-22 | Logout | Logged in | Profile → Log out | Refresh token revoked, SecureStore tokens deleted, query cache cleared | C/E | P0 | — |
| TC-FE-AUTH-23 | Logout everywhere | — | Log out of all devices | Calls `allDevices: true`; confirmation dialog first | C | P1 | TC-AUTH-10 |
| TC-FE-AUTH-24 | Deep link while logged out | Logged out | Open `app://transfer?amount=5000` | Login required; after login lands on transfer form without auto-submit | E | P0 | TC-SEC-15 |
| TC-FE-AUTH-25 | Offline launch | No network | Open app | Lock screen; after unlock offline banner; no cached balances shown in plain storage | E | P1 | — |
| TC-FE-AUTH-26 | Tokens not in logs | Dev build | Full login | No JWT/refresh in console/Sentry | E | P0 | TC-SEC-09 |
| TC-FE-AUTH-27 | Screen reader on lock screen | VoiceOver | Navigate | "Unlock with Face ID" and "Use PIN instead" labelled | A11y | P0 | — |
| TC-FE-AUTH-28 | Dynamic type | 200% | Lock/PIN | No clipping | A11y | P1 | — |

## 5. Example tests

```ts
// src/apps/mobile/src/lib/api/interceptors.test.ts
it('refreshes once for concurrent 401s', async () => {
  const refresh = jest.fn().mockResolvedValue({ accessToken: 'new', refreshToken: 'r2' });
  const api = createClient({ refresh });
  mockSequence('/v1/accounts', [401, 200]); mockSequence('/v1/limits', [401, 200]);
  await Promise.all([api.get('/v1/accounts'), api.get('/v1/limits')]);
  expect(refresh).toHaveBeenCalledTimes(1);
});
```

```yaml
# tests/e2e/login.yaml
appId: pk.example.bank
---
- launchApp
- tapOn: "Use PIN instead"
- inputText: "482915"
- assertVisible: "Available balance"
- pressKey: home
- runScript: wait-6-min.js
- launchApp: { stopApp: false }
- assertVisible: "Unlock"
```

## 6. Exit criteria

- All P0 pass; TC-SEC-05/06/07 verified on physical devices before release.
- Coverage ≥ 90% `src/lib/api/interceptors.ts` and `session.store.ts`, ≥ 70% `src/features/auth`.
