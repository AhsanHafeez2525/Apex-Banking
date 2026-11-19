# Backend 03 — Device Binding & PIN Setup

**Status:** Draft · **Phase:** 1 (MVP, P0) · **Requirement IDs:** ONB-7, AUTH-1, AUTH-2 (enrolment), AUTH-6 (integrity at bind)
**Owning modules:** `devices` (devices, integrity verification) · `auth` (credentials / PIN)
**Related:** [requirements](../../requirements.md#12-authentication--security) · [architecture §5.2–5.3](../../architecture.md#53-login) ·
[api §2](../../api.md#2-authentication) · [security §5](../../security.md#5-authentication-and-session) · [design issues](../design-issues.md)

---

## 1. What

Once KYC is approved and the account is open (feature 02), the app generates a **hardware-backed key pair**
(Secure Enclave / Android Keystore, StrongBox when available) and registers the public key with the backend
together with a platform **integrity token** (Play Integrity / App Attest). The user then sets a 6-digit PIN, stored
as an **argon2id** hash. Optionally the user enrols biometrics: a second, biometric-gated key whose public key is
also registered, used to sign login challenges without the PIN.

Order (architecture §5.2): `account opened → device bound → PIN set → customer active`. The design merges PIN
creation into the liveness screen and omits confirmation and the biometric opt-in (**DI-07**, **DI-08**); the backend
exposes separate steps so the app can implement the corrected flow.

Phase 1 rule: **one active device per customer** (partial unique index).

**In scope:** device registration, key validation, integrity verification, PIN policy + hashing, biometric key
enrolment, customer activation, security notifications. **Out of scope:** login (04), new-device replacement flow
(04 reuses this module), trusted device list (Phase 2).

## 2. Use cases

| Actor | Use case |
|---|---|
| New customer | Binds first device → sets PIN (enter + confirm on device) → optionally enables biometrics → lands on home |
| Customer (later) | Enables / disables biometric login from Security settings (re-registers biometric key) |
| Customer | Changes PIN (old PIN + device signature) — security alert always sent (NOT-3) |
| Attacker | Rooted device / emulator → integrity verdict fails → `DEVICE_COMPROMISED` |
| Google / Apple | Verify integrity tokens (server-side decode) |

**Alternates**
- A1 Weak PIN (`123456`, `111111`, `121212`, DOB-derived) → `VALIDATION_FAILED` (TC-AUTH-03).
- A2 Integrity token invalid / replayed / wrong package → `403 DEVICE_COMPROMISED` (TC-SEC-06).
- A3 Customer already has an active device (re-install on same phone) → handled by new-device flow (04).
- A4 Biometrics changed on the phone → OS invalidates biometric key; app calls `DELETE …/biometric-key` and asks
  for PIN (TC-AUTH-05).
- A5 Key algorithm unsupported (old Android without EC P-256 in hardware) → accepted with `keyStorage:"software"`
  flag only if policy allows; Phase 1 policy: **reject** with `DEVICE_UNSUPPORTED`.

## 3. Life cycle

### 3.1 Device state machine

| From | Event | To | Notes |
|---|---|---|---|
| — | `POST /v1/devices` valid | `pending_pin` | key + integrity stored; one per session |
| `pending_pin` | PIN set | `active` | customer → `active`; outbox `device.bound` |
| `pending_pin` | 30 min no PIN | `abandoned` | cleanup job |
| `active` | new device activated (04) | `revoked` | tokens of the old device revoked |
| `active` | staff / customer revoke | `revoked` | Phase 1: staff only (admin) |
| `active` | integrity failure at login | `suspended` | requires re-verification |

Partial unique index: `UNIQUE (customer_id) WHERE status = 'active'`.

### 3.2 Credential (PIN) state

`not_set → set → (locked_until > now ⇒ locked) → set`. Failed attempt counting is in feature 04.

### 3.3 Sequence

```
App                               API(devices/auth)                  Google/Apple         DB                Outbox→notifications
 | keygen in Keystore/SE (P-256, non-exportable)
 | POST /v1/devices {publicKey, keyAttestation, integrityToken, platform, model, osVersion, appVersion}
 | Authorization: Bearer onboardingToken
 |------------------------------->| verify onboarding token (aud=onboarding, session kyc_decided)
 |                                | verify integrity token ------------->|
 |                                |<------------------- verdict (MEETS_DEVICE_INTEGRITY, nonce ok)
 |                                | verify key attestation chain (Android) / attestation object (iOS)
 |                                | insert device(pending_pin) ------------------------------->|
 |<-- 201 {deviceId, status:"pending_pin", pinChallenge:{nonce, expiresIn:120}}
 | user enters PIN twice (confirm on device)
 | POST /v1/auth/pin {pin, nonce}  + X-Device-Id + X-Device-Signature(+X-Timestamp,X-Nonce)
 |------------------------------->| verify signature with devices.public_key
 |                                | PIN policy check, argon2id hash
 |                                | BEGIN: credentials upsert, device active, customer active,
 |                                |        session completed, outbox device.bound + auth.pin_set ---->| push+SMS "device registered"
 |                                | COMMIT
 |                                | issue access JWT + refresh token (first session)
 |<-- 200 {accessToken, refreshToken, expiresIn:600}
 | (optional) biometric key: POST /v1/devices/{id}/biometric-key {publicKey} (signed by device key)
```

## 4. UI contract

| Screen | Endpoint | States |
|---|---|---|
| Device registration (implicit, after KYC approved) | `POST /v1/devices` | binding…, `DEVICE_COMPROMISED` blocked screen with explanation (**DI-08**), `DEVICE_UNSUPPORTED` |
| Create PIN + Confirm PIN (split from screen 05, **DI-07**) | `POST /v1/auth/pin` | weak PIN error with rule text, mismatch (client-only), success |
| Biometric opt-in (missing, **DI-08**) | `POST /v1/devices/{id}/biometric-key` | enable, skip, OS prompt failed |
| Security settings (screen 42) | `PUT /v1/auth/pin`, biometric endpoints | "Secure KeyStore binding ACTIVE" comes from `GET /v1/devices/current` (`keyStorage`, `model`, `boundAt`) |

Biometric label must be platform-neutral ("Face ID", "Fingerprint", "Face unlock") — the API returns no label; the app
detects hardware (**DI-34**).

## 5. API

Signature scheme (api.md §2): `X-Device-Signature = base64(ECDSA_P256_SHA256(privateKey,
method + "\n" + path + "\n" + sha256(body) + "\n" + X-Timestamp + "\n" + X-Nonce))`; `X-Timestamp` within ±60 s,
`X-Nonce` stored in Redis 5 min (replay → `401 INVALID_SIGNATURE`).

### 5.1 `POST /v1/devices` — bind
Auth: onboarding token (scope `device:bind`) **or**, for the new-device flow, a `deviceChangeToken` (feature 04).
Headers: `Idempotency-Key`.
```json
{
  "publicKey": "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE…",
  "keyAlgorithm": "ES256",
  "keyAttestation": ["MIIC…", "MIIB…"],
  "integrityToken": "eyJ…",
  "integrityNonce": "base64url",
  "platform": "android",
  "model": "Samsung SM-A546E",
  "osVersion": "14",
  "appVersion": "1.0.0",
  "pushToken": "ExponentPushToken[…]"
}
```
Validation: `publicKey` SPKI DER base64, P-256 only; `platform` `ios|android`; strings ≤ 128 chars; `integrityNonce`
must be one issued by `POST /v1/devices/integrity-nonce` (5 min, single use).
Response `201 { "deviceId": "…", "status": "pending_pin", "pinNonce": "…", "pinNonceExpiresIn": 120 }`.
Errors: `403 DEVICE_COMPROMISED` (`meta.reason`: `ROOTED|EMULATOR|APP_TAMPERED|INTEGRITY_UNAVAILABLE`),
`422 DEVICE_UNSUPPORTED`, `409 STATE_CONFLICT` (already bound / KYC not approved), `401 TOKEN_EXPIRED`.

### 5.2 `POST /v1/devices/integrity-nonce`
Returns `{ nonce, expiresIn: 300 }`; bound to session/customer; rate limit 10 / 10 min.

### 5.3 `POST /v1/auth/pin` — set first PIN
Auth: onboarding token + device signature. Body `{ "pin": "482913", "pinNonce": "…" }`.
PIN travels only inside TLS (pinned) and is hashed immediately; it is never logged or stored in clear.
Response `200 { accessToken, refreshToken, expiresIn: 600, customer: { id, status: "active" } }`.
Errors: `400 VALIDATION_FAILED` (`meta.fields.pin`: `SEQUENTIAL|REPEATED|COMMON|DOB_DERIVED`),
`401 INVALID_SIGNATURE`, `409 STATE_CONFLICT`.

### 5.4 `PUT /v1/auth/pin` — change PIN
Auth: access JWT + device signature + fresh re-auth (old PIN in body). Body `{ "currentPin", "newPin" }`.
Wrong `currentPin` counts toward lockout (feature 04). Success → outbox `auth.pin_changed` (mandatory security
alert, NOT-3) + all other refresh families revoked. Errors as above + `401 INVALID_CREDENTIALS`, `429 AUTH_LOCKED`.

### 5.5 `POST /v1/devices/{deviceId}/biometric-key` · `DELETE /v1/devices/{deviceId}/biometric-key`
Auth: access JWT + device signature (with the device key). Body `{ publicKey, keyAlgorithm: "ES256" }`.
Response `204`. `DELETE` invalidates the biometric key (biometrics changed / user disabled).

### 5.6 `GET /v1/devices/current`
`{ deviceId, model, platform, keyStorage: "strongbox"|"tee"|"secure_enclave", boundAt, biometricEnabled }`.

### PIN policy (AUTH-1)
Reject: all same digit; ascending/descending runs (`123456`, `987654`); repeated pairs/triples (`121212`,
`123123`); top-100 common PIN list; PIN equal to DOB in `DDMMYY`/`YYMMDD`/`MMDDYY`; last 3 PINs (on change).

## 6. Data model

```sql
CREATE TABLE devices (
  id              uuid PRIMARY KEY,
  customer_id     uuid NOT NULL,
  public_key      bytea NOT NULL,                     -- SPKI DER
  public_key_fp   char(64) NOT NULL UNIQUE,           -- sha256 fingerprint
  biometric_public_key bytea,
  key_storage     text NOT NULL CHECK (key_storage IN ('strongbox','tee','secure_enclave')),
  platform        text NOT NULL CHECK (platform IN ('ios','android')),
  model text NOT NULL, os_version text NOT NULL, app_version text NOT NULL,
  status          text NOT NULL CHECK (status IN ('pending_pin','active','suspended','revoked','abandoned')),
  integrity_verdict jsonb NOT NULL,                   -- decoded verdict, no raw token
  bound_at timestamptz, last_seen_at timestamptz, revoked_at timestamptz, revoked_reason text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX devices_one_active_per_customer ON devices (customer_id) WHERE status = 'active';
CREATE INDEX devices_customer_idx ON devices (customer_id, created_at DESC);

CREATE TABLE credentials (
  customer_id     uuid PRIMARY KEY,
  pin_hash        text NOT NULL,                      -- argon2id $argon2id$v=19$m=65536,t=3,p=1$…
  pin_history     text[] NOT NULL DEFAULT '{}',       -- last 3 hashes
  failed_attempts smallint NOT NULL DEFAULT 0,
  locked_until    timestamptz,
  pin_changed_at  timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
```
Redis: `sig:nonce:{deviceId}:{nonce}` (300 s), `integrity:nonce:{nonce}` (300 s), `pin:nonce:{deviceId}` (120 s).
Argon2id parameters: m = 64 MiB, t = 3, p = 1, 16-byte salt, plus a server-side pepper from Secrets Manager.

## 7. Module internals

```
modules/devices/
  devices.controller.ts          # POST /v1/devices, integrity-nonce, biometric-key, current
  devices.service.ts             # bind, activate, revoke (exported for auth + admin)
  devices.repository.ts
  integrity/integrity.service.ts # dispatches to PlayIntegrityVerifier / AppAttestVerifier
  integrity/key-attestation.ts   # Android cert chain to Google root, iOS attestation object
  devices.state-machine.ts
  events/device-bound.event.ts  events/device-revoked.event.ts
  jobs/abandoned-devices.processor.ts
modules/auth/
  pin/pin.controller.ts  pin.service.ts  pin-policy.ts  credentials.repository.ts
common/guards/device-signature.guard.ts   # verifies X-Device-Signature, timestamp, nonce
integrations/device-integrity/ integrity.adapter.ts (.real = Google/Apple APIs, .mock = configurable verdicts)
```
- `DeviceSignatureGuard` is applied via `@RequireDeviceSignature()` decorator on login and every money-moving or
  security-changing route.
- PIN hashing runs in a worker thread pool (`argon2` native) to keep the event loop free.
- Events: `device.bound`, `device.revoked`, `auth.pin_set`, `auth.pin_changed` → notifications (security alerts,
  non-disableable), audit.
- Config: `DEVICE_REQUIRE_HARDWARE_KEY=true`, `INTEGRITY_REQUIRED_VERDICT=MEETS_DEVICE_INTEGRITY`,
  `PIN_ARGON2_MEMORY_KIB=65536`, `SIGNATURE_WINDOW_S=60`.

## 8. Failure handling & edge cases

| Case | Behaviour |
|---|---|
| Google/Apple verification API down | Fail closed for first bind (`503`, retry); never bind without a verdict |
| Duplicate bind request (retry) | Idempotency-Key returns original `201` |
| Two binds racing for one customer | Partial unique index → second `409 STATE_CONFLICT` |
| Same public key on two customers | `public_key_fp` UNIQUE → `409` + security alert |
| App killed between bind and PIN | Device stays `pending_pin`; app resumes with `GET /v1/devices/current`; 30-min abandon |
| Clock drift on phone > 60 s | `401 INVALID_SIGNATURE` with `meta.serverTime` so the client can correct offset |
| PIN set twice | Second call `409 STATE_CONFLICT` (use change PIN) |

## 9. Observability & audit

- Never log: PIN, pin hash, signatures, integrity tokens, push tokens (masked).
- Metrics: `device_bind_total{result,platform}`, `integrity_verdict_total{verdict}`, `pin_policy_rejections_total{rule}`,
  `argon2_duration_seconds`.
- Audit: `device.bound`, `device.bind_rejected` (reason), `auth.pin_set`, `auth.pin_changed`,
  `device.biometric_enabled/disabled`.

## 10. Acceptance checklist

- [ ] Hardware-backed key registered; one active device — ONB-7
- [ ] argon2id hash; weak PINs rejected — AUTH-1, TC-AUTH-03
- [ ] Integrity verified on server — AUTH-6, TC-SEC-06
- [ ] Signature + timestamp + nonce enforced — TC-SEC-03, TC-SEC-04
- [ ] PIN change always notified — NOT-3, TC-NOT-03
- [ ] Biometric key invalidation supported — TC-AUTH-05
- [ ] Separate bind / PIN / biometric steps for corrected UI (DI-07, DI-08)

## 11. Open questions

| # | Question | Owner |
|---|---|---|
| OQ-03-1 | Allow software-backed keys on old Android 9 devices without TEE attestation? | Security |
| OQ-03-2 | RASP vendor (freeRASP vs paid) — does it provide its own server-side verdict API? | Security |
| OQ-03-3 | Is a separate "transaction PIN" needed (design says "Transaction PIN")? Current spec: single 6-digit PIN for login and confirmation | Product |
