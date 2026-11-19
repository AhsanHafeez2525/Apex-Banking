# Backend Test Plan — 03 Device Binding and PIN Setup

**Modules:** `devices`, `auth` (credentials) · **Spec:** [../../backend/03-device-binding-pin-setup.md](../../backend/03-device-binding-pin-setup.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [ONB-7](../../../requirements.md#11-onboarding--kyc) | Hardware-backed key pair; public key registered; one active device per customer |
| [AUTH-1](../../../requirements.md#12-authentication--security) | 6-digit PIN, argon2id on server, weak PINs rejected |
| AUTH-6 | Integrity token (Play Integrity / App Attest) verified at binding |
| [api.md §2](../../../api.md#2-authentication) | `X-Device-Signature` over `method+path+bodyHash+timestamp+nonce` |

Endpoints: `POST /v1/devices`, `POST /v1/auth/pin`. Table constraints: partial unique index `devices(customer_id) WHERE status='active'`.

## 2. Test approach

- **Unit:** signature verifier (ECDSA P-256 / Ed25519 per spec) incl. canonical string builder; PIN policy (sequential, repeated, palindromes optional); argon2id parameters.
- **Integration:** Testcontainers Postgres + Redis (nonce store); `MockIntegrityVerifier` (Play Integrity / App Attest).
- **API e2e:** full binding with a real keypair generated in the test (`crypto.generateKeyPairSync('ec', {namedCurve:'prime256v1'})`).
- **Contract:** Google Play Integrity / Apple App Attest sandbox verification.

## 3. Fixtures and mocks

- `deviceKeyFactory()` returns `{publicKeyPem, sign(canonical)}`.
- `signedRequest(s, method, path, body, key, {timestamp?, nonce?})` helper.
- `MockIntegrityVerifier`: `valid`, `rooted`, `emulator`, `appTampered`, `expiredToken`, `timeout`.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-PIN-01 | Bind device | Approved KYC, onboarding token | `POST /devices {publicKey, platform, model, integrityToken}` | `201 {deviceId}`; `devices` row `active`, `bound_at`; outbox `device.bound` | I | P0 | TC-ONB-12 |
| TC-BE-PIN-02 | Bind before KYC approved | Case `checks_running` | bind | `409 STATE_CONFLICT` | A | P0 | — |
| TC-BE-PIN-03 | Second active device blocked by DB | Active device exists | Raw insert second active | Unique violation (partial index) | I | P0 | — |
| TC-BE-PIN-04 | Second device via API (onboarding) | Active device exists | bind | `409 DEVICE_ALREADY_BOUND` → must use new-device flow | A | P0 | TC-AUTH-09 |
| TC-BE-PIN-05 | Invalid public key | — | malformed PEM, RSA-512, wrong curve | `400 VALIDATION_FAILED` | A | P0 | — |
| TC-BE-PIN-06 | Rooted device | Integrity `rooted` | bind | `403 DEVICE_COMPROMISED`; no row; audit `device.blocked` | I | P0 | TC-SEC-06 |
| TC-BE-PIN-07 | Emulator | `emulator` | bind | `403 DEVICE_COMPROMISED` | I | P0 | TC-SEC-06 |
| TC-BE-PIN-08 | Integrity replay | Same integrity token twice | bind twice | Second rejected (nonce/challenge bound) | I | P0 | TC-SEC-04 |
| TC-BE-PIN-09 | Integrity service down | `timeout` | bind | `503`; fail closed (no bind) | I | P0 | — |
| TC-BE-PIN-10 | Set PIN | Bound device | `POST /auth/pin {pin}` signed | `204`; `credentials.pin_hash` argon2id (`$argon2id$v=19$m=…`); plaintext absent | I | P0 | — |
| TC-BE-PIN-11 | Weak PINs | — | `123456`, `654321`, `111111`, `000000`, `121212` | `400 VALIDATION_FAILED` `WEAK_PIN` | U | P0 | TC-AUTH-03 |
| TC-BE-PIN-12 | PIN = DOB / phone tail | Customer DOB `1995-03-14` | `140395`, last 6 of phone | Rejected | U | P1 | — |
| TC-BE-PIN-13 | PIN format | — | 5 digits, 7 digits, letters, unicode digits | `400` | U | P0 | — |
| TC-BE-PIN-14 | PIN without signature | — | omit `X-Device-Signature` | `401 INVALID_SIGNATURE` | A | P0 | TC-SEC-03 |
| TC-BE-PIN-15 | PIN with forged signature | Sign with other key | — | `401 INVALID_SIGNATURE` | A | P0 | TC-SEC-03 |
| TC-BE-PIN-16 | Timestamp skew | `X-Timestamp` −61 s / +61 s | — | `401` | A | P0 | TC-SEC-04 |
| TC-BE-PIN-17 | Nonce reuse | Same nonce twice within 5 min | — | Second `401` | A | P0 | TC-SEC-04 |
| TC-BE-PIN-18 | Body tampering | Sign body A, send body B | — | `401` (body hash mismatch) | A | P0 | — |
| TC-BE-PIN-19 | PIN set twice in onboarding | PIN already set | set again with onboarding token | `409 STATE_CONFLICT` (change PIN is a separate authenticated flow) | A | P0 | — |
| TC-BE-PIN-20 | Onboarding completes | Device + PIN | — | Onboarding token revoked; first login possible | I | P0 | TC-ONB-12 |
| TC-BE-PIN-21 | argon2 params | Unit | — | memory ≥ 64 MB, t ≥ 3, p = 1 (or as ADR), 16-byte salt | U | P0 | — |
| TC-BE-PIN-22 | PIN never logged | Run flow | grep logs + Sentry payload | PIN, signature private parts absent; body redacted | I | P0 | TC-SEC-09 |
| TC-BE-PIN-23 | Mass assignment | `{pin, failedAttempts:0, customerId}` | — | `400` unknown fields | A | P0 | TC-SEC-11 |
| TC-BE-PIN-24 | BOLA device | Token of customer B with deviceId of A | signed call | `401/404` (device must belong to subject) | A | P0 | TC-SEC-01 |
| TC-BE-PIN-25 | Concurrent bind | Two parallel binds | — | Exactly one active device; other `409` | I | P0 | — |
| TC-BE-PIN-26 | Audit | Bind + PIN set | — | `audit_logs` `device.bound`, `auth.pin_set` with device_id, ip | I | P1 | — |
| TC-BE-PIN-27 | Security notification | PIN set | relay | Mandatory security notification queued | I | P1 | TC-NOT-03 |
| TC-BE-PIN-28 | Integrity contract | Sandbox | verify tokens | Verdict mapping correct | C | P1 | — |

## 5. Example integration test

```ts
it('rejects a replayed signed request (same nonce)', async () => {
  const s = await startStack();
  const { token, key, deviceId } = await s.seed.boundDeviceWithOnboardingToken();
  const req = signedRequest('POST', '/v1/auth/pin', { pin: '583920' }, key, { nonce: 'n-1' });
  await request(s.http).post(req.path).set({ ...req.headers, Authorization: `Bearer ${token}`, 'X-Device-Id': deviceId }).send(req.body).expect(204);
  const replay = await request(s.http).post(req.path).set({ ...req.headers, Authorization: `Bearer ${token}`, 'X-Device-Id': deviceId }).send(req.body);
  expect(replay.status).toBe(401);
  expect(replay.body.code).toBe('INVALID_SIGNATURE');
});
```

## 6. Exit criteria

- P0 green; `auth` and `devices` coverage ≥ **95%** (auth critical path).
- Signature verifier fuzzed with 1,000 random tamperings, 0 false accepts.
