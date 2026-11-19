# Backend Test Plan — 02 KYC: CNIC, Liveness, NADRA, Sanctions, Account Opening

**Modules:** `kyc`, `accounts` (opening), `ledger` (mirror account) · **Spec:** [../../backend/02-kyc-identity-verification.md](../../backend/02-kyc-identity-verification.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [ONB-2](../../../requirements.md#11-onboarding--kyc) | CNIC images via pre-signed S3 URL, never through the API; OCR fields editable |
| ONB-3 | Liveness via vendor; 3 failures → `manual_review`, not rejection |
| ONB-4 | NADRA match; mismatch → `rejected` with reason code; NADRA down → `pending_external` + auto retry |
| ONB-5 | Sanctions/PEP screening of every applicant; hit → `manual_review` + back-office alert |
| ONB-6 | On approval: partner account opened, ledger account mirrored, push + SMS |

State machine: `started → documents_submitted → checks_running → (approved | rejected | manual_review | pending_external)` ([architecture.md §5.2](../../../architecture.md#52-onboarding)).
Endpoints: `POST /v1/onboarding/kyc`, `GET /v1/onboarding/kyc/{caseId}`, webhook `/hooks/kyc/{vendor}`.

## 2. Test approach

| Level | What | Where |
|---|---|---|
| Unit | `KycStateMachine` (all legal + illegal transitions), reason-code mapper (vendor → `ID_UNREADABLE`, `LIVENESS_FAILED`, `NADRA_MISMATCH`, `SANCTIONS_HIT`), decision policy (auto-approve rules), retry backoff schedule | `test/unit/kyc/` |
| Integration | Testcontainers Postgres + Redis + LocalStack S3; BullMQ worker running in-process; mock `NadraAdapter`, `KycVerificationAdapter`, `CoreBankingAdapter` | `test/integration/kyc/` |
| API e2e | Onboarding-token auth, BOLA on caseId, webhook HMAC/IP checks | `test/e2e/kyc/` |
| Contract | eKYC vendor sandbox (applicant, SDK token, webhook payload), NADRA sandbox test CNICs | `tests/contract/kyc/`, `tests/contract/nadra/` |

## 3. Fixtures and mock adapters

- `kycCaseFactory({ status })`, `applicantFactory()` with sandbox test CNICs (never real).
- `MockNadraAdapter`: `match`, `mismatch(name|photo)`, `timeout`, `5xx`, `unknown`.
- `MockKycVendor`: `livenessPass`, `livenessFail`, `idUnreadable`, `sanctionsHit`, `pepHit`; can emit signed webhooks (`emitWebhook(event, {badSignature?})`).
- `MockCoreBanking.openAccount`: `success(partnerRef, iban)`, `fail`, `timeout`.
- LocalStack bucket `kyc-docs` with SSE-KMS; helper `s3.head(key)`.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-KYC-01 | Create case | Valid onboarding token | `POST /kyc` | `201 {caseId, uploadUrls{front,back,selfie}, sdkToken}`; case `started`; URLs expire ≤ 5 min, PUT-only, content-type + max size bound | I | P0 | — |
| TC-BE-KYC-02 | Upload bypass | — | POST image bytes to API | `413/400`; API has no upload route accepting images | A | P0 | — |
| TC-BE-KYC-03 | Document submission | Objects present in S3 | `documents_submitted` event | `kyc_documents` rows with `s3_key`, `sha256`; status `documents_submitted` | I | P0 | — |
| TC-BE-KYC-04 | Missing back image | Only front uploaded | submit | `422 DOCUMENT_MISSING`; status unchanged | A | P0 | — |
| TC-BE-KYC-05 | OCR edited fields | Applicant changes name | submit with edited fields | Both OCR and user values stored; NADRA checked against user values; diff flagged in `kyc_checks.raw` | I | P1 | — |
| TC-BE-KYC-06 | Full auto-approve | NADRA match, liveness pass, sanctions clear | run checks | `approved`; `openAccount` called once; `accounts` + `account_holders(owner)` + `ledger_accounts` + `account_balances(0)` rows; outbox `kyc.approved`, `account.opened` | I | P0 | TC-ONB-06 |
| TC-BE-KYC-07 | Notifications on approval | As above | relay outbox | push + SMS jobs queued once | I | P0 | TC-ONB-06 |
| TC-BE-KYC-08 | NADRA mismatch | Name mismatch | run | `rejected`, `reason=NADRA_MISMATCH`; no partner call; `kyc.rejected` event | I | P0 | TC-ONB-07 |
| TC-BE-KYC-09 | NADRA timeout | Adapter timeout | run | `pending_external`; retry job scheduled with backoff (1m,5m,15m,…≤24h) | I | P0 | TC-ONB-08 |
| TC-BE-KYC-10 | NADRA recovers | `pending_external` | retry job, adapter `match` | continues to `approved` | I | P0 | TC-ONB-08 |
| TC-BE-KYC-11 | NADRA down 24 h | Always timeout, clock +24h | — | `manual_review` with `NADRA_UNAVAILABLE` | I | P1 | — |
| TC-BE-KYC-12 | Liveness fails ×3 | Vendor `livenessFail` ×3 | — | `manual_review` (not rejected) | I | P1 | TC-ONB-09 |
| TC-BE-KYC-13 | Liveness fails ×2 then pass | — | — | Continues; attempts counted | I | P1 | — |
| TC-BE-KYC-14 | Sanctions hit | `sanctionsHit` | — | `manual_review`; `monitoring_alerts`/review queue row; no account opened | I | P0 | TC-ONB-10 |
| TC-BE-KYC-15 | PEP hit | `pepHit` | — | `manual_review` with `PEP_MATCH` | I | P0 | — |
| TC-BE-KYC-16 | Duplicate CNIC | Customer with same `cnic_hash` | submit | `409 DUPLICATE_CNIC`; generic message; existing customer guided to device change | A | P0 | TC-ONB-11 |
| TC-BE-KYC-17 | Illegal transition | Case `approved` | force `checks_running` / re-submit | `409 STATE_CONFLICT`; `payment_events`-style history unchanged | U | P0 | — |
| TC-BE-KYC-18 | All transitions table | Unit | iterate matrix | Only allowed edges succeed | U | P0 | — |
| TC-BE-KYC-19 | Partner account open fails | `openAccount fail` | approve | Case stays `approved`, account `opening_failed`; retry job; no ledger account until partner ref exists | I | P0 | — |
| TC-BE-KYC-20 | Partner account timeout | `timeout` | approve | Idempotent retry with same `caseId` reference; exactly one account | I | P0 | — |
| TC-BE-KYC-21 | Webhook valid | Signed event | POST `/hooks/kyc/vendor` | `200` after persisting; `UNIQUE(source,event_id)` row; processed async | I | P0 | — |
| TC-BE-KYC-22 | Webhook duplicate | Same event twice | — | Second `200`, no-op; one `kyc_checks` row | I | P0 | — |
| TC-BE-KYC-23 | Webhook forged | Bad HMAC / unknown IP | — | `401`; nothing stored | A | P0 | TC-SEC-14 |
| TC-BE-KYC-24 | Webhook out of order | `completed` before `started` | — | State machine ignores stale event; final state correct | I | P1 | — |
| TC-BE-KYC-25 | Status polling BOLA | Applicant B token | `GET /kyc/{A.caseId}` | `404` | A | P0 | TC-SEC-01 |
| TC-BE-KYC-26 | Status response | Each status | GET | Customer-safe `status` + `nextAction`; no raw vendor data, no score | A | P0 | — |
| TC-BE-KYC-27 | Encryption at rest | After approve | read `customers` row | `cnic_enc` ciphertext, `cnic_hash` HMAC; plaintext absent | I | P0 | — |
| TC-BE-KYC-28 | S3 security | — | `head` objects | SSE-KMS, private ACL, no public URL | I | P0 | — |
| TC-BE-KYC-29 | Raw payload kept | Any check | — | `kyc_checks.raw` JSONB stored with PII masked fields as per policy | I | P1 | — |
| TC-BE-KYC-30 | Log masking | Full run | grep logs | No CNIC, name+DOB combos, image URLs with signatures | I | P0 | TC-SEC-09 |
| TC-BE-KYC-31 | Audit trail | Manual decision by staff | — | `audit_logs` row with actor staff, `kyc.override`, maker-checker approval id | I | P0 | TC-ADM-03 |
| TC-BE-KYC-32 | Outbox atomicity | Kill DB after status update before commit | — | No `kyc.approved` without status change and vice versa | I | P0 | TC-RES-01 |
| TC-BE-KYC-33 | Validation | Bad CNIC format `12345`, DOB future | submit | `400 VALIDATION_FAILED` | A | P0 | TC-SEC-10 |
| TC-BE-KYC-34 | Vendor contract | Sandbox | create applicant, fetch result | Mapped reason codes as expected | C | P1 | — |
| TC-BE-KYC-35 | NADRA contract | Sandbox CNICs | verify | match/mismatch mapping correct | C | P1 | — |

## 5. Example integration test

```ts
it('moves case to pending_external on NADRA timeout and recovers on retry', async () => {
  const s = await startStack({ clock: '2026-11-17T10:00:00Z' });
  s.mocks.nadra.mode('timeout');
  const { caseId } = await s.seed.kycCaseWithDocuments();
  await s.workers.drain('kyc-checks');
  expect((await s.db.kycCase(caseId)).status).toBe('pending_external');

  s.mocks.nadra.mode('match');
  s.clock.advance(60);
  await s.workers.drain('kyc-checks');
  const kc = await s.db.kycCase(caseId);
  expect(kc.status).toBe('approved');
  expect(await s.db.count('accounts', { customer_id: kc.customer_id })).toBe(1);
  expect(await s.db.outbox('kyc.approved')).toHaveLength(1);
});
```

## 6. Exit criteria

- P0 green; `kyc` branch coverage ≥ **80%**, state machine 100% of edges.
- Contract tests green nightly against both sandboxes before release.
