# Backend Security — 01 Onboarding: Mobile Number + OTP

**Feature:** ONB-1 · **Module:** `auth` (onboarding OTP sub-flow) + `integrations/sms` · **Phase:** 1 (P0)
**Related:** [security.md](../../../security.md) · [backend spec](../../backend/01-onboarding-otp.md) · [api.md §5](../../../api.md#5-rate-limits-initial) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `POST /v1/onboarding/otp`, `POST /v1/onboarding/otp/verify`. Worker: `sms.send` BullMQ queue (OTP priority).

| Data | Class | Storage | Notes |
|---|---|---|---|
| Phone number (E.164) | PII | `phone_enc` (KMS envelope) + `phone_hash` (HMAC-SHA256, pepper in Secrets Manager) | Lookup by hash only |
| OTP code | Secret | Redis `otp:{phoneHash}` = argon2id/HMAC hash, TTL 120 s | Plain code exists only in memory and in the SMS job payload (job payload encrypted, removed on completion) |
| OTP attempt / lock counters | Security state | Redis `otp:attempts:{phoneHash}` (TTL 120 s), `otp:lock:{phoneHash}` (TTL 900 s) | |
| Resend counter | Security state | Redis `otp:sends:{phoneHash}` (TTL 3600 s), `otp:sends:ip:{ip}` (TTL 3600 s) | |
| `onboardingToken` | Secret | Signed JWT (aud=`onboarding`, 15 min) — `jti` stored in Redis for single use per step | Never logged |
| Consent record (ToS, NADRA authorisation) | Compliance | `onboarding_sessions.consents` JSONB with version + timestamp | Separate consents (design DI-04) |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Spoofing | OTP brute force | Script tries 000000–999999 | T6 | API2 Broken Authentication |
| Spoofing | SIM swap to receive OTP | Attacker ports victim's number | T1 | API2 |
| Info disclosure | Account enumeration | "Number already registered" vs "OTP sent" responses / timing | T6 | API2, API3 |
| DoS / cost | SMS pumping (toll fraud) | Bots request OTP to premium ranges | T6, T12 | API4 Unrestricted Resource Consumption, API6 Unrestricted Access to Sensitive Business Flows |
| Tampering | Token reuse | Replay `onboardingToken` to start a second KYC case | T8 | API2 |
| Info disclosure | OTP leaks in logs / queues / Sentry | `logger.info(req.body)` | T10 | API8 Security Misconfiguration |
| Repudiation | Disputed consent | User claims they never authorised NADRA check | — | — |
| Elevation | Mass assignment | Body `{ phone, verified: true }` | T6 | API3 BOPLA |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Strict DTO | `class-validator` + `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`; phone matches `^\+923\d{9}$` (PK mobile) | V5.1.3 |
| C2 | OTP generation | `crypto.randomInt(0, 1_000_000)` zero-padded to 6 digits; never `Math.random` | V2.7.1, V6.3.1 |
| C3 | OTP storage | Store only HMAC(otp, server key) in Redis, TTL 120 s; delete on success | V2.7.2 |
| C4 | Attempt limits | 3 wrong codes → `otp:lock` 15 min; 4th attempt rejected even with the right code | V2.2.1 |
| C5 | Send limits | 3 sends/hour/phone, 20/hour/IP, resend allowed after 60 s (api.md §5) → `429 RATE_LIMITED` + `Retry-After` | V2.2.1, V11.1.4 |
| C6 | Timing-safe compare | `crypto.timingSafeEqual` on hash buffers | V2.7.3 |
| C7 | Enumeration-safe | Same `202 { "status": "sent", "resendAfterSec": 60 }` for new and existing numbers; existing customers are told *after* OTP verify (login/device-change path) | V2.2.x, V3.x |
| C8 | Token | `onboardingToken` signed with asymmetric key (`kid`), `aud=onboarding`, 15 min, bound to `phoneHash` + device install ID; single-use `jti` per state transition | V3.5.2 |
| C9 | Bot protection | WAF bot rules + (optional) Play Integrity / App Attest token on `POST /otp`; block non-PK prefixes; anomaly alert on send-rate per prefix | V11.1.x |
| C10 | SMS queue | OTP queue priority > alerts; job payload encrypted; `removeOnComplete: true`; dead-letter has no plain OTP | V8.3.x |
| C11 | Masking logger | Mask `phone` (show last 3), never log `otp`, `code`, `onboardingToken` | V7.1.1 |
| C12 | Audit | `audit_logs`: `onboarding.otp_requested`, `onboarding.otp_verified`, `onboarding.otp_locked`, consent versions | V7.2.x |
| C13 | SIM-swap signal | If telco SIM-change API is available, flag recent SIM change → force manual review later in KYC | — |
| C14 | Errors | RFC 9457, codes `OTP_INVALID`, `OTP_EXPIRED`, `OTP_LOCKED`, `RATE_LIMITED`; no counters revealing remaining tries beyond what UX needs | V7.4.1 |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-OTP-01 | Brute force OTP | supertest: request OTP, submit 3 wrong codes, then the correct one | 3rd wrong → `OTP_LOCKED`; correct code rejected for 15 min | P0 | TC-SEC-12 |
| TC-SEC-BE-OTP-02 | Parallel brute force | k6: 50 concurrent verify requests with different codes | At most 3 evaluated (atomic Redis `INCR`), rest `OTP_LOCKED` | P0 | TC-SEC-12 |
| TC-SEC-BE-OTP-03 | Expired OTP | Freeze clock, verify at 121 s | `OTP_EXPIRED` | P0 | — |
| TC-SEC-BE-OTP-04 | Resend flooding per phone | 4 sends in an hour | 4th → 429 + `Retry-After` | P0 | TC-SEC-12 |
| TC-SEC-BE-OTP-05 | Resend flooding per IP | 21 sends to different numbers from one IP | 21st → 429 | P0 | TC-SEC-12 |
| TC-SEC-BE-OTP-06 | Enumeration by response | curl with registered vs unregistered number | Identical status, body shape and headers | P1 | TC-SEC-13 |
| TC-SEC-BE-OTP-07 | Enumeration by timing | 200 requests each, compare p50/p95 | Difference < 20 ms (SMS enqueue is async for both) | P1 | TC-SEC-13 |
| TC-SEC-BE-OTP-08 | OTP in storage | After send, `redis-cli GET otp:*` | Only a hash; no 6-digit plain value | P0 | TC-SEC-08 |
| TC-SEC-BE-OTP-09 | OTP in logs | Run flow, grep API/worker logs + Sentry for the code and phone | Not present; phone masked | P0 | TC-SEC-09 |
| TC-SEC-BE-OTP-10 | Mass assignment | Body `{ phone, verified: true, customerId }` | 400 `VALIDATION_FAILED` (unknown fields) | P0 | TC-SEC-11 |
| TC-SEC-BE-OTP-11 | Injection | Phone = `' OR 1=1--`, `{"$gt":""}`, `<script>` | 400; no 500 | P0 | TC-SEC-10 |
| TC-SEC-BE-OTP-12 | Non-PK / premium numbers | Phone `+44…`, `+92 900…` | 400; no SMS job created | P1 | — |
| TC-SEC-BE-OTP-13 | Token replay | Use one `onboardingToken` to create two KYC cases | Second → 409 `STATE_CONFLICT` | P0 | TC-SEC-04 |
| TC-SEC-BE-OTP-14 | Token audience confusion | Send `onboardingToken` as `Authorization` to `/v1/accounts` | 401 | P0 | TC-SEC-02 |
| TC-SEC-BE-OTP-15 | Token tampering | Change `sub`/phone claim, `alg: none` | 401 | P0 | TC-SEC-02 |
| TC-SEC-BE-OTP-16 | Error leakage | Kill Redis during verify | 503 problem+json, no stack/hostnames; fail closed (no token issued) | P0 | TC-SEC-17 |
| TC-SEC-BE-OTP-17 | Lock bypass by phone format | Lock `+923001234567`, retry as `03001234567` / with spaces | Normalised to same hash → still locked | P0 | — |
| TC-SEC-BE-OTP-18 | Consent tampering | Verify without consent flags | 400; no session progression | P1 | — |
| TC-SEC-BE-OTP-19 | DAST | ZAP active scan on onboarding endpoints | No high/critical | P0 | TC-SEC-19 |

## 5. Monitoring & detection

- Metrics: OTP sends/min per prefix and per IP, verify failure ratio, lock count. Alert when sends > 3× baseline in 10 min (SMS pumping) or failure ratio > 60%.
- SMS cost anomaly alert from the gateway billing feed.
- Kill switch (maker-checker): **pause new sign-ups** (returns `503 FEATURE_DISABLED` problem+json), restrict to allowlisted prefixes.

## 6. Release checklist

- [ ] OTP never stored or logged in clear (Redis, DB, logs, queue, Sentry)
- [ ] Rate limits configured per phone and IP and tested
- [ ] Enumeration-safe responses verified
- [ ] `onboardingToken` audience-restricted and single-use
- [ ] WAF bot rules active on `/v1/onboarding/*`
