# Backend Security — 03 Device Binding & PIN Setup

**Features:** ONB-7, AUTH-1, AUTH-6 · **Modules:** `devices`, `auth` (credentials) · **Phase:** 1 (P0)
**Related:** [security.md §5](../../../security.md#5-authentication-and-session) · [backend spec](../../backend/03-device-binding-pin-setup.md) · [api.md §2](../../../api.md#2-authentication) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `POST /v1/devices` (bind), `POST /v1/auth/pin` (set PIN), PIN change (`PUT /v1/auth/pin`).

| Data | Class | Storage |
|---|---|---|
| Device public key (P-256 / Ed25519) | Security | `devices.public_key` |
| Device model, platform, OS | Low PII | `devices` |
| Integrity token (Play Integrity / App Attest) | Secret (transient) | Verified, never stored raw; verdict stored in `devices.integrity_verdict` |
| PIN | Secret | `credentials.pin_hash` argon2id (m=64 MiB, t=3, p=1) + per-user salt + server pepper |
| Failed attempts / lock | Security | `credentials.failed_attempts`, `locked_until` |

Only one `active` device per customer (partial unique index `devices (customer_id) WHERE status='active'`).

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Spoofing | Bind attacker device with stolen onboarding token | Token replayed from another phone | T1 | API2 |
| Spoofing | Emulator / rooted device binding | Frida on rooted phone | T4 | API2 |
| Tampering | Weak or reused key | Client sends RSA-512 or known test key | T4 | API8 |
| Tampering | PIN set without device signature | Direct API call | T6 | API2 |
| Info disclosure | PIN hash leak + offline cracking | DB dump; only 10^6 PINs | T10 | API8 |
| Info disclosure | PIN in logs / request dumps | Body logging | T10 | API8 |
| Elevation | Two active devices | Race on bind | T1 | API6 |
| Repudiation | Silent device swap | No notification | T1 | — |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Bind auth | Requires valid `onboardingToken` (post-KYC approval) **or** a completed new-device challenge (OTP + selfie); token `jti` consumed | V3.5 |
| C2 | Key validation | Accept only EC P-256 (SPKI DER) or Ed25519; reject duplicates across customers; proof of possession: client signs server nonce returned by `POST /v1/devices/nonce` | V6.2, V2.x |
| C3 | Integrity | Verify Play Integrity verdict (`MEETS_DEVICE_INTEGRITY`, package name, cert digest, nonce) / App Attest attestation server-side; failed → `403 DEVICE_COMPROMISED` | MASVS-R, V1.x |
| C4 | One active device | Transaction: revoke previous (`status=revoked`, revoke refresh families), insert new; partial unique index guarantees one | V3.3 |
| C5 | PIN policy | 6 digits; reject sequences (123456, 654321), repeats (111111), DOB-derived (DDMMYY from KYC) | V2.1 |
| C6 | PIN storage | argon2id + pepper (Secrets Manager); verify with library's constant-time compare | V2.4.1 |
| C7 | PIN set/change | Requires `X-Device-Signature` + timestamp/nonce; change also requires current PIN; `credentials` update in transaction with outbox `security.pin_changed` | V2.5 |
| C8 | Replay | Nonce stored in Redis 5 min, ±60 s timestamp window | V3.x |
| C9 | Rate limits | Bind: 5/hour/customer; PIN change: 3/day | V11.1 |
| C10 | Notifications | `device.bound`, `pin.changed` → mandatory push + SMS security alert (NOT-3) | — |
| C11 | Logging | Never log `pin`, `currentPin`, `integrityToken`, signature; public key fingerprint only | V7.1 |
| C12 | Audit | `device.bound`, `device.revoked`, `pin.set`, `pin.changed`, `device.integrity_failed` | V7.2 |
| C13 | DTO | Whitelist; `pin` is a string of exactly 6 digits — never numeric (leading zeros) | V5.1 |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-PIN-01 | Bind without token | `POST /v1/devices` without auth | 401 | P0 | TC-SEC-02 |
| TC-SEC-BE-PIN-02 | Token replay on 2nd device | Bind twice with same onboarding token | 2nd → 409/401 | P0 | TC-SEC-04 |
| TC-SEC-BE-PIN-03 | Failed integrity | Mock Play Integrity `NO_INTEGRITY` | 403 `DEVICE_COMPROMISED`; audit row | P0 | TC-SEC-06 |
| TC-SEC-BE-PIN-04 | Integrity nonce mismatch | Replay old valid integrity token | 403 | P0 | TC-SEC-06 |
| TC-SEC-BE-PIN-05 | Weak key type | Send RSA-1024 / malformed SPKI | 400 | P1 | — |
| TC-SEC-BE-PIN-06 | No proof of possession | Public key without signed nonce | 400/401 | P0 | TC-SEC-03 |
| TC-SEC-BE-PIN-07 | Race two binds | 2 parallel binds for one customer | Exactly one active device | P0 | — |
| TC-SEC-BE-PIN-08 | Weak PINs | 123456, 111111, 654321, DOB | `VALIDATION_FAILED` | P0 | TC-AUTH-03 |
| TC-SEC-BE-PIN-09 | PIN without signature | `POST /auth/pin` w/o `X-Device-Signature` | 401 `INVALID_SIGNATURE` | P0 | TC-SEC-03 |
| TC-SEC-BE-PIN-10 | Signature replay | Resend same signed request after 61 s / same nonce | Rejected | P0 | TC-SEC-04 |
| TC-SEC-BE-PIN-11 | PIN hash format | `SELECT pin_hash` | `$argon2id$v=19$m=65536,t=3,p=1$…` | P0 | — |
| TC-SEC-BE-PIN-12 | PIN in logs | grep logs for test PIN | Absent | P0 | TC-SEC-09 |
| TC-SEC-BE-PIN-13 | Change PIN without current PIN | Body `{ newPin }` only | 400 | P0 | — |
| TC-SEC-BE-PIN-14 | Security alert mandatory | Change PIN | Push + SMS sent; cannot be disabled | P0 | TC-NOT-03 |
| TC-SEC-BE-PIN-15 | Old device revoked | Bind new device, call API with old device tokens | 401 | P0 | TC-AUTH-09 |
| TC-SEC-BE-PIN-16 | Numeric coercion | `pin: 12345` (number) / `"012345 "` | 400 | P1 | TC-SEC-11 |
| TC-SEC-BE-PIN-17 | Mass assignment | `{ publicKey, status: "active", customerId: other }` | 400 | P0 | TC-SEC-11 |

## 5. Monitoring & detection

- Alerts: integrity failures per hour, binds per customer per day > 2, PIN changes followed by transfer within 10 min (fraud rule input).
- Kill switch: **disable new-device login/binding** (security.md §12).

## 6. Release checklist

- [ ] Integrity verification live with production cert digests / App Attest team ID
- [ ] Pepper in Secrets Manager, rotation plan documented
- [ ] Partial unique index on active device migrated
- [ ] Security alerts for bind and PIN change wired and non-optional
