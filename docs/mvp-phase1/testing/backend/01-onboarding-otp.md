# Backend Test Plan — 01 Onboarding: Mobile Number + OTP

**Module:** `auth` (onboarding sub-flow) · **Spec:** [../../backend/01-onboarding-otp.md](../../backend/01-onboarding-otp.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered here |
|---|---|
| [ONB-1](../../../requirements.md#11-onboarding--kyc) | OTP 6 digits, 120 s validity, 3 attempts then 15 min lockout, resend after 60 s, max 3 per hour, hash-only storage |
| [api.md §5](../../../api.md#5-rate-limits-initial) | OTP send 3/hour/phone, 20/hour/IP |
| [security.md T6](../../../security.md#2-threat-model) | OTP brute force, account enumeration |

Endpoints: `POST /v1/onboarding/otp`, `POST /v1/onboarding/otp/verify`.
Out of scope: login OTP step-up (see [04-login-session](04-login-session.md)), SMS delivery internals (see [12-notifications](12-notifications.md)).

## 2. Test approach

| Level | What | Where |
|---|---|---|
| Unit (Jest) | `OtpService` generate/verify, phone normaliser (`+92`, `03xx`, `92xx` → E.164), resend window maths, lockout maths with a **fixed clock** (`@sinonjs/fake-timers` / injected `Clock`) | `src/apps/api/test/unit/auth/otp.service.spec.ts` |
| Integration (Testcontainers) | Real Redis for OTP hash, TTL, counters; real Postgres for `onboarding_sessions`; BullMQ SMS job enqueued (in-memory worker disabled) | `src/apps/api/test/integration/auth/onboarding-otp.int.spec.ts` |
| API e2e (supertest) | HTTP shapes, problem+json codes, `Retry-After`, rate limits, enumeration-safe responses | `src/apps/api/test/e2e/auth/onboarding-otp.e2e.spec.ts` |
| Contract | SMS gateway sandbox: template accepted, delivery receipt webhook | `tests/contract/sms/otp.contract.spec.ts` |
| Load (k6) | OTP send burst — WAF + per-IP limits hold, p95 < 300 ms | `tests/load/otp-send.js` |

Rules: no real SMS; fixed seed for OTP generator in tests (`OTP_TEST_SEED`) **only** in the test DI container; the production generator uses `crypto.randomInt`.

## 3. Fixtures, factories and mock adapters

- `phoneFactory()` → valid PK mobile (`+92300…`) from the sandbox test range only.
- `FixedClock` starting `2026-11-17T10:00:00Z`; helpers `clock.advance(seconds)`.
- `MockMessagingAdapter` modes: `success` (records sent params), `fail` (5xx → retried by BullMQ), `timeout`, `unknown` (accepted, no receipt). Exposes `sent[]` for assertions; **never** stores the plaintext OTP outside the test process memory.
- `redisInspector` helper to read keys `otp:{phoneHash}`, `otp:attempts:{phoneHash}`, `otp:send:{phoneHash}`.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-OTP-01 | Send OTP happy path | Clean Redis | `POST /otp {phone}` | `202`; Redis key with **argon2/HMAC hash**, TTL 120 s; 1 SMS job queued with template `otp`; response has no code | I | P0 | TC-ONB-01 |
| TC-BE-OTP-02 | Verify correct OTP | OTP sent | `POST /otp/verify {phone, code}` within 120 s | `200 {onboardingToken}`; OTP key deleted; `onboarding_sessions` row `phone_verified` | I | P0 | TC-ONB-01 |
| TC-BE-OTP-03 | OTP expired | Sent, clock +121 s | verify | `422 OTP_EXPIRED`; no token | I | P0 | TC-ONB-02 |
| TC-BE-OTP-04 | Expiry boundary | clock +119 s / +120 s | verify | 119 s ok; 120 s → `OTP_EXPIRED` (boundary documented as exclusive) | U | P0 | TC-ONB-02 |
| TC-BE-OTP-05 | Wrong code once | Sent | wrong code | `422 OTP_INVALID`, `meta.attemptsRemaining=2` | A | P0 | TC-ONB-03 |
| TC-BE-OTP-06 | 3 wrong → lockout | Sent | 3 wrong codes | 3rd → `429 OTP_LOCKED`, `Retry-After: 900` | I | P0 | TC-ONB-03 |
| TC-BE-OTP-07 | Correct code during lockout | Locked | correct code | still `429 OTP_LOCKED` | I | P0 | TC-ONB-03 |
| TC-BE-OTP-08 | Lockout ends | Locked, clock +15 min | request new OTP, verify | Works; counters reset | I | P1 | — |
| TC-BE-OTP-09 | Resend before 60 s | Sent at t0 | resend at t0+30 s | `429 RATE_LIMITED`, `Retry-After: 30` | A | P0 | TC-ONB-04 |
| TC-BE-OTP-10 | 4th send within the hour | 3 sends spaced 61 s | 4th send | `429 RATE_LIMITED`, `Retry-After` until window end | A | P0 | TC-ONB-04 |
| TC-BE-OTP-11 | Resend invalidates previous | Sent code A, resend code B | verify A | `OTP_INVALID`; B works | I | P0 | — |
| TC-BE-OTP-12 | Per-IP limit | 20 phones from 1 IP | 21st send | `429` | A | P0 | TC-SEC-12 |
| TC-BE-OTP-13 | Plaintext never stored | After send | scan Redis + Postgres + logs | No 6-digit code value anywhere; only hash | I | P0 | TC-SEC-09 |
| TC-BE-OTP-14 | Hash uses pepper/HMAC | Unit | Hash same OTP for two phones | Different hashes (phone-bound) | U | P0 | — |
| TC-BE-OTP-15 | Constant-time compare | Unit | Spy on comparator | `timingSafeEqual` used | U | P1 | — |
| TC-BE-OTP-16 | Phone normalisation | Unit | `03001234567`, `+923001234567`, `923001234567`, ` 0300-1234567 ` | All → `+923001234567` | U | P0 | — |
| TC-BE-OTP-17 | Invalid phone | — | `+44…`, `0300123`, letters, 30 chars | `400 VALIDATION_FAILED`, `meta.fields.phone` | A | P0 | TC-SEC-10 |
| TC-BE-OTP-18 | Mass assignment | — | body `{phone, code:"123456", verified:true}` | `400` unknown field (whitelist + forbidNonWhitelisted) | A | P0 | TC-SEC-11 |
| TC-BE-OTP-19 | Enumeration safety | Existing customer vs new number | send OTP to both | Same status, body shape and timing ±50 ms; existing customer told "log in" only **after** verify | A | P1 | TC-SEC-13 |
| TC-BE-OTP-20 | Duplicate customer after verify | Customer with phone exists | verify | `200` with `next: "login_or_device_change"`; no new onboarding session | I | P0 | TC-ONB-11 |
| TC-BE-OTP-21 | Onboarding token scope | Token issued | Call `/v1/accounts` with it | `401` (token only valid for `/v1/onboarding/*`, `/v1/devices`, `/v1/auth/pin`) | A | P0 | TC-SEC-02 |
| TC-BE-OTP-22 | Onboarding token expiry | Token TTL 30 min | use at +31 min | `401 TOKEN_EXPIRED` | A | P0 | — |
| TC-BE-OTP-23 | Parallel verify (race) | Sent | 2 concurrent verify with right code | Exactly one token issued; other `OTP_INVALID` (atomic `GETDEL`/Lua) | I | P0 | — |
| TC-BE-OTP-24 | Parallel wrong attempts | Sent | 10 concurrent wrong codes | Attempt counter atomic: lock after 3, never > 3 evaluated | I | P0 | TC-ONB-03 |
| TC-BE-OTP-25 | SMS provider fails | Mock `fail` | send | `202` to client; job retried with backoff; failover provider used; DLQ after max | I | P1 | TC-NOT-02 |
| TC-BE-OTP-26 | SMS priority | Alert jobs queued | send OTP | OTP job processed first (priority queue) | I | P1 | — |
| TC-BE-OTP-27 | Redis down | Stop container | send | `503 UPSTREAM_UNAVAILABLE`; no OTP sent without stored hash (fail closed) | I | P0 | TC-RES-03 |
| TC-BE-OTP-28 | Log masking | Run all flows | grep logs | Phone masked `+92300****567`; no code; `correlationId` present | I | P0 | TC-SEC-09 |
| TC-BE-OTP-29 | Audit | Verify success / lockout | — | `audit_logs` rows `onboarding.otp_verified`, `onboarding.otp_locked` (actor = anonymous, phone hash) | I | P1 | — |
| TC-BE-OTP-30 | Error format | Any failure | — | `application/problem+json` with `code`, `requestId`; no stack | A | P0 | TC-SEC-17 |
| TC-BE-OTP-31 | SMS contract | Sandbox | send template | Provider accepts; receipt webhook HMAC verified | C | P1 | — |
| TC-BE-OTP-32 | Load | k6 50 RPS distinct phones | 5 min | p95 < 300 ms; 0 5xx | L | P2 | TC-PERF-01 |

## 5. Example integration test

```ts
// src/apps/api/test/integration/auth/onboarding-otp.int.spec.ts
import { startStack, Stack } from '../../support/stack'; // Testcontainers Postgres + Redis, Nest app
import request from 'supertest';

describe('Onboarding OTP lockout', () => {
  let s: Stack;
  beforeAll(async () => { s = await startStack({ clock: '2026-11-17T10:00:00Z' }); });
  afterAll(() => s.stop());

  it('locks after 3 wrong codes and rejects the right code during lockout', async () => {
    const phone = '+923001110001';
    await request(s.http).post('/v1/onboarding/otp').send({ phone }).expect(202);
    const code = s.mocks.sms.lastOtpFor(phone); // captured in mock only

    for (let i = 0; i < 2; i++) {
      await request(s.http).post('/v1/onboarding/otp/verify').send({ phone, code: '000000' }).expect(400);
    }
    const third = await request(s.http).post('/v1/onboarding/otp/verify').send({ phone, code: '000000' });
    expect(third.status).toBe(429);
    expect(third.body.code).toBe('OTP_LOCKED');
    expect(third.headers['retry-after']).toBe('900');

    await request(s.http).post('/v1/onboarding/otp/verify').send({ phone, code }).expect(429);
    expect(await s.redis.keys('otp:*')).not.toContain(code);
  });
});
```

## 6. Exit criteria

- All P0 cases green in CI; branch coverage on `auth` ≥ **95%** ([testing.md §3](../../../testing.md#3-coverage-targets)).
- TC-BE-OTP-13 and -28 (no plaintext OTP anywhere) pass on every PR.
- No open S1/S2 defects in OTP flows.
