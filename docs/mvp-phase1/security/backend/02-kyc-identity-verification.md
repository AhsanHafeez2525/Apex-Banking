# Backend Security — 02 KYC: CNIC, Liveness, NADRA, Sanctions & Account Opening

**Features:** ONB-2…ONB-6 · **Modules:** `kyc`, `accounts`, `integrations/{kyc-vendor,nadra,core-banking}` · **Phase:** 1 (P0)
**Related:** [security.md](../../../security.md) · [backend spec](../../backend/02-kyc-identity-verification.md) · [integrations.md §2.2–2.4](../../../integrations.md) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `POST /v1/onboarding/kyc`, `GET /v1/onboarding/kyc/{caseId}`, webhook `POST /hooks/kyc/{vendor}`. Workers: NADRA retry, sanctions screening, account opening.

| Data | Class | Storage |
|---|---|---|
| CNIC number | PII (high) | `customers.cnic_enc` (KMS envelope) + `cnic_hash` UNIQUE (HMAC) |
| Full name, DOB, address, father's name | PII | Encrypted columns where not needed for search |
| CNIC images, selfie | PII (biometric) | S3 SSE-KMS private bucket, key `kyc/{caseId}/{docId}`; `kyc_documents.sha256` |
| Vendor raw payloads | PII | `kyc_checks.raw` JSONB — encrypted (envelope) before insert |
| Vendor SDK token | Secret | Returned to app only, TTL ≤ 15 min, never logged |
| Vendor/NADRA API keys, webhook secret | Secret | AWS Secrets Manager, rotated |
| Case status, reason codes | Compliance | `kyc_cases`, state machine history |
| IBAN / partner account ref | PII + financial | `accounts.iban_enc` + hash |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Spoofing | Synthetic / stolen identity | Real CNIC photo + printed selfie / deepfake | T1, T2 | API6 |
| Spoofing | Forged webhook approving a case | `POST /hooks/kyc/vendor {status: approved}` | T6 | API2, API10 Unsafe Consumption of APIs |
| Tampering | Client sets own KYC result | `PATCH case {status:"approved"}` / extra DTO fields | T6 | API3 BOPLA |
| Tampering | Upload of malicious / oversized file via pre-signed URL | 2 GB file, HTML/SVG, polyglot | T6 | API4, API8 |
| Info disclosure | BOLA on case status / documents | `GET /v1/onboarding/kyc/{otherCaseId}` | T7 | API1 BOLA |
| Info disclosure | Long-lived or public S3 URLs | URL shared/leaked | T10 | API8 |
| Info disclosure | Over-sharing with vendors | Full profile sent to sanctions vendor | T10 | API10 |
| Repudiation | Staff override without trace | Manual approval of sanctions hit | T9 | — |
| DoS | Webhook replay storm | Same event delivered 10 000× | T12 | API4 |
| Elevation | Duplicate CNIC (second account / mule) | New phone, same CNIC | T2 | API6 |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Auth | `OnboardingTokenGuard` (aud=`onboarding`); case bound to token's `phoneHash`; one active case per onboarding session | V3.5 |
| C2 | BOLA | Repository `findCase(caseId, sessionId)` — `WHERE id = :caseId AND onboarding_session_id = :me`; else 404 | V4.2.1 |
| C3 | DTO | Whitelist + `forbidNonWhitelisted`; status never accepted from client; OCR-edited fields validated (CNIC `^\d{5}-\d{7}-\d$`, DOB in past, age ≥ 18) | V5.1 |
| C4 | Uploads | Pre-signed **POST** with policy: `content-length-range` ≤ 5 MB, `Content-Type` in `image/jpeg,image/png`, exact key, expiry ≤ 5 min; after upload, worker verifies magic bytes, size, SHA-256 and strips EXIF | V12.1, V12.2 |
| C5 | S3 | Block public access, bucket policy denies non-TLS and non-KMS puts, separate KMS key for KYC; download only by back-office through ≤ 5 min URLs, every view audited | V8.3, V6.2 |
| C6 | Webhook | Verify HMAC-SHA256 over raw body with timestamp tolerance ±5 min (timing-safe compare) + vendor IP allowlist; persist with `UNIQUE (source, event_id)`, reply 200, process async; then **re-fetch result via `getResult()`** — never trust webhook body for the decision | V13.x, V10.x |
| C7 | State machine | `started → documents_submitted → checks_running → approved | rejected | manual_review | pending_external`; transitions only in `KycService`; illegal → 409 | V1.x |
| C8 | Liveness | Vendor SDK result fetched server-side; 3 failures → `manual_review` | — |
| C9 | NADRA | mTLS / signed calls; timeout → `pending_external` with backoff ≤ 24 h → `manual_review` | — |
| C10 | Sanctions/PEP | Every applicant screened; potential match → `manual_review` + monitoring alert; no auto-approve | — |
| C11 | Duplicate CNIC | `cnic_hash` UNIQUE; duplicate → route to login/device-change, generic message, alert on > 2 attempts per CNIC/day | V5.x |
| C12 | Vendor minimisation | Sanctions vendor gets name + DOB + nationality only; NADRA gets CNIC, name, DOB, issue date, photo; DPA in place | V8.3.x |
| C13 | Encryption | Envelope encryption via `infrastructure/crypto`; HMAC pepper separate from KMS data keys | V6.2 |
| C14 | Logging | Mask CNIC (`42101-*******-3`), names in vendor logs, never log SDK token, S3 URLs or raw payloads | V7.1 |
| C15 | Audit | `kyc.case_created`, `kyc.check_completed`, `kyc.approved/rejected/manual_review`, `kyc.override` (with maker + checker), `account.opened` | V7.2 |
| C16 | Account opening | Idempotent on `caseId` (`accounts` UNIQUE on `kyc_case_id`); outbox `account.opened` in same transaction | — |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-KYC-01 | BOLA on case | Session A requests `GET /kyc/{caseB}` | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-KYC-02 | Client sets status | `POST /kyc` with `status: approved`, `tier: 2` | 400 unknown fields | P0 | TC-SEC-11 |
| TC-SEC-BE-KYC-03 | Forged webhook (bad HMAC) | curl with wrong signature | 401; nothing stored | P0 | TC-SEC-14 |
| TC-SEC-BE-KYC-04 | Webhook from unknown IP | Valid HMAC from non-allowlisted IP | 403 | P0 | TC-SEC-14 |
| TC-SEC-BE-KYC-05 | Webhook replay | Same `event_id` ×100 | Processed once; 200 each | P0 | — |
| TC-SEC-BE-KYC-06 | Webhook body lies | Valid HMAC, body says approved but vendor `getResult` says failed | Case follows `getResult` (failed/manual) | P0 | — |
| TC-SEC-BE-KYC-07 | Stale webhook | Timestamp 10 min old | Rejected | P1 | TC-SEC-04 |
| TC-SEC-BE-KYC-08 | Oversized upload | PUT 20 MB to pre-signed URL | S3 rejects (policy) | P0 | — |
| TC-SEC-BE-KYC-09 | Wrong content type | Upload `.html` / SVG / PDF renamed `.jpg` | Rejected by policy or by magic-byte check; case not advanced | P0 | — |
| TC-SEC-BE-KYC-10 | URL expiry | Use upload URL after 5 min | 403 | P1 | TC-ACC-06 |
| TC-SEC-BE-KYC-11 | Key traversal | Try to PUT to `kyc/{otherCase}/x.jpg` with own URL | Signature mismatch, 403 | P0 | — |
| TC-SEC-BE-KYC-12 | Public bucket | `aws s3api get-bucket-policy-status`; anonymous GET | Not public; 403 | P0 | — |
| TC-SEC-BE-KYC-13 | Duplicate CNIC | Second onboarding with existing CNIC | Blocked with generic message; alert counter | P0 | TC-ONB-11 |
| TC-SEC-BE-KYC-14 | Sanctions hit cannot auto-approve | Sandbox sanctions name + perfect NADRA | `manual_review`; alert in queue | P0 | TC-ONB-10 |
| TC-SEC-BE-KYC-15 | Illegal transition | Force `approved → checks_running` via service call / replayed job | 409 / no change | P0 | — |
| TC-SEC-BE-KYC-16 | CNIC at rest | `SELECT cnic_enc FROM customers` | Ciphertext only; hash column not reversible | P0 | TC-SEC-08 |
| TC-SEC-BE-KYC-17 | PII in logs | grep logs/Sentry for test CNIC, name, S3 URLs | Not present / masked | P0 | TC-SEC-09 |
| TC-SEC-BE-KYC-18 | Vendor payload minimisation | Inspect outbound requests in mock adapter | Only allowed fields per vendor | P1 | — |
| TC-SEC-BE-KYC-19 | Double account opening | Deliver approval twice concurrently | One partner account, one ledger account | P0 | — |
| TC-SEC-BE-KYC-20 | Injection in OCR fields | Name = `Robert'); DROP TABLE…`, unicode RTL override | Stored as data / rejected; no 500 | P0 | TC-SEC-10 |
| TC-SEC-BE-KYC-21 | Error leakage | Vendor 500 | Problem+json, no vendor URL or key | P0 | TC-SEC-17 |

## 5. Monitoring & detection

- Alerts: approval rate drops/spikes > 20% day-over-day, liveness failure spike, webhook signature failures > 5/min, duplicate-CNIC attempts per CNIC/device/IP.
- Fraud rules: many CNICs from one device install ID; same selfie hash across cases; onboarding from emulators.
- Kill switches: pause auto-approval (everything → `manual_review`), pause new sign-ups.

## 6. Release checklist

- [ ] KYC bucket private, KMS-encrypted, lifecycle retention set per compliance
- [ ] Webhook HMAC + IP allowlist + dedupe live in staging
- [ ] DPA signed with KYC vendor; data fields minimised
- [ ] Manual-review and override paths require maker-checker and are audited
