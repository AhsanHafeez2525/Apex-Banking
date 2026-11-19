# Backend Security — 04 Login, Tokens, Session & New-Device Login

**Features:** AUTH-1…AUTH-6 · **Modules:** `auth`, `devices`, `challenges` · **Phase:** 1 (P0)
**Related:** [security.md §5](../../../security.md#5-authentication-and-session) · [backend spec](../../backend/04-login-session.md) · [api.md §2, §4](../../../api.md#2-authentication) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `POST /v1/auth/login/challenge`, `POST /v1/auth/login`, `POST /v1/auth/token/refresh`, `POST /v1/auth/logout` (+ `?all=true`), `POST /v1/challenges/{id}/otp`, new-device login (OTP + selfie re-check → bind).

| Data | Class | Storage |
|---|---|---|
| Login nonce | Security | Redis `login:nonce:{deviceId}` TTL 60 s, single use |
| Access JWT | Secret | Not stored; ES256 signed, 10 min, `kid` rotation |
| Refresh token | Secret | `refresh_tokens.token_hash` (SHA-256), `family_id`, `expires_at` (30 days idle max) |
| Session last-seen | Security | Redis `session:{familyId}` sliding TTL 5 min (server idle timeout) |
| Denylist | Security | Redis `jwt:deny:{jti}` until token expiry |
| Failed login counters | Security | `credentials.failed_attempts`, `locked_until` |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Spoofing | Credential stuffing / PIN guessing | 10^6 PIN space across many customers | T6 | API2 |
| Spoofing | SIM swap → new-device login | Attacker gets OTP, no selfie | T1 | API2 |
| Spoofing | JWT forgery | `alg: none`, HS256 with public key | T6 | API2 |
| Tampering | Refresh token theft & reuse | Stolen from backup | T10 | API2 |
| Tampering | Replay of signed login | Captured request resent | T8 | API2 |
| Info disclosure | Token in logs / URLs | Query string token | T10 | API8 |
| DoS | Lockout as a weapon | Attacker locks victim by wrong PINs | T12 | API4 |
| Elevation | Session from compromised device | Rooted device | T4 | API2 |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Device-signed login | Server nonce (CSPRNG 32 bytes) → client signs `nonce + deviceId + timestamp` → verify against `devices.public_key` (status `active`) | V2.x L3 |
| C2 | PIN path | argon2id verify; 5 wrong → `locked_until = now()+30 min`, security alert; counter reset on success | V2.2.1 |
| C3 | Biometric path | Biometric only unlocks the device key; server sees signature only (no "biometric ok" flag accepted) | V2.x |
| C4 | Integrity at login | Fresh Play Integrity / App Attest assertion per login; fail → 403 `DEVICE_COMPROMISED` | MASVS-R |
| C5 | JWT | ES256, `iss`, `aud=mobile`, `sub`, `did` (device), `jti`, `exp` 10 min; reject `alg` ≠ ES256; JWKS with `kid`; clock skew ≤ 30 s | V3.5 |
| C6 | Refresh rotation | Each refresh issues new token, old marked used; reuse of used token → revoke whole `family_id` + security alert | V3.3 |
| C7 | Idle timeout | Server sliding TTL 5 min; expired → 401 `SESSION_IDLE` even with valid JWT | V3.3.2 |
| C8 | Logout | Revoke family; `?all=true` revokes all families of customer; access JWT `jti` denylisted | V3.3.1 |
| C9 | New device | 428 `CHALLENGE_REQUIRED` (OTP) + selfie match vs KYC photo → bind → old device revoked → 24 h cooling-off (`limits` override PKR 25,000 per tx, configurable) | V2.x |
| C10 | Replay | `X-Timestamp` ±60 s + `X-Nonce` stored 5 min | V3.x |
| C11 | Rate limits | 5 login attempts / 30 min / customer; 30 / 10 min / IP; challenge creation 10 / hour / device | V11.1 |
| C12 | Enumeration | Unknown device / customer → same `401 INVALID_CREDENTIALS` shape and similar latency | V2.2 |
| C13 | Lockout abuse | Lock is per customer+device; notify; support unlock via back-office with maker-checker | V2.2 |
| C14 | Logging | Never log tokens, nonce signatures, PIN; log `familyId` hash and device ID | V7.1 |
| C15 | Audit | `auth.login_succeeded`, `auth.login_failed`, `auth.locked`, `auth.refresh_reuse_detected`, `auth.logout_all`, `device.new_device_login` | V7.2 |
| C16 | Guards order | `JwtGuard` → `DeviceGuard` (device active, matches `did`) → `SessionIdleGuard` → `RolesGuard`/`DeviceSignatureGuard` on sensitive routes | — |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-AUTH-01 | `alg: none` JWT | Craft unsigned token | 401 | P0 | TC-SEC-02 |
| TC-SEC-BE-AUTH-02 | HS256 confusion | Sign with public key as HMAC secret | 401 | P0 | TC-SEC-02 |
| TC-SEC-BE-AUTH-03 | Modified `sub` | Change sub, keep signature | 401 | P0 | TC-SEC-02 |
| TC-SEC-BE-AUTH-04 | Expired token | Token at 10 min + 31 s | 401 `TOKEN_EXPIRED` | P0 | TC-AUTH-06 |
| TC-SEC-BE-AUTH-05 | Refresh reuse | Refresh twice with same token | 2nd → 401; family revoked; alert | P0 | TC-AUTH-07 |
| TC-SEC-BE-AUTH-06 | Parallel refresh race | 2 concurrent refreshes | Exactly one succeeds; no double family | P0 | — |
| TC-SEC-BE-AUTH-07 | Login nonce replay | Reuse signed nonce | 401 | P0 | TC-SEC-04 |
| TC-SEC-BE-AUTH-08 | Signature from other device key | Sign with device B key, send device A ID | 401 `INVALID_SIGNATURE` | P0 | TC-SEC-03 |
| TC-SEC-BE-AUTH-09 | PIN lockout | 5 wrong PINs | Locked 30 min; 6th with right PIN rejected; alert sent | P0 | TC-AUTH-02 |
| TC-SEC-BE-AUTH-10 | Distributed PIN guessing | k6: 1 IP, 100 customers, 4 PINs each | IP limit triggers 429; WAF alert | P0 | TC-SEC-12 |
| TC-SEC-BE-AUTH-11 | Enumeration | Login with unknown vs known device | Same response & timing ±20 ms | P1 | TC-SEC-13 |
| TC-SEC-BE-AUTH-12 | Idle timeout server-side | Valid JWT, no calls for 5 min 1 s | 401 `SESSION_IDLE` | P0 | TC-AUTH-08 |
| TC-SEC-BE-AUTH-13 | Logout all | Logout all from device A | Device B refresh fails; access JWT denied | P1 | TC-AUTH-10 |
| TC-SEC-BE-AUTH-14 | New device without selfie | Complete OTP only, call bind | 403/428; not bound | P0 | TC-AUTH-09 |
| TC-SEC-BE-AUTH-15 | Cooling-off enforced | New device, transfer PKR 25,001 within 24 h | 422 `LIMIT_EXCEEDED` (cooling-off) | P0 | TC-AUTH-09 |
| TC-SEC-BE-AUTH-16 | Revoked device token | Call API with JWT whose `did` is revoked | 401 within 1 call | P0 | — |
| TC-SEC-BE-AUTH-17 | Compromised device | Integrity verdict fails at login | 403 `DEVICE_COMPROMISED` | P0 | TC-SEC-06 |
| TC-SEC-BE-AUTH-18 | Token in URL | `GET /v1/accounts?access_token=…` | Ignored → 401 | P1 | — |
| TC-SEC-BE-AUTH-19 | Tokens in logs | grep for `eyJ` and refresh prefix | None | P0 | TC-SEC-09 |
| TC-SEC-BE-AUTH-20 | Refresh after expiry | Refresh token past `expires_at` | 401 | P1 | — |
| TC-SEC-BE-AUTH-21 | Redis down | Stop Redis, attempt login | Fails closed (503), no token issued | P0 | TC-RES-03 |

## 5. Monitoring & detection

- Alerts: lockouts per hour, refresh-reuse events (each is SEV3 security event), login failures by IP/ASN, new-device logins followed by a new beneficiary + transfer (fraud rule).
- Kill switches: **revoke all sessions**, **disable new-device login**, **freeze a customer**.

## 6. Release checklist

- [ ] JWKS rotation tested; old `kid` accepted only until expiry
- [ ] Refresh family reuse detection proven by integration test
- [ ] Server idle timeout enforced independently of client
- [ ] New-device cooling-off limit configured in `limit_rules`
