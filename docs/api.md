# API

**Status:** Draft · **Last updated:** 2026-11-19

The NestJS API is the single entry point for the mobile app and the admin web. The OpenAPI spec is generated
from the code (`@nestjs/swagger`) and is the contract. Clients are generated from it with orval
(`src/packages/api-client`).

## 1. Conventions

| Topic | Rule |
|---|---|
| Style | REST over HTTPS, JSON, UTF-8 |
| Base path | `/v1` for mobile, `/admin/v1` for back-office (separate guard, IP allowlist) |
| Naming | Plural nouns (`/transfers`), kebab-case paths, camelCase JSON fields |
| IDs | UUIDv7 strings |
| Money | `{ "amount": "1500.00", "currency": "PKR" }`. **Amount is a string** to avoid float parsing |
| Time | ISO-8601 UTC (`2026-11-17T10:15:00Z`) |
| Pagination | Cursor based: `?limit=30&cursor=…` → `{ "data": [...], "nextCursor": "…" | null }` |
| Versioning | URL major version; additive changes don't bump it; breaking changes → `/v2` with a sunset period |
| Correlation | `X-Request-Id` accepted or generated, returned on every response, propagated to logs/workers |

## 2. Authentication

| Header | When | Purpose |
|---|---|---|
| `Authorization: Bearer <accessToken>` | All authenticated calls | JWT, valid 10 min |
| `X-Device-Id` | All calls after binding | Bound device |
| `X-Device-Signature` | Login, and every money-moving or security-changing call | Signature over `method + path + body hash + timestamp + nonce` with the device private key |
| `X-Timestamp`, `X-Nonce` | With signature | Replay protection (±60 s window, nonce stored in Redis for 5 min) |
| `Idempotency-Key` | Every POST that moves money or creates a resource | UUID; same key + same body returns the stored response for 24 h; same key + different body → `409` |

Token refresh: `POST /v1/auth/token/refresh` with the refresh token; the response returns a new pair. Reusing an
old refresh token revokes the whole token family (forces re-login).

## 3. Errors

RFC 9457 `application/problem+json`:

```json
{
  "type": "https://errors.example-bank.pk/limit-exceeded",
  "title": "Daily transfer limit exceeded",
  "status": 422,
  "code": "LIMIT_EXCEEDED",
  "detail": "You can send up to PKR 12,500.00 more today.",
  "requestId": "01J…",
  "meta": { "remaining": { "amount": "12500.00", "currency": "PKR" } }
}
```

| HTTP | `code` examples | Meaning |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Bad input (`meta.fields` lists field errors) |
| 401 | `TOKEN_EXPIRED`, `INVALID_SIGNATURE` | Not authenticated |
| 403 | `DEVICE_NOT_BOUND`, `DEVICE_COMPROMISED`, `ACCOUNT_BLOCKED` | Authenticated but not allowed |
| 404 | `NOT_FOUND` | Unknown or not owned by the caller (never reveal existence) |
| 409 | `IDEMPOTENCY_CONFLICT`, `STATE_CONFLICT` | Duplicate key with different body, invalid state transition |
| 422 | `INSUFFICIENT_FUNDS`, `LIMIT_EXCEEDED`, `BENEFICIARY_COOLING_OFF` | Business rule |
| 428 | `CHALLENGE_REQUIRED` | Step-up needed; `meta.challengeId` returned |
| 429 | `RATE_LIMITED` | `Retry-After` header set |
| 503 / 504 | `UPSTREAM_UNAVAILABLE` (503), `UPSTREAM_TIMEOUT` (504) | Partner/network problem. For payments, see `status: pending` instead |

Error `code` values are stable and used by the app for messages (localized on the client).

### Error code registry (Phase 1)

Every code used by the Phase 1 build specs ([mvp-phase1/](mvp-phase1/README.md)). The owning backend spec is the source of
truth; add new codes here in the same PR. `UPSTREAM_UNAVAILABLE` is returned as **503** (vendor down / circuit open)
and `UPSTREAM_TIMEOUT` as **504**; money-moving calls never return either for a submitted payment (they return `pending`).

| HTTP | `code` | Meaning | Where (spec) |
|---|---|---|---|
| 400 | `VALIDATION_FAILED` | Bad input or unknown field; `meta.fields[]` (weak PIN → field reason `WEAK_PIN`) | all |
| 400 | `IDEMPOTENCY_KEY_REQUIRED` | Money-moving / creating POST without `Idempotency-Key` | [15](mvp-phase1/backend/15-ledger-and-money-core.md) |
| 400 | `INVALID_CURSOR` | Tampered or expired pagination cursor | [05](mvp-phase1/backend/05-accounts-balance-history.md) |
| 400 | `UNSUPPORTED_CURRENCY` | Currency other than PKR in Phase 1 | [15](mvp-phase1/backend/15-ledger-and-money-core.md) |
| 400 | `INVALID_CONSUMER_NO` | Consumer number fails the biller's pattern | [09](mvp-phase1/backend/09-bills-topup.md) |
| 401 | `TOKEN_EXPIRED` | Access JWT or onboarding token expired → refresh / restart | all |
| 401 | `TOKEN_REUSED` | Rotated refresh token reused → whole family revoked | [04](mvp-phase1/backend/04-login-session.md) |
| 401 | `SESSION_IDLE` | Server idle timeout (5 min) → re-auth | [04](mvp-phase1/backend/04-login-session.md) |
| 401 | `INVALID_CREDENTIALS` | Wrong PIN / bad login signature / expired login nonce (generic); `meta.attemptsRemaining` | [03](mvp-phase1/backend/03-device-binding-pin-setup.md), [04](mvp-phase1/backend/04-login-session.md) |
| 401 | `INVALID_SIGNATURE` | Missing/forged device signature, replayed nonce, timestamp outside ±60 s | all signed calls |
| 401 | `STAFF_UNAUTHENTICATED` | Back-office session missing/expired | [14](mvp-phase1/backend/14-back-office.md) |
| 403 | `DEVICE_NOT_BOUND` | Device not (or no longer) bound to the customer | [03](mvp-phase1/backend/03-device-binding-pin-setup.md), [04](mvp-phase1/backend/04-login-session.md) |
| 403 | `DEVICE_COMPROMISED` | Integrity check failed; `meta.reason` = `ROOTED`, `EMULATOR`, `APP_TAMPERED`, `INTEGRITY_UNAVAILABLE` | [03](mvp-phase1/backend/03-device-binding-pin-setup.md), [04](mvp-phase1/backend/04-login-session.md) |
| 403 | `ACCOUNT_BLOCKED` | Account frozen by the bank or blocked by reconciliation | [04](mvp-phase1/backend/04-login-session.md), [08](mvp-phase1/backend/08-transfers.md) |
| 403 | `RAIL_DISABLED` | Kill switch for a rail (Raast / IBFT) | [08](mvp-phase1/backend/08-transfers.md) |
| 403 | `CHALLENGE_MISMATCH` | Retried body does not match the approved challenge's payload hash | [04](mvp-phase1/backend/04-login-session.md) |
| 403 | `FORBIDDEN` · `IP_NOT_ALLOWED` · `MFA_REQUIRED` | Back-office permission / network / MFA checks | [14](mvp-phase1/backend/14-back-office.md) |
| 404 | `NOT_FOUND` | Unknown or not owned by the caller (never 403) | all |
| 404 | `BILL_NOT_FOUND` | Aggregator has no such consumer number | [09](mvp-phase1/backend/09-bills-topup.md) |
| 404 | `ACCOUNT_NOT_FOUND` | Title fetch: account / Raast ID does not exist | [07](mvp-phase1/backend/07-beneficiaries.md) |
| 409 | `IDEMPOTENCY_CONFLICT` | Same key, different body | [15](mvp-phase1/backend/15-ledger-and-money-core.md) |
| 409 | `IDEMPOTENCY_IN_PROGRESS` | Same key still being processed; `Retry-After: 1` | [15](mvp-phase1/backend/15-ledger-and-money-core.md) |
| 409 | `STATE_CONFLICT` | Invalid state transition | all state machines |
| 409 | `OPERATION_IN_PROGRESS` | Card operation already in flight | [10](mvp-phase1/backend/10-cards.md) |
| 409 | `DUPLICATE_CNIC` | CNIC already has a customer → go to login / device change | [02](mvp-phase1/backend/02-kyc-identity-verification.md) |
| 409 | `DEVICE_ALREADY_BOUND` | Device binding repeated | [03](mvp-phase1/backend/03-device-binding-pin-setup.md) |
| 409 | `BENEFICIARY_EXISTS` | Same payee already saved | [07](mvp-phase1/backend/07-beneficiaries.md) |
| 409 | `INQUIRY_EXPIRED` · `INQUIRY_USED` | Bill inquiry older than 15 min or already used | [09](mvp-phase1/backend/09-bills-topup.md) |
| 409 | `SELF_APPROVAL_NOT_ALLOWED` | Maker tried to approve their own request | [14](mvp-phase1/backend/14-back-office.md) |
| 409 | `PAYLOAD_CHANGED` | Approval target changed since the request | [14](mvp-phase1/backend/14-back-office.md) |
| 422 | `OTP_INVALID` · `OTP_EXPIRED` | Wrong / expired OTP; `meta.attemptsRemaining` | [01](mvp-phase1/backend/01-onboarding-otp.md), [04](mvp-phase1/backend/04-login-session.md) |
| 422 | `CHALLENGE_EXPIRED` | Step-up challenge older than 5 min | [04](mvp-phase1/backend/04-login-session.md) |
| 422 | `FACE_MISMATCH` | Device-change selfie does not match | [04](mvp-phase1/backend/04-login-session.md) |
| 422 | `DEVICE_UNSUPPORTED` | No hardware-backed key store | [03](mvp-phase1/backend/03-device-binding-pin-setup.md) |
| 422 | `DOCUMENT_MISSING` · `UNDERAGE` | KYC submit: image not uploaded / applicant under 18 | [02](mvp-phase1/backend/02-kyc-identity-verification.md) |
| 422 | `INSUFFICIENT_FUNDS` | Available balance < total debit | [08](mvp-phase1/backend/08-transfers.md), [09](mvp-phase1/backend/09-bills-topup.md), [15](mvp-phase1/backend/15-ledger-and-money-core.md) |
| 422 | `LIMIT_EXCEEDED` | Limit hit; `meta.remaining`, `meta.period` | [15](mvp-phase1/backend/15-ledger-and-money-core.md) |
| 422 | `LIMIT_ABOVE_MAXIMUM` | Card limit above the bank maximum; `meta.max` | [10](mvp-phase1/backend/10-cards.md) |
| 422 | `BENEFICIARY_COOLING_OFF` | New payee above the reduced limit; `meta.maxAmount`, `meta.coolingUntil` | [07](mvp-phase1/backend/07-beneficiaries.md), [08](mvp-phase1/backend/08-transfers.md) |
| 422 | `NEW_DEVICE_COOLING_OFF` | Within 24 h of a device change, above the cap | [08](mvp-phase1/backend/08-transfers.md) |
| 422 | `TITLE_NOT_FOUND` · `TITLE_TOKEN_EXPIRED` · `OWN_ACCOUNT` · `BENEFICIARY_LIMIT_REACHED` | Beneficiary add problems | [07](mvp-phase1/backend/07-beneficiaries.md) |
| 422 | `BILL_ALREADY_PAID` · `AMOUNT_MISMATCH` | Bill already paid / amount differs from the bill | [09](mvp-phase1/backend/09-bills-topup.md) |
| 422 | `CATEGORY_NOT_ALLOWED` | Category not valid for this transaction | [11](mvp-phase1/backend/11-insights.md) |
| 422 | `PERIOD_OUT_OF_RANGE` | Statement month outside the last 24 months / not closed | [06](mvp-phase1/backend/06-e-statements.md) |
| 422 | `REASON_REQUIRED` | PII reveal or approval without a reason | [14](mvp-phase1/backend/14-back-office.md) |
| 426 | `APP_UPDATE_REQUIRED` | App below `minAppVersion` | [04](mvp-phase1/backend/04-login-session.md) |
| 428 | `CHALLENGE_REQUIRED` | Step-up needed; `meta.challengeId`, `meta.methods` | [04](mvp-phase1/backend/04-login-session.md) |
| 429 | `RATE_LIMITED` | `Retry-After` set | all |
| 429 | `OTP_LOCKED` · `AUTH_LOCKED` | 3 wrong OTPs (15 min) / 5 wrong PINs (30 min); `Retry-After` | [01](mvp-phase1/backend/01-onboarding-otp.md), [04](mvp-phase1/backend/04-login-session.md) |
| 503 | `FEATURE_DISABLED` | Kill switch (new sign-ups, new beneficiaries, new-device login) | [01](mvp-phase1/backend/01-onboarding-otp.md), [04](mvp-phase1/backend/04-login-session.md), [07](mvp-phase1/backend/07-beneficiaries.md) |
| 503 / 504 | `UPSTREAM_UNAVAILABLE` / `UPSTREAM_TIMEOUT` | Vendor down or slow (non-payment calls: title fetch, inquiry, card ops) | [07](mvp-phase1/backend/07-beneficiaries.md), [09](mvp-phase1/backend/09-bills-topup.md), [10](mvp-phase1/backend/10-cards.md) |

KYC **reason codes** (in `GET /v1/onboarding/kyc/{caseId}`, not HTTP errors): `ID_UNREADABLE`, `ID_EXPIRED`,
`LIVENESS_FAILED`, `NADRA_MISMATCH`, `SANCTIONS_HIT` (never shown verbatim), `DUPLICATE_CNIC`, `UNDERAGE`.
Payment **failure codes** (in `failureCode` of a failed payment): `ACCOUNT_CLOSED`, `ACCOUNT_INVALID`, `RAIL_REJECTED`, `REJECTED_BY_BANK`.

## 4. Step-up challenges

When an action needs extra verification, the API returns `428 CHALLENGE_REQUIRED` with `challengeId` and
`methods` (`["otp"]` in Phase 1, `["device_approval"]` in Phase 2). The client completes the challenge, then
retries the original request with the **same Idempotency-Key** plus `X-Challenge-Id`.

## 5. Rate limits (initial)

| Scope | Limit |
|---|---|
| OTP send | 3 / hour / phone, 20 / hour / IP |
| Login attempts | 5 / 30 min / customer |
| Authenticated API | 120 req / min / device |
| Transfers | 30 / hour / customer (on top of amount limits) |

## 6. Phase 1 endpoints

### Onboarding & auth
| Method | Path | Notes |
|---|---|---|
| POST | `/v1/onboarding/otp` | `{ phone }` → sends OTP |
| POST | `/v1/onboarding/otp/verify` | → `onboardingToken` |
| POST | `/v1/onboarding/kyc` | Create KYC case → upload URLs + vendor SDK token |
| GET | `/v1/onboarding/kyc/{caseId}` | Status polling (push also sent) |
| POST | `/v1/devices` | Bind device `{ publicKey, platform, model, integrityToken }` |
| POST | `/v1/auth/pin` | Set PIN (onboarding token + device signature) |
| POST | `/v1/auth/login/challenge` | → nonce |
| POST | `/v1/auth/login` | Signed nonce + PIN or biometric proof → tokens |
| POST | `/v1/auth/token/refresh` | Rotate tokens |
| POST | `/v1/auth/logout` | Revoke refresh token family |
| POST | `/v1/challenges/{id}/otp` | Complete OTP step-up |

### Accounts & statements
| Method | Path | Notes |
|---|---|---|
| GET | `/v1/accounts` | Accounts with balances |
| GET | `/v1/accounts/{id}/transactions` | Cursor pagination, filters: `q, from, to, minAmount, maxAmount, type` |
| GET | `/v1/transactions/{id}` | Detail + status timeline |
| POST | `/v1/accounts/{id}/statements` | `{ month }` → `202` + statement id |
| GET | `/v1/statements/{id}` | Status + short-lived download URL when ready |

### Transfers & beneficiaries
| Method | Path | Notes |
|---|---|---|
| POST | `/v1/title-fetch` | `{ rail, accountOrRaastId, bankCode }` → account title (rate-limited) |
| GET/POST | `/v1/beneficiaries` | List / add (may return 428) |
| PATCH/DELETE | `/v1/beneficiaries/{id}` | Edit nickname / remove |
| POST | `/v1/transfers` | Create transfer (Idempotency-Key + signature) |
| GET | `/v1/transfers/{id}` | Status (`initiated, pending, completed, failed, reversed`) |
| GET | `/v1/transfers/{id}/receipt` | Receipt data |
| GET | `/v1/limits` | Remaining limits per channel |

Example:

```http
POST /v1/transfers
Idempotency-Key: 0193f1c2-7a1e-7c55-9d1a-2f6b8e1d4a90
X-Device-Signature: …
Content-Type: application/json

{
  "fromAccountId": "0193f1…",
  "rail": "raast",
  "beneficiaryId": "0193f2…",
  "amount": { "amount": "5000.00", "currency": "PKR" },
  "purposeCode": "0350",
  "note": "Rent"
}
```

```json
{ "id": "0193f3…", "status": "completed", "networkRef": "RRN123456789012",
  "amount": { "amount": "5000.00", "currency": "PKR" }, "createdAt": "2026-11-17T10:15:02Z" }
```

### Bills
| Method | Path |
|---|---|
| GET | `/v1/billers?category=&q=` |
| POST | `/v1/bills/inquiry` |
| POST | `/v1/bills/payments` (Idempotency-Key) |
| GET/POST/DELETE | `/v1/saved-billers` |

### Cards
| Method | Path |
|---|---|
| GET | `/v1/cards` |
| POST | `/v1/cards/{id}/freeze` · `/unfreeze` · `/report-lost` |
| PUT | `/v1/cards/{id}/controls` |
| POST | `/v1/cards/{id}/pin-session` → processor's secure PIN-set session |

### Insights, notifications, support
| Method | Path |
|---|---|
| GET | `/v1/insights/monthly?month=2026-10` |
| PATCH | `/v1/transactions/{id}/category` |
| GET | `/v1/notifications` · POST `/v1/push-tokens` |
| GET | `/v1/faqs` · `/v1/branches?lat=&lng=&city=` |
| GET/POST | `/v1/complaints` |

### Webhooks (inbound, from partners)
| Path | Source | Security |
|---|---|---|
| `/hooks/kyc/{vendor}` | eKYC vendor | HMAC signature + IP allowlist |
| `/hooks/partner/transactions` | Partner bank (incoming credits) | mTLS / HMAC |
| `/hooks/cards/authorization` | Card processor (Phase 2 JIT) | mTLS, response < 1 s |

All webhooks are idempotent on the sender's event ID and are acknowledged only after being persisted.


## 6a. Phase 1 endpoint additions (from docs/mvp-phase1 build specs)

Endpoints the Phase 1 build specs need on top of §6. Each one is specified (DTOs, errors, rate limits) in the linked backend spec.

### Onboarding, devices & auth
| Method | Path | Notes | Spec |
|---|---|---|---|
| POST | `/v1/onboarding/kyc/{caseId}/uploads/refresh` | New pre-signed upload URLs (5 min); 10 / case / hour | [02-kyc-identity-verification](mvp-phase1/backend/02-kyc-identity-verification.md) |
| POST | `/v1/onboarding/kyc/{caseId}/submit` | Document hashes + reviewed OCR details → `202 checks_running` (Idempotency-Key) | [02-kyc-identity-verification](mvp-phase1/backend/02-kyc-identity-verification.md) |
| POST | `/v1/devices/integrity-nonce` | Nonce for Play Integrity / App Attest (5 min, single use) | [03-device-binding-pin-setup](mvp-phase1/backend/03-device-binding-pin-setup.md) |
| GET | `/v1/devices/current` | Current bound device (model, boundAt, keyStorage) | [03-device-binding-pin-setup](mvp-phase1/backend/03-device-binding-pin-setup.md) |
| POST / DELETE | `/v1/devices/{deviceId}/biometric-key` | Register / remove the biometric login key (signed) | [03-device-binding-pin-setup](mvp-phase1/backend/03-device-binding-pin-setup.md) |
| PUT | `/v1/auth/pin` | Change PIN `{ currentPin, newPin }`; security alert; other sessions revoked | [03-device-binding-pin-setup](mvp-phase1/backend/03-device-binding-pin-setup.md) |
| GET | `/v1/app-config` | Unauthenticated: `minAppVersion`, store URLs, feature kill switches (UI only), helpline, brand | [04-login-session](mvp-phase1/backend/04-login-session.md) |
| GET | `/v1/auth/login/hint` | `{ firstName }` for an active bound device; same shape otherwise | [04-login-session](mvp-phase1/backend/04-login-session.md) |
| POST | `/v1/auth/logout-all` | Revoke every token family of the customer | [04-login-session](mvp-phase1/backend/04-login-session.md) |
| POST | `/v1/auth/device-change/start` | `{ phone }` → `202` (enumeration-safe); sends OTP | [04-login-session](mvp-phase1/backend/04-login-session.md) |
| POST | `/v1/auth/device-change/verify-otp` | `{ challengeId, code }` → `{ selfieSdkToken }` | [04-login-session](mvp-phase1/backend/04-login-session.md) |
| POST | `/v1/auth/device-change/selfie` | `{ vendorRef }` → `{ deviceChangeToken }` or `422 FACE_MISMATCH` | [04-login-session](mvp-phase1/backend/04-login-session.md) |
| POST | `/v1/auth/device-change/complete` | Signed by the new device, `{ pin }` → tokens + `coolingOffUntil`; old device revoked | [04-login-session](mvp-phase1/backend/04-login-session.md) |
| POST | `/v1/challenges/{id}/otp/resend` | Resend the step-up OTP (60 s gap) | [15-ledger-and-money-core](mvp-phase1/backend/15-ledger-and-money-core.md) |

### Accounts, statements & insights
| Method | Path | Notes | Spec |
|---|---|---|---|
| GET | `/v1/accounts/{id}/details` | Full IBAN, account number, Raast ID, title, branch (audited, 10 / min) | [05-accounts-balance-history](mvp-phase1/backend/05-accounts-balance-history.md) |
| GET | `/v1/accounts/{id}/statements` | Statement list (last 24 months) | [06-e-statements](mvp-phase1/backend/06-e-statements.md) |
| GET | `/v1/categories` | Category list (keys, labels, icon keys) for filters and re-categorise | [11-insights](mvp-phase1/backend/11-insights.md) |
| GET | `/v1/insights/months` | Months that have data (max 24) | [11-insights](mvp-phase1/backend/11-insights.md) |

### Transfers & beneficiaries
| Method | Path | Notes | Spec |
|---|---|---|---|
| GET | `/v1/banks` | Bank list (code, name) for the payee bank picker | [07-beneficiaries](mvp-phase1/backend/07-beneficiaries.md) |
| GET | `/v1/transfers/rails` | Enabled rails, fee rules, purpose codes (kill-switch aware) | [08-transfers](mvp-phase1/backend/08-transfers.md) |
| POST | `/v1/transfers/quote` | Fee, total debit, remaining limits, whether OTP is needed; no side effects | [08-transfers](mvp-phase1/backend/08-transfers.md) |
| GET | `/v1/transfers?idempotencyKey=` | Recovery lookup after an app kill (caller-scoped) | [08-transfers](mvp-phase1/backend/08-transfers.md) |

### Bills & top-up
| Method | Path | Notes | Spec |
|---|---|---|---|
| GET | `/v1/biller-categories` | Ordered categories with icon keys | [09-bills-topup](mvp-phase1/backend/09-bills-topup.md) |
| GET | `/v1/bills/payments/{id}` | Bill payment status | [09-bills-topup](mvp-phase1/backend/09-bills-topup.md) |
| GET | `/v1/bills/payments/{id}/receipt` | Receipt with aggregator reference | [09-bills-topup](mvp-phase1/backend/09-bills-topup.md) |
| POST | `/v1/topups` | `{ billerId, msisdn, amount, fromAccountId }` (Idempotency-Key + signature) | [09-bills-topup](mvp-phase1/backend/09-bills-topup.md) |
| PATCH | `/v1/saved-billers/{id}` | Rename `{ nickname }` | [09-bills-topup](mvp-phase1/backend/09-bills-topup.md) |

### Notifications & support
| Method | Path | Notes | Spec |
|---|---|---|---|
| GET | `/v1/notifications/unread-count` | Bell badge (does not extend the session) | [12-notifications](mvp-phase1/backend/12-notifications.md) |
| POST | `/v1/notifications/{id}/read` | Mark one read (idempotent) | [12-notifications](mvp-phase1/backend/12-notifications.md) |
| POST | `/v1/notifications/read-all` | Mark all read | [12-notifications](mvp-phase1/backend/12-notifications.md) |
| GET | `/v1/notification-settings` | Read-only in Phase 1; security + transaction alerts mandatory | [12-notifications](mvp-phase1/backend/12-notifications.md) |
| DELETE | `/v1/push-tokens/current` | Unregister this device's push token (logout) | [12-notifications](mvp-phase1/backend/12-notifications.md) |
| GET | `/v1/faqs/categories` | FAQ categories | [13-support](mvp-phase1/backend/13-support.md) |
| GET | `/v1/complaint-categories` | Complaint categories with SLA days | [13-support](mvp-phase1/backend/13-support.md) |
| GET | `/v1/complaints/{id}` | Complaint detail with `events[]` timeline | [13-support](mvp-phase1/backend/13-support.md) |
| POST | `/v1/complaints/{id}/messages` | Customer reply when `awaiting_customer` | [13-support](mvp-phase1/backend/13-support.md) |
| POST | `/v1/complaints/{id}/reopen` | Reopen within 7 days of `resolved` | [13-support](mvp-phase1/backend/13-support.md) |
| GET | `/v1/cities` | Cities with at least one branch/ATM (locator without location) | [13-support](mvp-phase1/backend/13-support.md) |

### Admin (`/admin/v1`, Phase 1)
Full permission matrix in [backend/14 §5](mvp-phase1/backend/14-back-office.md#5-api).

| Method | Path | Notes |
|---|---|---|
| GET | `/admin/v1/me` | Staff profile, role, permissions |
| GET | `/admin/v1/customers?q=&cursor=` · `/admin/v1/customers/{id}` · `…/{id}/accounts` · `/devices` · `/transactions` · `/complaints` · `/kyc` | Customer 360, PII masked |
| POST | `/admin/v1/customers/{id}/reveal` | `{ field, reason }`; `pii:reveal`; audited |
| GET | `/admin/v1/kyc/cases?status=` · `/admin/v1/kyc/cases/{id}` · `/admin/v1/kyc/documents/{id}/url` | Manual review queue; 60 s image URLs |
| POST | `/admin/v1/kyc/cases/{id}/decision` | Approve / reject; overrides go through maker-checker |
| GET / POST | `/admin/v1/approvals` | Maker-checker inbox / create `{ actionType, targetId, payload, reason }` |
| POST | `/admin/v1/approvals/{id}/approve` · `/reject` · `/cancel` | `409 SELF_APPROVAL_NOT_ALLOWED` for the maker |
| GET / PATCH | `/admin/v1/alerts` · `/admin/v1/alerts/{id}` | Monitoring queue; PATCH assigns, notes, closes |
| GET / PATCH | `/admin/v1/complaints` · `/admin/v1/complaints/{id}` | Complaints queue |
| POST | `/admin/v1/complaints/{id}/messages` · `/admin/v1/complaints/{id}/transition` | Reply to customer / change status |
| GET / POST / PATCH | `/admin/v1/faqs` · `/admin/v1/faqs/{id}` · POST `/admin/v1/faqs/{id}/publish` | FAQ CMS; publish by a second person |
| GET / POST / PATCH | `/admin/v1/branches` | Branch / ATM CMS |
| GET | `/admin/v1/audit-logs?actorId=&targetId=&action=&from=&to=&cursor=` | Audit search |
| POST | `/admin/v1/audit-logs/export` | Async CSV export (audited) |

## 7. Admin API

`/admin/v1/*`: customer search, customer 360, KYC review, account block/unblock (maker-checker),
monitoring alerts, complaints, FAQ CMS, audit log search. Every call is audited; PII is masked unless the caller has
the `pii:reveal` permission, and each reveal is logged.

## 8. Phase 2 endpoints

Same conventions as Phase 1. Requirement IDs refer to [requirements.md §2](requirements.md#2-functional-requirements-phase-2-p1-engage).

### Security & devices
| Method | Path | Notes |
|---|---|---|
| GET | `/v1/challenges/{id}` | Challenge details shown on the approval screen (action, amount, payee) |
| POST | `/v1/challenges/{id}/approve` | Body: device signature over `challengeId + payloadHash`; biometric required on the device (AUTH-9) |
| POST | `/v1/challenges/{id}/reject` | `{ reason: "not_me" \| "cancel" }`; `not_me` freezes the account and opens a case |
| GET | `/v1/devices` | Trusted devices (AUTH-10) |
| DELETE | `/v1/devices/{id}` | Revoke (not the current device) |
| GET | `/v1/security/call-status` | Whether a verified agent is currently on a call with the user (SEC-2) |
| POST | `/v1/card-alerts/{id}/reply` | `{ wasMe: boolean }` (SEC-3) |

From Phase 2, `428 CHALLENGE_REQUIRED` returns `methods: ["device_approval"]` (with `["otp"]` only as a fallback).

### Onboarding
| Method | Path | Notes |
|---|---|---|
| POST | `/v1/onboarding/video-kyc/sessions` | Book or start a video session → vendor room token (ONB-8) |
| GET | `/v1/onboarding/video-kyc/sessions/{id}` | Status |
| POST | `/v1/onboarding/overseas` | Start an overseas (RDA) application (ONB-9) |

### Pots, budgets, goals, alerts
| Method | Path | Notes |
|---|---|---|
| GET/POST | `/v1/pots` | List / create (ACC-6) |
| PATCH/DELETE | `/v1/pots/{id}` | Rename, goal, close (balance returns to main) |
| POST | `/v1/pots/{id}/transfers` | `{ direction: "in" \| "out", amount }` + Idempotency-Key |
| GET/POST | `/v1/budgets` · PATCH/DELETE `/v1/budgets/{id}` | INS-3 |
| GET/POST | `/v1/savings-goals` · PATCH/DELETE `/v1/savings-goals/{id}` | INS-4 |
| PUT | `/v1/round-ups` | `{ enabled, roundTo: 10 \| 50 \| 100, potId }` (INS-5) |
| GET/PUT | `/v1/alert-preferences` | NOT-4 |

### Payments
| Method | Path | Notes |
|---|---|---|
| GET/POST | `/v1/scheduled-payments` | TRF-9; body includes `rule` (`once`, `weekly`, `monthly`, `startDate`, `endDate`) |
| PATCH/DELETE | `/v1/scheduled-payments/{id}` | Update or cancel |
| POST | `/v1/scheduled-payments/{id}/skip` | Skip the next occurrence |
| GET/POST | `/v1/payment-requests` | TRF-10 → returns a share link and QR payload |
| GET | `/v1/payment-requests/{id}` | Public token view for the payer (minimal data) |
| POST | `/v1/qr/parse` | `{ payload }` → merchant, amount, validity (TRF-11) |
| GET | `/v1/qr/me` | My receive QR (TRF-12) |
| POST | `/v1/qr-payments` | Idempotency-Key |
| PUT | `/v1/saved-billers/{id}/auto-pay` | `{ enabled, maxAmount }` (BIL-5) |
| POST | `/v1/bills/psid/inquiry` · `/v1/bills/psid/payments` | BIL-6 |

### Cards
| Method | Path | Notes |
|---|---|---|
| POST | `/v1/cards/virtual` | Issue a virtual card (CRD-6) |
| POST | `/v1/cards/{id}/display-session` | Short-lived token for the issuer's secure PAN view |
| POST | `/v1/cards/{id}/wallet-provisioning` | Apple / Google Pay push provisioning data |
| PUT | `/v1/cards/{id}/controls` | Extended: `online, international, contactless, atm, blockedMccs[], gamblingBlock` (CRD-7, SEC-4) |

### Wealth
| Method | Path | Notes |
|---|---|---|
| GET | `/v1/deposit-products` | Products and rates |
| POST | `/v1/deposits/quote` → POST `/v1/deposits` | Quote, then book (Idempotency-Key) (WLT-1) |
| GET | `/v1/deposits/{id}` · POST `/v1/deposits/{id}/break` | Break returns the penalty quote first (`confirm: true` to execute) |
| GET | `/v1/funds` · `/v1/funds/{id}/nav-history` | WLT-2 |
| GET/POST | `/v1/risk-profile` | Questionnaire, required before the first order |
| POST | `/v1/fund-orders` | `{ fundId, side: "buy" \| "redeem", amount \| units }` |
| GET | `/v1/portfolio` | Holdings and value |

### Support
| Method | Path | Notes |
|---|---|---|
| POST | `/v1/chat/token` | Token for the chat vendor SDK, or our WebSocket (SUP-4) |

### Admin (Phase 2)
`/admin/v1/cases` (list, assign, notes, actions, STR export) · `/admin/v1/feature-flags` (maker-checker) ·
`/admin/v1/video-kyc` (agent queue) · `/admin/v1/call-status` (agent marks an active call).

### Webhooks (Phase 2)
| Path | Source | Notes |
|---|---|---|
| `/hooks/cards/authorization` | Card processor | Just-in-time authorisation; respond in under 1 s; check controls against the Redis cache |
| `/hooks/funds/{amc}` | Asset manager | Order and unit confirmations |
| `/hooks/video-kyc/{vendor}` | Video vendor | Session events, recording ready |

## 9. Phase 3 endpoints

Requirement IDs refer to [requirements.md §3](requirements.md#3-functional-requirements-phase-3-p2-grow).

### Identity, tiers and organisations
| Method | Path | Notes |
|---|---|---|
| GET | `/v1/kyc/tier` · POST `/v1/kyc/upgrade` | Current tier, limits, upgrade flow (ONB-10) |
| POST | `/v1/organisations` | Start business onboarding (ONB-11) |
| GET/POST | `/v1/organisations/{id}/members` · PATCH/DELETE `.../members/{memberId}` | Roles: owner, admin, preparer, viewer |
| GET | `/v1/organisations/{id}/approvals` · POST `/v1/approvals/{id}/approve` · `/reject` | Multi-person approval |

All business endpoints check membership + role. The acting organisation is passed in the `X-Org-Id` header.

### Accounts
| Method | Path | Notes |
|---|---|---|
| POST | `/v1/accounts/{id}/holders/invite` · POST `/v1/holder-invites/{id}/accept` | Joint accounts (ACC-8) |
| POST | `/v1/teen-accounts` · PUT `/v1/teen-accounts/{id}/controls` | Guardian-managed (ACC-9) |
| POST | `/v1/accounts` | `{ currency }` opens a currency wallet (ACC-10) |
| POST | `/v1/fx/quotes` → POST `/v1/fx/conversions` | Quote valid for 30 s; the conversion must reference `quoteId` |

### Payments
| Method | Path | Notes |
|---|---|---|
| POST | `/v1/remittances/quotes` → POST `/v1/remittances` | TRF-13 |
| GET | `/v1/remittances/{id}` | Tracking timeline |
| POST | `/v1/splits` · GET `/v1/splits/{id}` | TRF-15 |
| GET | `/v1/subscriptions` · POST `/v1/subscriptions/{merchantId}/block` | BIL-7 |

### Cards
| Method | Path | Notes |
|---|---|---|
| PUT | `/v1/cards/{id}/merchant-controls` | Allow or block lists, lock to one merchant (CRD-8) |
| POST | `/v1/cards/disposable` | CRD-9 |
| PUT | `/v1/cards/{id}/location-security` | `{ enabled }` (CRD-10) |

### Intelligence
| Method | Path | Notes |
|---|---|---|
| POST | `/v1/assistant/conversations` · POST `/v1/assistant/conversations/{id}/messages` | Streams the answer (Server-Sent Events) (INS-6, SUP-5) |
| POST | `/v1/assistant/messages/{id}/feedback` | Thumbs up/down |
| GET | `/v1/insight-cards` · POST `/v1/insight-cards/{id}/dismiss` | INS-7 |

The assistant only has access to read-only internal tools (`get_balance`, `get_transactions`, `get_spend_summary`,
`search_faq`). It never calls money-moving endpoints; instead it returns a deep link that the user confirms in the normal UI.

### Lending & investing
| Method | Path | Notes |
|---|---|---|
| POST | `/v1/loans/eligibility` | Soft check, no bureau hit (LND-1) |
| POST | `/v1/loans/applications` · GET `/v1/loans/applications/{id}` | Consent for the bureau check is captured in the body |
| POST | `/v1/loans/offers/{id}/accept` | e-sign reference + Idempotency-Key |
| GET | `/v1/loans/{id}` · `/v1/loans/{id}/schedule` | Repayment schedule |
| POST | `/v1/card-transactions/{id}/instalments` | BNPL conversion with a fee quote (LND-2) |
| GET | `/v1/credit-score` | With consent (LND-3) |
| POST | `/v1/brokerage/link` | Hand-off to the broker partner (WLT-3) |

### Admin & data (Phase 3)
`/admin/v1/rules` (create, dry-run, publish with maker-checker) (ADM-8) · `/admin/v1/reports` (generate, review, mark submitted) (ADM-9).
Events go to Kafka topics named `<module>.<event>.v1` (for example `payments.completed.v1`) (ADM-10).
