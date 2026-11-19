# Backend Test Plan — 04 Login, Tokens, Session, New Device, Step-up

**Modules:** `auth`, `devices`, `challenges` · **Spec:** [../../backend/04-login-session.md](../../backend/04-login-session.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [AUTH-1](../../../requirements.md#12-authentication--security) | 5 wrong PINs → 30 min lock |
| AUTH-2 | Biometric path: device key signs server nonce |
| AUTH-3 | Access JWT 10 min; refresh rotation; reuse revokes family |
| AUTH-4 | 5 min inactivity → re-auth (server idle TTL) |
| AUTH-5 | New device: OTP + selfie, old device revoked, 24 h cooling-off limit PKR 25,000 |
| AUTH-6 | Integrity verified at login |
| [api.md §4](../../../api.md#4-step-up-challenges) | `428 CHALLENGE_REQUIRED`, `POST /v1/challenges/{id}/otp` |

Endpoints: `/v1/auth/login/challenge`, `/v1/auth/login`, `/v1/auth/token/refresh`, `/v1/auth/logout`, `/v1/challenges/{id}/otp`, new-device endpoints from the spec.

## 2. Test approach

- **Unit:** JWT issuer (asymmetric, `kid`), refresh family logic, lockout calculator, cooling-off evaluator, challenge state machine (`pending → approved | expired | failed`).
- **Integration:** Postgres (`credentials`, `refresh_tokens`, `auth_challenges`, `devices`) + Redis (nonce, denylist, idle session TTL, attempt counters). Fixed clock.
- **API e2e:** every endpoint happy path + auth failure; JWT tampering suite.
- **Load:** k6 login + home p95 < 300 ms at 200 RPS (TC-PERF-01).

## 3. Fixtures and mocks

- `loggedInCustomer()` returns tokens, device key, ids.
- `jwtForge` helper: `alg:none`, wrong key, changed `sub`, expired, wrong `aud/iss`.
- `MockIntegrityVerifier`, `MockKycVendor` (selfie re-check: `match`, `noMatch`, `timeout`), `MockMessagingAdapter`.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-AUTH-01 | Login challenge | Bound device | `POST /login/challenge {deviceId}` | `200 {nonce, expiresAt}` (≤ 60 s), stored in Redis | A | P0 | — |
| TC-BE-AUTH-02 | PIN login | Nonce | signed nonce + PIN | `200 {accessToken(10 min), refreshToken}`; outbox `auth.login_succeeded`; `devices.last_seen_at` updated | I | P0 | TC-AUTH-01 |
| TC-BE-AUTH-03 | Biometric login | Nonce | signed nonce, `method:"biometric"` | `200`; no PIN needed | I | P0 | TC-AUTH-04 |
| TC-BE-AUTH-04 | Wrong PIN | — | wrong PIN | `401 INVALID_CREDENTIALS`, `meta.attemptsRemaining` | A | P0 | — |
| TC-BE-AUTH-05 | 5 wrong → lock | — | 5 wrong | `429 AUTH_LOCKED`, `locked_until = now+30m`; security notification; `auth.locked` event | I | P0 | TC-AUTH-02 |
| TC-BE-AUTH-06 | Correct PIN while locked | Locked | correct | still locked | I | P0 | TC-AUTH-02 |
| TC-BE-AUTH-07 | Lock expiry | clock +30 min | correct | `200`; counter reset | I | P1 | — |
| TC-BE-AUTH-08 | Parallel wrong PINs | — | 20 concurrent wrong | Never more than 5 evaluated; atomic counter | I | P0 | — |
| TC-BE-AUTH-09 | Nonce reuse | Used nonce | login again | `401` | A | P0 | TC-SEC-04 |
| TC-BE-AUTH-10 | Nonce expired | clock +61 s | login | `401 INVALID_CREDENTIALS` (login nonce expired; generic) | A | P0 | — |
| TC-BE-AUTH-11 | Revoked device | Device `revoked` | login | `403 DEVICE_NOT_BOUND` | A | P0 | — |
| TC-BE-AUTH-12 | Compromised at login | Integrity `rooted` | login | `403 DEVICE_COMPROMISED` | I | P0 | TC-SEC-06 |
| TC-BE-AUTH-13 | Access token expiry | clock +10m01s | `GET /accounts` | `401 TOKEN_EXPIRED` | A | P0 | TC-AUTH-06 |
| TC-BE-AUTH-14 | JWT tampering suite | Forged tokens | call API | `401` for all | A | P0 | TC-SEC-02 |
| TC-BE-AUTH-15 | Refresh rotation | Valid refresh R1 | refresh | New R2 + access; R1 `revoked_at` set | I | P0 | — |
| TC-BE-AUTH-16 | Refresh reuse | R1 rotated | use R1 | `401`; whole family revoked; R2 fails; security event | I | P0 | TC-AUTH-07 |
| TC-BE-AUTH-17 | Parallel refresh race | R1 | 2 concurrent refresh | One wins; second treated as reuse → family revoked (documented) or grace 2 s window per spec | I | P0 | — |
| TC-BE-AUTH-18 | Refresh from other device | R1 of device A, header device B | refresh | `401` | A | P0 | — |
| TC-BE-AUTH-19 | Idle timeout | Login, no calls 5 min | call | `401 SESSION_IDLE` (Redis sliding TTL) | I | P0 | TC-AUTH-08 |
| TC-BE-AUTH-20 | Activity extends | Call every 4 min ×3 | call | still valid | I | P1 | — |
| TC-BE-AUTH-21 | Logout | Logged in | `POST /logout` | Family revoked; access JTI denylisted until exp | A | P0 | — |
| TC-BE-AUTH-22 | Logout everywhere | Families on old sessions | logout all | All families revoked | A | P1 | TC-AUTH-10 |
| TC-BE-AUTH-23 | New-device start | Device A active | new device: OTP → selfie → bind | Requires OTP + selfie `match`; device A `revoked`; tokens of A dead; `device.revoked` + `device.bound` events; security push to A + SMS | I | P0 | TC-AUTH-09 |
| TC-BE-AUTH-24 | New-device selfie mismatch | `noMatch` | — | `422 FACE_MISMATCH`; A stays active; alert raised | I | P0 | — |
| TC-BE-AUTH-25 | Cooling-off limit | New device bound < 24 h | transfer PKR 25,001 | `422 LIMIT_EXCEEDED` `reason=NEW_DEVICE_COOLING_OFF`, `meta.remaining` | I | P0 | TC-AUTH-09 |
| TC-BE-AUTH-26 | Cooling-off ends | clock +24h | transfer 30,000 | Normal limits | I | P1 | — |
| TC-BE-AUTH-27 | Step-up issued | Transfer above OTP threshold | `POST /transfers` | `428 CHALLENGE_REQUIRED {challengeId, methods:["otp"]}`; `auth_challenges` row with `payload_hash` | I | P0 | TC-TRF-10 |
| TC-BE-AUTH-28 | Step-up complete | Challenge | `POST /challenges/{id}/otp` + retry with same key + `X-Challenge-Id` | Transfer proceeds once | I | P0 | TC-TRF-10 |
| TC-BE-AUTH-29 | Challenge payload binding | Approved for 60,000 | retry with 90,000 same challenge | `403 CHALLENGE_MISMATCH` | A | P0 | — |
| TC-BE-AUTH-30 | Challenge expiry / reuse | — | use after expiry; use twice | `CHALLENGE_EXPIRED`; second use `409 STATE_CONFLICT` | A | P0 | — |
| TC-BE-AUTH-31 | Challenge BOLA | Customer B uses A's challengeId | — | `404` | A | P0 | TC-SEC-01 |
| TC-BE-AUTH-32 | Login rate limit | 6 attempts/30 min | — | `429` with `Retry-After` | A | P0 | TC-SEC-12 |
| TC-BE-AUTH-33 | Redis down at login | stop Redis | login | `503`; never issue tokens without nonce check | I | P0 | TC-RES-03 |
| TC-BE-AUTH-34 | Log masking | All flows | grep | No tokens, refresh hashes, PINs, nonces | I | P0 | TC-SEC-09 |
| TC-BE-AUTH-35 | Refresh tokens hashed | DB | inspect | only `token_hash` (SHA-256) stored | I | P0 | — |
| TC-BE-AUTH-36 | Load | k6 | 200 RPS login+home | p95 < 300 ms | L | P1 | TC-PERF-01 |

## 5. Example integration test

```ts
it('revokes the whole family when an old refresh token is reused', async () => {
  const s = await startStack();
  const c = await s.seed.loggedInCustomer();
  const r1 = c.refreshToken;
  const first = await request(s.http).post('/v1/auth/token/refresh').set(c.deviceHeaders()).send({ refreshToken: r1 }).expect(200);
  const r2 = first.body.refreshToken;

  await request(s.http).post('/v1/auth/token/refresh').set(c.deviceHeaders()).send({ refreshToken: r1 }).expect(401);
  await request(s.http).post('/v1/auth/token/refresh').set(c.deviceHeaders()).send({ refreshToken: r2 }).expect(401);

  const fam = await s.db.query('select count(*) filter (where revoked_at is null) as live from refresh_tokens where family_id=$1', [c.familyId]);
  expect(Number(fam.rows[0].live)).toBe(0);
});
```

## 6. Exit criteria

- P0 green; `auth` and `challenges` branch coverage ≥ **95%**.
- JWT tampering and replay suites pass on every PR.
