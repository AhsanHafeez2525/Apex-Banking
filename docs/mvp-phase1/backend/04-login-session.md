# Backend 04 — Login, Tokens, Session & New-Device Login

**Status:** Draft · **Phase:** 1 (MVP, P0) · **Requirement IDs:** AUTH-1 … AUTH-6 (AUTH-7/8 are client controls)
**Owning modules:** `auth` (login, tokens, sessions) · `devices` (signature, new device) · `challenges` (OTP step-up)
**Related:** [requirements](../../requirements.md#12-authentication--security) · [architecture §5.3](../../architecture.md#53-login) ·
[api §2, §4](../../api.md#2-authentication) · [security §5](../../security.md#5-authentication-and-session) · [design issues](../design-issues.md)

---

## 1. What

Returning customers log in on their bound device with **device signature + (PIN or biometric key)**. The server
issues a 10-minute access JWT and a rotating refresh token with family-based reuse detection. Sessions time out
after 5 minutes of inactivity (enforced server-side as well). Logging in on a **new device** requires OTP + selfie
re-check, revokes the old device and applies a 24-hour cooling-off with a reduced transfer limit.

This file also defines the generic **step-up challenge** (`428 CHALLENGE_REQUIRED` → OTP) used by transfers,
beneficiaries and limit changes.

## 2. Use cases

| Actor | Use case |
|---|---|
| Customer | Opens app → biometric prompt → logged in (screen 06) |
| Customer | "Use PIN instead" → PIN pad → logged in |
| Customer | Idle 5 min → app shows re-auth; server rejects stale session |
| Customer | Logs out / "log out everywhere" |
| Customer | New phone → OTP + selfie → old device revoked → 24 h reduced limits |
| Attacker | Wrong PIN ×5 → locked 30 min + security alert (TC-AUTH-02) |
| Attacker | Steals refresh token and uses it after the real app rotated it → whole family revoked (TC-AUTH-07) |
| System | Locks out compromised devices (integrity failure at login) |

## 3. Life cycle

### 3.1 Session / refresh family

| State | Event | Next |
|---|---|---|
| — | login success | `active` (family F, token T1) |
| `active` | refresh with current token Tn | `active` (Tn revoked, Tn+1 issued) |
| `active` | refresh with revoked token Tk (k < n) | `revoked` (reuse detected) + security alert |
| `active` | idle > 5 min | `idle_expired` (refresh refused → full login) |
| `active` | logout / logout-all / device revoked / PIN changed | `revoked` |
| `active` | absolute lifetime 12 h | `expired` |

### 3.2 Login lockout

`failed_attempts` 0…4 → 5th wrong PIN → `locked_until = now + 30 min`, outbox `auth.locked` (security alert).
Successful login resets the counter. Biometric failures are OS-side and do not count; a bad biometric
**signature** counts as a failed attempt.

### 3.3 Step-up challenge (`auth_challenges`)

`pending → (otp verified) approved → consumed` · `pending → expired (5 min)` · `pending → failed (3 wrong)`.
Challenge is bound to `action` + `payload_hash` + `idempotency_key`; consumption is single-use. A retry whose body hash differs → `403 CHALLENGE_MISMATCH`; an expired challenge → `422 CHALLENGE_EXPIRED`.

### 3.4 Sequences

**Login (bound device)**
```
App                                API(auth)                    Redis                 DB
 | POST /v1/auth/login/challenge {deviceId}
 |------------------------------->| nonce (32 B) ---------------->| SET login:nonce:{deviceId} EX 60
 |<-- 200 {nonce, expiresIn:60}
 | biometric unlock → sign(nonce) with biometric key   OR   PIN entry + sign(nonce) with device key
 | POST /v1/auth/login {deviceId, nonce, signature, method, pin?, integrityToken}
 |------------------------------->| GETDEL nonce ---------------->|
 |                                | verify signature (device or biometric public key)
 |                                | method=pin → argon2 verify, lockout check ----------------------->| credentials FOR UPDATE
 |                                | integrity verdict check (cached ≤ 24 h, fresh token every login)
 |                                | create refresh family + token (hash) --------------------------->|
 |                                | session key ----------------->| SET sess:{familyId} EX 300 (sliding)
 |                                | outbox auth.login_succeeded
 |<-- 200 {accessToken, refreshToken, expiresIn:600, session:{coolingOffUntil?}}
```

**New-device login (AUTH-5)**
```
POST /v1/auth/device-change/start {phone}            → OTP (feature 01 engine, purpose=device_change)
POST /v1/auth/device-change/verify-otp {code}        → selfie SDK token (KYC vendor, face match vs KYC selfie)
vendor webhook / POST …/selfie-result                → match ≥ threshold → deviceChangeToken (15 min)
POST /v1/devices (deviceChangeToken)                 → new device pending_pin
POST /v1/auth/device-change/complete {pin} (signed)  → verify existing PIN, BEGIN: old device revoked,
                                                       its families revoked, new device active,
                                                       customers.cooling_off_until = now+24h,
                                                       outbox device.revoked + device.bound (security alerts) COMMIT
```
PIN is the existing one (proves knowledge); if forgotten → PIN reset requires the same OTP + selfie path.

## 4. UI contract

| Screen | Needs | States (incl. missing ones, **DI-08**) |
|---|---|---|
| 06 Biometric lock / PIN | `/login/challenge`, `/login` | biometric prompt, PIN pad, wrong PIN (`attemptsRemaining`), locked (`Retry-After`, unlock time), device compromised, force update (`426 APP_UPDATE_REQUIRED`) |
| Session timeout re-auth | server `401 SESSION_IDLE` | re-auth sheet, data hidden in app switcher (client) |
| New device flow | device-change endpoints | OTP, selfie, "old device will be logged out", cooling-off notice with the reduced limit amount from API |
| Step-up OTP sheet (transfers above threshold, **DI-15**) | `428` `meta.challengeId`, `/v1/challenges/{id}/otp` | enter OTP, wrong, expired, locked |
| Profile → Log out / Log out everywhere (**DI-21**) | `/logout`, `/logout-all` | confirm, done |

Welcome text ("Welcome back, Hamza") uses `GET /v1/auth/login/hint?deviceId=` → `{ firstName }` only (bound device
required, no PII beyond first name).

## 5. API

### 5.1 `POST /v1/auth/login/challenge`
Body `{ "deviceId": "uuid" }` + `X-Device-Id`. Response `{ "nonce": "base64url", "expiresIn": 60 }`.
Unknown / revoked device → same shape (nonce useless) to prevent enumeration. Rate limit 10 / min / device.

### 5.2 `POST /v1/auth/login`
```json
{
  "deviceId": "0193…",
  "nonce": "…",
  "method": "pin",
  "signature": "base64(ECDSA over nonce)",
  "pin": "482913",
  "integrityToken": "eyJ…",
  "appVersion": "1.0.0"
}
```
`method`: `pin` (signature by device key + PIN) | `biometric` (signature by biometric key, no PIN).
Response `200`:
```json
{
  "accessToken": "eyJ…", "refreshToken": "rt_…", "tokenType": "Bearer", "expiresIn": 600,
  "session": { "idleTimeoutSeconds": 300, "coolingOffUntil": null },
  "minAppVersion": "1.0.0"
}
```
Errors: `401 INVALID_CREDENTIALS` (generic for wrong PIN / bad signature, `meta.attemptsRemaining`),
`429 AUTH_LOCKED` (`Retry-After`), `403 DEVICE_NOT_BOUND`, `403 DEVICE_COMPROMISED`, `403 ACCOUNT_BLOCKED`,
`426 APP_UPDATE_REQUIRED`. Rate limit: 5 failures / 30 min / customer (AUTH-1) + 30 / min / IP.

### 5.3 `POST /v1/auth/token/refresh`
Body `{ "refreshToken": "rt_…" }` + `X-Device-Id`. Response: new pair. Reuse of a rotated token → `401
TOKEN_REUSED`, family revoked, outbox `auth.token_reuse_detected` (security alert). Idle session → `401
SESSION_IDLE`. Refresh tokens are bound to `device_id` (mismatch → reuse handling).

### 5.4 `POST /v1/auth/logout` · `POST /v1/auth/logout-all`
`logout` revokes the current family; `logout-all` revokes all families of the customer (TC-AUTH-10). `204`.

### 5.5 Session activity
Every authenticated request refreshes `sess:{familyId}` TTL (sliding 300 s) in `JwtAuthGuard`. Background polling
endpoints marked `@NoSessionTouch()` (e.g. KYC/statement status, notification badge) do **not** extend the session.

### 5.6 Device change
| Method | Path | Notes |
|---|---|---|
| POST | `/v1/auth/device-change/start` | `{ phone }`, enumeration-safe `202` |
| POST | `/v1/auth/device-change/verify-otp` | `{ challengeId, code }` → `{ selfieSdkToken }` |
| POST | `/v1/auth/device-change/selfie` | `{ vendorRef }` → `{ deviceChangeToken }` or `422 FACE_MISMATCH` |
| POST | `/v1/auth/device-change/complete` | signed by new device; `{ pin }` → tokens + `coolingOffUntil` |

### 5.6a `GET /v1/app-config` (unauthenticated)
Called by the app at cold start, before login. Response (cached in Redis 30 s, `Cache-Control: max-age=60`):
```json
{ "minAppVersion": "1.0.0", "latestAppVersion": "1.0.3", "storeUrl": { "ios": "…", "android": "…" },
  "features": { "raast": true, "ibft": true, "bills": true, "newBeneficiaries": true, "newDeviceLogin": true },
  "helpline": "+92 21 111 000 000", "brandName": "Apex" }
```
`features` mirrors the kill switches in security.md §12 (rail on/off, new beneficiaries, new-device login); the API still
enforces them server-side (`RAIL_DISABLED`, `FEATURE_DISABLED`), so this is only for friendly UI. Security controls
(pinning, RASP, limits) are **never** in this payload. Values come from config (Phase 1) and the `feature_flags`
table later (ADM-7). Rate limit 60 / min / IP. Served by `AppConfigController` in this module.

### 5.6b `GET /v1/auth/login/hint`
`?deviceId=` + `X-Device-Id` → `{ firstName }` for an active bound device only; otherwise `{ firstName: null }` (same shape, no enumeration).

### 5.7 Step-up challenges
`428 CHALLENGE_REQUIRED` body: `{ code, meta: { challengeId, methods: ["otp"], expiresIn: 300, maskedPhone } }`.
`POST /v1/challenges/{id}/otp` `{ code }` → `200 { status: "approved" }`; then the client retries the original
request with the **same Idempotency-Key** + `X-Challenge-Id`. `ChallengeGuard` verifies: challenge approved,
not consumed, same customer, same `action`, `payload_hash == sha256(canonical body)`; marks consumed in the same DB
transaction as the business write.

### 5.8 Access JWT
ES256, `kid` header, claims `sub` (customerId), `did` (deviceId), `fam` (familyId), `scope`, `iat`, `exp`
(+600 s), `aud="mobile"`. Denylist check on `fam` in Redis (`auth:revoked:fam:{id}`) for instant revocation.

## 6. Data model

```sql
CREATE TABLE refresh_tokens (
  id          uuid PRIMARY KEY,
  device_id   uuid NOT NULL,
  customer_id uuid NOT NULL,
  family_id   uuid NOT NULL,
  token_hash  char(64) NOT NULL UNIQUE,              -- sha256(token)
  parent_id   uuid,
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz,
  revoked_at  timestamptz, revoked_reason text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX refresh_tokens_family_idx ON refresh_tokens (family_id);
CREATE INDEX refresh_tokens_customer_active ON refresh_tokens (customer_id) WHERE revoked_at IS NULL;

CREATE TABLE auth_challenges (
  id uuid PRIMARY KEY, customer_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('transfer','bill_pay','beneficiary_add','limit_change','card_unfreeze','pin_change','device_change')),
  attempts int NOT NULL DEFAULT 0,
  payload_hash char(64) NOT NULL, idempotency_key uuid,
  method text NOT NULL DEFAULT 'otp',
  status text NOT NULL CHECK (status IN ('pending','approved','consumed','expired','failed')),
  expires_at timestamptz NOT NULL, decided_at timestamptz, consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_challenges_pending ON auth_challenges (expires_at) WHERE status = 'pending';

-- customers (accounts module) gets: cooling_off_until timestamptz, status ('active','blocked','closed')
```
Redis: `login:nonce:{deviceId}` 60 s · `sess:{familyId}` 300 s sliding · `auth:revoked:fam:{familyId}` 12 h ·
`rl:login:cust:{id}` 30 min · `integrity:verdict:{deviceId}` 24 h.

## 7. Module internals

```
modules/auth/
  auth.controller.ts            # login/challenge, login, refresh, logout(-all), login/hint
  auth.service.ts               # orchestrates login
  token.service.ts              # JWT sign/verify (KMS-backed key or Secrets Manager key, kid rotation)
  refresh-token.service.ts      # rotate, detect reuse, revoke family
  session.service.ts            # Redis sliding idle session
  lockout.service.ts            # failed attempts, locked_until
  device-change/device-change.controller.ts  device-change.service.ts
  refresh-token.repository.ts   credentials.repository.ts
  events/  dto/
modules/challenges/
  challenges.controller.ts  challenges.service.ts  challenges.repository.ts  challenge.guard.ts
common/guards/jwt-auth.guard.ts  device-signature.guard.ts  min-app-version.guard.ts
```
- `LockoutService` updates `credentials` with `SELECT … FOR UPDATE` so parallel wrong PINs cannot exceed 5.
- `ChallengesService.require(action, payload)` is the single API other modules use to raise a 428.
- Cooling-off: `limits` module reads `customers.cooling_off_until` via `AccountsService.getRiskFlags()` and applies
  `NEW_DEVICE_COOLING_LIMIT=25000.0000 PKR` (configurable, AUTH-5).
- Events: `auth.login_succeeded`, `auth.login_failed`, `auth.locked`, `auth.token_reuse_detected`,
  `device.revoked`, `device.bound` → notifications (security alerts non-disableable), audit, monitoring rules.

## 8. Failure handling & edge cases

| Case | Behaviour |
|---|---|
| Redis down | Login fails safely (`503`); no session without idle tracking (TC-RES-03) |
| Two refreshes in parallel with the same token (app race) | Grace window 10 s: second call returns the **same** new pair if parent used < 10 s ago from same device; otherwise reuse → revoke |
| JWT signing key rotation | Two active `kid`s; JWKS internal; old key valid until max token age |
| Integrity token missing (Play services down) | Allow login only with cached verdict < 24 h; otherwise `403 DEVICE_COMPROMISED reason=INTEGRITY_UNAVAILABLE` |
| Locked + correct PIN | Still `429 AUTH_LOCKED` until `locked_until` |
| Device revoked while app open | Next call `401` via family denylist within seconds |
| Customer blocked by staff | `403 ACCOUNT_BLOCKED` on login and on every request (guard checks cached status) |

## 9. Observability & audit

- Never log tokens, PINs, signatures, nonces. Customer id and device id are fine (not PII).
- Metrics: `login_total{method,result}`, `login_latency_seconds`, `auth_lockouts_total`, `token_reuse_total`,
  `device_change_total{result}`, `challenge_total{action,result}`.
- Alerts: token reuse spike, lockouts spike, login error rate > 5 %.
- Audit: `auth.login_succeeded/failed`, `auth.locked`, `auth.logout`, `auth.logout_all`, `auth.token_reuse`,
  `device.changed`, `challenge.created/approved/failed`.

## 10. Acceptance checklist

- [ ] PIN login with device signature — TC-AUTH-01
- [ ] 5 wrong PINs → 30 min lock + alert — TC-AUTH-02
- [ ] Biometric login — TC-AUTH-04; biometric key change — TC-AUTH-05
- [ ] Access token 10 min, silent refresh — TC-AUTH-06
- [ ] Refresh reuse revokes family — TC-AUTH-07
- [ ] 5-min idle enforced server-side — TC-AUTH-08
- [ ] New device: OTP + selfie, old revoked, 24 h reduced limit — TC-AUTH-09
- [ ] Logout everywhere — TC-AUTH-10
- [ ] JWT tampering / alg none rejected — TC-SEC-02; replay rejected — TC-SEC-04
- [ ] Step-up 428 + retry with same key — TC-TRF-10

## 11. Open questions

| # | Question | Owner |
|---|---|---|
| OQ-04-1 | Absolute session lifetime (12 h proposed) acceptable to partner bank? | Security / Partner |
| OQ-04-2 | Forgot-PIN flow in Phase 1 — OTP + selfie (proposed) or branch visit? | Product |
| OQ-04-3 | Is 24 h cooling-off with PKR 25,000 aligned with partner fraud policy? | Risk |
