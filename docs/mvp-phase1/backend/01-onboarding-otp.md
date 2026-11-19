# Backend 01 — Onboarding: Mobile Number + OTP

**Status:** Draft · **Phase:** 1 (MVP, P0) · **Requirement IDs:** ONB-1 (plus the OTP part of AUTH-5)
**Owning module:** `auth` (OTP sub-domain `onboarding`) · **Related:** [requirements](../../requirements.md#11-onboarding--kyc) ·
[api](../../api.md#onboarding--auth) · [database](../../database.md) · [integrations](../../integrations.md#27-messagingadapter) ·
[design issues](../design-issues.md)

---

## 1. What

The first step of every new customer journey: the user enters a Pakistani mobile number, the backend sends a
6-digit one-time password (OTP) by SMS, and after successful verification issues a short-lived **onboarding token**.
That token is the only credential that unlocks KYC (feature 02) and device binding / PIN set (feature 03).

The same OTP engine is reused for:
- the **new-device login** OTP (feature 04, AUTH-5), purpose `device_change`;
- the **step-up challenge** OTP on transfers above threshold (feature 08 / `challenges` module), purpose `step_up`.

**In scope:** OTP generation, hashing, delivery queue, verification, attempt counters, lockout, resend limits,
onboarding session + token, duplicate-number handling, enumeration-safe responses.
**Out of scope:** KYC (02), device keys (03), login (04).

| Rule (ONB-1) | Value |
|---|---|
| OTP length | 6 digits, cryptographically random (`crypto.randomInt`) |
| Validity | 120 s |
| Wrong attempts | max 3 per OTP, then 15-min lockout for that phone |
| Resend | allowed after 60 s, max 3 sends per hour per phone |
| IP limit | 20 sends / hour / IP |
| Storage | only `HMAC-SHA256(otp, pepper + challengeId)` in Redis — never the OTP in clear |

## 2. Use cases

| Actor | Use case |
|---|---|
| New customer | Enters number → receives SMS → enters OTP → gets onboarding token |
| New customer | Requests a resend after 60 s (UI shows countdown — screen 03) |
| Existing customer | Enters a number already registered → receives the same generic response; after OTP is verified the API tells the app to go to login / device change (TC-ONB-11) |
| Attacker | Brute-forces OTP → locked after 3 wrong attempts; floods SMS → rate-limited per phone and IP |
| Worker (`sms` queue) | Delivers OTP SMS with priority over transaction alerts, fails over to the secondary provider |
| SMS provider | Returns delivery receipt (DLR) via webhook (optional in Phase 1) |

**Main flow:** `POST /v1/onboarding/otp` → SMS → `POST /v1/onboarding/otp/verify` → `onboardingToken`.

**Alternate flows**
- A1 Expired OTP → `OTP_EXPIRED`; user requests resend.
- A2 Wrong OTP → `OTP_INVALID` with `meta.attemptsRemaining`; 3rd failure → `OTP_LOCKED` + `Retry-After`.
- A3 Resend too early → `RATE_LIMITED`, `Retry-After = remaining seconds of the 60-s window`.
- A4 4th send within an hour → `RATE_LIMITED` (TC-ONB-04).
- A5 SMS provider down → job retried, failover provider; API still answers `202` (send is async).
- A6 Number belongs to a customer with an active account → after verify, response has `next: "login"` (no new onboarding).

## 3. Life cycle

### 3.1 OTP challenge state machine (Redis)

```
          send                verify ok
 (none) ───────► issued ───────────────► verified ──► (deleted)
                   │  ▲ resend (new code,      
                   │  │  same session)          
                   │  └──────┘                 
                   │ 3 wrong attempts          
                   ├──────────────► locked (15 min) ──► (expired)
                   │ 120 s
                   └──────────────► expired
```

| From | Event | To | Notes |
|---|---|---|---|
| — | `send` | `issued` | New OTP hash + attempt counter = 0 |
| `issued` | `resend` (≥ 60 s) | `issued` | Old hash replaced; counters for hourly sends incremented |
| `issued` | `verify` correct | `verified` | Hash deleted immediately (single use) |
| `issued` | `verify` wrong (< 3) | `issued` | `attempts++` |
| `issued` | 3rd wrong | `locked` | Lock key with 15-min TTL; any code rejected, even correct (TC-ONB-03) |
| `issued` | TTL 120 s | `expired` | Redis expiry |

### 3.2 Onboarding session state (PostgreSQL `onboarding_sessions.status`)

`phone_verified → kyc_started → kyc_decided → device_bound → completed` (later states owned by features 02/03;
this module only creates the row and sets `phone_verified`). Sessions expire after 24 h if not completed (`expired`).

### 3.3 Sequence

```
App                        API (auth/onboarding)            Redis              Postgres          Worker(sms)     SMS GW
 | POST /v1/onboarding/otp {phone}
 |------------------------->| validate E.164 +92 3XX
 |                          | rate-limit (phone, ip) -------->| INCR/EXPIRE
 |                          | lock? ------------------------->| GET otp:lock:{h}
 |                          | gen otp, hash ----------------->| SET otp:{h} EX 120
 |                          | enqueue sms job (priority 1) ------------------------------------->|
 |<-- 202 {challengeId, expiresIn:120, resendAfter:60}
 |                          |                                                     send --------->| SMS
 | POST /v1/onboarding/otp/verify {challengeId, phone, code}
 |------------------------->| GET + constant-time compare --->|
 |                          | DEL otp key ------------------->|
 |                          | upsert onboarding_session --------------------->| status=phone_verified
 |                          | lookup customers.phone_hash ------------------->|
 |                          | sign onboardingToken (JWT, 30 min, aud=onboarding)
 |<-- 200 {onboardingToken, next:"kyc"|"login"}
```

## 4. UI contract

| Screen (design) | Consumes | States the UI must render |
|---|---|---|
| 02 Enter mobile number | `POST /v1/onboarding/otp` | sending, `202` success, `VALIDATION_FAILED` (bad prefix), `RATE_LIMITED` with countdown |
| 03 Verify OTP | `/otp/verify`, `/otp` (resend) | 6-digit entry (**DI-02**: design shows 4 boxes), expiry timer from `expiresIn`, resend countdown from `resendAfter`, attempts remaining, locked with `Retry-After` |

- Consent (**DI-04**): the request carries `consents[]` (terms version, NADRA verification authorisation) captured as
  separate, unticked checkboxes; the backend stores them with timestamp + version.
- Wording about "SIM binding" (**DI-05**) is a UI copy fix; the backend binds a device key (feature 03), not a SIM.
- Step indicator (**DI-01**) is client-side; the API returns `next` so the app knows the following step.

## 5. API

Common: `X-Request-Id` accepted/returned; body limit 4 KB; unknown fields rejected (`forbidNonWhitelisted`).
These endpoints are unauthenticated but protected by WAF bot rules + rate limits.

### 5.1 `POST /v1/onboarding/otp`

Request DTO `SendOtpDto`:
```json
{
  "phone": "+923001234567",
  "purpose": "onboarding",
  "consents": [
    { "type": "terms", "version": "2026-11" },
    { "type": "nadra_verification", "version": "2026-11" }
  ],
  "challengeId": null
}
```
| Field | Validation |
|---|---|
| `phone` | required; normalised to E.164; regex `^\+923[0-9]{9}$` (PK mobile) |
| `purpose` | enum `onboarding` (other purposes only via internal service calls) |
| `consents` | required for `onboarding`; both types present; `version` must equal current published version |
| `challengeId` | optional UUID; when present = resend for that challenge |

Response `202 Accepted`:
```json
{ "challengeId": "0193f1c2-…", "expiresIn": 120, "resendAfter": 60, "codeLength": 6 }
```
The response is **identical** whether or not the number is registered (TC-SEC-13), and timing is padded to a
constant floor (≈ 250 ms).

Errors: `400 VALIDATION_FAILED` · `429 RATE_LIMITED` (`Retry-After`) · `423`-style lock returned as
`429 OTP_LOCKED` with `Retry-After` (we keep 429 so clients use one back-off path).

### 5.2 `POST /v1/onboarding/otp/verify`

Request `VerifyOtpDto`: `{ "challengeId": "uuid", "phone": "+923001234567", "code": "582913" }`
(`code` regex `^[0-9]{6}$`).

Response `200`:
```json
{
  "onboardingToken": "eyJ…",
  "expiresIn": 1800,
  "next": "kyc",
  "onboardingSessionId": "0193f1c5-…"
}
```
`next` values: `kyc` (new customer), `resume_kyc` (session exists with an open KYC case), `login` (existing active
customer → app goes to login / new-device flow; no new onboarding allowed — TC-ONB-11).

Errors: `400 VALIDATION_FAILED` · `422 OTP_INVALID` (`meta.attemptsRemaining`) · `422 OTP_EXPIRED` ·
`429 OTP_LOCKED` (`Retry-After`) · `404 NOT_FOUND` (unknown challengeId — same shape as expired to avoid probing).

### 5.3 Onboarding token

JWT (ES256, `kid` rotation), claims: `sub = onboardingSessionId`, `aud = "onboarding"`, `phone_hash`, `scope =
["kyc","device:bind","pin:set"]`, `exp = 30 min`. Guard `OnboardingTokenGuard` accepts it **only** on
`/v1/onboarding/*`, `/v1/devices`, `/v1/auth/pin`. It is never accepted by `JwtAuthGuard` (access tokens).

### 5.4 Rate limits

| Key | Limit |
|---|---|
| sends per phone | 3 / hour (sliding window) + 60 s minimum gap |
| sends per IP | 20 / hour |
| verify per challenge | 3 wrong → lock 15 min |
| verify per IP | 60 / hour |

## 6. Data model

### 6.1 Redis

| Key | Value | TTL |
|---|---|---|
| `otp:{challengeId}` | `{ phoneHash, purpose, codeHmac, attempts, createdAt }` (hash) | 120 s |
| `otp:lock:{phoneHash}:{purpose}` | `1` | 900 s |
| `otp:sends:{phoneHash}` | sorted set of send timestamps | 3600 s |
| `otp:last:{phoneHash}` | timestamp of last send | 60 s |
| `rl:otp:ip:{ip}` | counter | 3600 s |

`phoneHash = HMAC-SHA256(normalisedPhone, PII_HASH_KEY)` — same function used for `customers.phone_hash`.

### 6.2 PostgreSQL

```sql
CREATE TABLE onboarding_sessions (
  id              uuid PRIMARY KEY,                 -- UUIDv7
  phone_enc       bytea NOT NULL,                   -- KMS envelope
  phone_hash      bytea NOT NULL,
  status          text NOT NULL CHECK (status IN
                  ('phone_verified','kyc_started','kyc_decided','device_bound','completed','expired')),
  customer_id     uuid,                             -- set when account opened (feature 02)
  consents        jsonb NOT NULL,                   -- [{type, version, acceptedAt, ip}]
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz NOT NULL
);
CREATE INDEX onboarding_sessions_phone_idx ON onboarding_sessions (phone_hash, created_at DESC);
CREATE INDEX onboarding_sessions_open_idx ON onboarding_sessions (expires_at)
  WHERE status NOT IN ('completed','expired');
```
OTP codes are **never** written to Postgres.

## 7. Module internals

```
src/apps/api/src/modules/auth/
  onboarding/
    onboarding.controller.ts      # POST /v1/onboarding/otp, /otp/verify
    otp.service.ts                # issue, resend, verify; purpose-agnostic (reused by challenges, devices)
    otp.store.ts                  # Redis access (Lua script for atomic verify+attempts)
    onboarding-session.repository.ts
    onboarding-token.service.ts   # sign/verify JWT (aud=onboarding)
    dto/send-otp.dto.ts  dto/verify-otp.dto.ts
    guards/onboarding-token.guard.ts
  jobs/                           # (sms jobs live in notifications module queue)
```
- `OtpService.issue({ phone, purpose })` and `OtpService.verify({ challengeId, code })` are exported for
  `challenges` (step-up) and `devices` (new device) modules — modules call the service, not Redis keys.
- Verification uses a **Lua script** so "read attempts, compare, increment or delete" is atomic (no race between
  two parallel verify calls).
- Compare with `crypto.timingSafeEqual`.
- SMS: `MessagingAdapter` (token `MESSAGING_ADAPTER`) via the `notifications` BullMQ queue `sms-otp`
  (priority 1, attempts 3, backoff 2 s exponential, then failover provider, then DLQ). Template `otp_v1`:
  "Your <Brand> code is {code}. It expires in 2 minutes. Never share it." — message body never logged.
- Mock adapter (`messaging.mock.ts`): in `local`/`ci`, writes the code to an in-memory test sink readable only via
  a test-only endpoint compiled out of production builds; fixed code `000000` is **not** used (tests read the sink).
- Events (outbox): `onboarding.phone_verified` `{ onboardingSessionId }` → audit.
- Config (`config/otp.ts`, zod): `OTP_TTL_S=120`, `OTP_MAX_ATTEMPTS=3`, `OTP_LOCK_S=900`,
  `OTP_RESEND_GAP_S=60`, `OTP_MAX_SENDS_PER_HOUR=3`, `ONBOARDING_TOKEN_TTL_S=1800`.

## 8. Failure handling & edge cases

| Case | Behaviour |
|---|---|
| Redis unavailable | Fail closed: `503 UPSTREAM_UNAVAILABLE`; never issue OTP without the ability to rate-limit |
| SMS gateway timeout | Job retries → failover provider; API already returned `202`; user can resend after 60 s |
| Both providers down | DLQ + alert `otp_delivery_failure_rate > 5%`; in-app banner via remote config |
| Parallel verify requests | Lua script → exactly one succeeds; others see `NOT_FOUND`/`OTP_INVALID` |
| Correct code after lock | Rejected `OTP_LOCKED` (TC-ONB-03) |
| Number change mid-flow | New challenge; previous challenge stays until TTL |
| Non-PK number | `VALIDATION_FAILED` (overseas onboarding is Phase 2) |
| Clock skew | Server clock only; client timer is cosmetic (uses `expiresIn`) |
| Replay of onboarding token after completion | Session `completed` → guard rejects (`401 TOKEN_EXPIRED`) |

## 9. Observability & audit

- Logs: phone shown as `+92300*****67`; code, hash and token never logged (masking logger rule 7).
- Metrics: `otp_sent_total{purpose,provider}`, `otp_verify_total{result}`, `otp_lockouts_total`,
  `otp_delivery_latency_seconds`, `onboarding_funnel{step}`.
- Alerts: delivery failure rate > 5 % / 5 min; lockouts spike (possible attack) > 3× baseline.
- Audit (`audit_logs`, actor_type `anonymous`, target `onboarding_session`): `onboarding.otp_sent`,
  `onboarding.otp_verified`, `onboarding.otp_locked`, with ip + user agent, no code.

## 10. Acceptance checklist

- [ ] 6-digit OTP, 120 s TTL, only hash stored — TC-ONB-01, TC-ONB-02
- [ ] 3 wrong → 15-min lock, correct code rejected while locked — TC-ONB-03
- [ ] Resend ≥ 60 s, max 3/h, `Retry-After` set — TC-ONB-04, TC-SEC-12
- [ ] Same response shape and timing for registered/unregistered numbers — TC-SEC-13
- [ ] Existing customer directed to login — TC-ONB-11
- [ ] No OTP/phone in logs — TC-SEC-09
- [ ] Unknown fields rejected — TC-SEC-11
- [ ] Consents stored with version and timestamp (DI-04)

## 11. Open questions

| # | Question | Owner |
|---|---|---|
| OQ-01-1 | Android SMS Retriever hash in the SMS template — confirm app signing hash per build flavour | Mobile |
| OQ-01-2 | Does the partner bank require its own SMS sender ID / gateway (E3)? | Partner / Compliance |
| OQ-01-3 | SIM-change signal from telcos available to block OTP after recent SIM swap (threat T1)? | Business |
