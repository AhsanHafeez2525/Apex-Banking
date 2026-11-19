# Backend 02 — KYC: CNIC, Selfie Liveness, NADRA, Sanctions & Account Opening

**Status:** Draft · **Phase:** 1 (MVP, P0) · **Requirement IDs:** ONB-2, ONB-3, ONB-4, ONB-5, ONB-6
**Owning modules:** `kyc` (cases, checks, documents) · `accounts` (customer + account creation) · `ledger` (mirror account)
**Related:** [requirements](../../requirements.md#11-onboarding--kyc) · [architecture §5.2](../../architecture.md#52-onboarding) ·
[api](../../api.md#onboarding--auth) · [database](../../database.md#4-core-tables-phase-1) ·
[integrations §2.2–2.4](../../integrations.md#22-kycverificationadapter) · [design issues](../design-issues.md)

---

## 1. What

After phone verification (feature 01), the customer captures the CNIC (front + back) and a liveness selfie through the
eKYC vendor SDK. The backend creates a **KYC case**, runs NADRA Verisys, liveness and sanctions/PEP checks
asynchronously, decides **auto-approve / reject / manual review / pending_external**, and on approval creates the
customer, opens the account at the partner core banking system and mirrors it into our ledger.

KYC is a **state machine** (CLAUDE.md rule 5). The decision is **never synchronous** from the app's point of view: the
app polls `GET /v1/onboarding/kyc/{caseId}` and also receives a push/SMS. This corrects the design, which shows an
instant "NADRA MATCHED 100%" with IBAN on the same screen (**DI-07**).

**In scope:** case creation, pre-signed uploads, vendor SDK token, webhooks, NADRA call, sanctions screening, decision
engine, manual-review hand-off to back-office (feature 14), customer/account creation, duplicate CNIC prevention.
**Out of scope:** device binding and PIN (03), video KYC (Phase 2), tiers (Phase 3).

## 2. Use cases

| Actor | Use case |
|---|---|
| New customer | Captures CNIC front/back → reviews/edits OCR fields → selfie → waits for result |
| eKYC vendor | Runs OCR + liveness, posts results by webhook (HMAC) |
| NADRA (via adapter) | Verifies CNIC number, name, DOB, issue date, photo |
| Sanctions provider (vendor) | Screens name + DOB against sanctions/PEP |
| Worker `kyc-checks` | Orchestrates checks, retries NADRA when down |
| Compliance officer (admin) | Reviews `manual_review` cases, approves/rejects with maker-checker for overrides |
| Partner core banking | Opens account, returns `partnerAccountRef`, IBAN |

**Main:** case → uploads → submit → checks pass → `approved` → account opened → push + SMS → app continues to device
binding & PIN (03).

**Alternates**
- A1 Blurry/glare image: rejected on device (TC-ONB-05); backend also rejects if vendor returns `ID_UNREADABLE`
  → case back to `started` for re-capture (max 3 document attempts).
- A2 Liveness fails ×3 → `manual_review`, **not** rejected (ONB-3, TC-ONB-09).
- A3 NADRA mismatch → `rejected` reason `NADRA_MISMATCH` (TC-ONB-07).
- A4 NADRA down → `pending_external`, retried with backoff up to 24 h then `manual_review` (TC-ONB-08).
- A5 Sanctions potential match → `manual_review` + monitoring alert in back-office (TC-ONB-10).
- A6 CNIC already linked to a customer → case `rejected` reason `DUPLICATE_CNIC`, app told to log in / device
  change (TC-ONB-11).
- A7 Customer edits OCR name/DOB → stored as `user_edited` fields; NADRA compares against the edited values and the
  OCR values are kept for audit.
- A8 Partner account opening fails → case stays `approved`, account opening job retried; customer sees "finalising".

## 3. Life cycle

### 3.1 KYC case state machine

```
started ──submit──► documents_submitted ──start──► checks_running ──┬──► approved ──► (account_opening → account_opened)
   ▲                                                               ├──► rejected
   └──── recapture (ID_UNREADABLE, ≤3) ◄───────────────────────────┤
                                                                   ├──► manual_review ──► approved | rejected
                                                                   └──► pending_external ──retry──► checks_running
                                                                             └─ 24 h ──► manual_review
```

| From | Event | To | Guard / side effects |
|---|---|---|---|
| `started` | `documents.submitted` | `documents_submitted` | front, back, selfie docs present with sha256 |
| `documents_submitted` | `checks.started` | `checks_running` | enqueue `kyc-checks` job |
| `checks_running` | all pass | `approved` | outbox `kyc.approved` |
| `checks_running` | NADRA mismatch / duplicate CNIC | `rejected` | reason code, outbox `kyc.rejected` |
| `checks_running` | liveness fail ×3, sanctions hit, low NADRA score | `manual_review` | back-office queue item |
| `checks_running` | NADRA timeout / 5xx | `pending_external` | retry schedule |
| `checks_running` | `ID_UNREADABLE` | `started` | `document_attempts++`; > 3 → `manual_review` |
| `pending_external` | retry | `checks_running` | backoff 1m, 5m, 15m, 1h, 3h … ≤ 24 h |
| `pending_external` | 24 h elapsed | `manual_review` | |
| `manual_review` | staff approve/reject | `approved` / `rejected` | overrides of an automated reject need maker-checker (ADM-3) |

Terminal: `approved`, `rejected`. Every transition inserts into `kyc_case_events`.

### 3.2 Account opening sub-flow (after `approved`)

`accounts` consumes `kyc.approved` (outbox, idempotent on case id):
1. Create `customers` row (`status = pending_activation`), `cnic_hash` UNIQUE guarantees no duplicate.
2. Call `CoreBankingAdapter.openAccount` (idempotency ref = caseId) → `partnerAccountRef`, IBAN.
3. Insert `accounts` (status `active`), `account_holders` (role `owner`).
4. `LedgerService.openCustomerAccount(accountId, 'PKR')` → `ledger_accounts` + `account_balances` (0.0000).
5. Outbox `account.opened` → notifications (push + SMS "your account is open"), audit.
6. Onboarding session → `kyc_decided`; customer activates after PIN set (feature 03).

### 3.3 Sequence

```
App            API(kyc)               DB                   S3        Vendor SDK/API      Worker(kyc-checks)   NADRA
 | POST /v1/onboarding/kyc (onboardingToken)
 |------------>| create case(started) ->|
 |             | presign 3 PUT URLs ------------------->|
 |             | vendor.createApplicant + sdkToken ---------------->|
 |<-- 201 {caseId, uploads[], sdkToken}
 | PUT images -------------------------------------------->|
 | SDK liveness ------------------------------------------------------->|
 | POST /v1/onboarding/kyc/{id}/submit {ocrFields, docs sha256}
 |------------>| status=documents_submitted, enqueue ------------------------------->|
 |<-- 202 {status:"checks_running"}                                   webhook ---->| /hooks/kyc/{vendor}
 |                                                                                 | NADRA verify ------->|
 |                                                                                 | sanctions screen
 |                                                                                 | decide → approved
 |                                                                                 | outbox kyc.approved
 |                                       accounts consumer → partner openAccount → ledger mirror → account.opened
 | GET /v1/onboarding/kyc/{id}  (poll every 3-5 s, or push)
 |<-- 200 {status:"approved", account:{maskedIban, raastId}, next:"device_bind"}
```

## 4. UI contract

| Screen | Data needed | States |
|---|---|---|
| 04 CNIC scan (front **and back**, **DI-06**) | `uploads[]` URLs, max size, content type | capturing, uploading (progress), upload failed (retry), recapture requested (`ID_UNREADABLE`) |
| OCR review / edit (missing in design, **DI-06**) | `ocrFields` returned by vendor result via `GET …/kyc/{id}` | editable name, father/husband name, DOB, CNIC no., issue/expiry date |
| 05 Selfie liveness | `sdkToken` | in progress, failed (attempts left), manual review |
| KYC status (missing, **DI-07**) | `status`, `reasonCode`, `nextSteps`, `estimatedWait` | checks running, pending_external ("in progress"), manual_review ("we're reviewing, up to 24 h"), rejected (reason + what to do), approved (masked IBAN, Raast ID) |

The account IBAN/Raast ID is only returned when the case is `approved` **and** `account_opened`. IBAN is always
masked in this response (`PK** APEX **** **** **** 4829`) — full IBAN shown later in Profile behind auth.

## 5. API

All endpoints require `Authorization: Bearer <onboardingToken>` (`OnboardingTokenGuard`), `X-Request-Id`.

### 5.1 `POST /v1/onboarding/kyc` — create (or resume) case
Headers: `Idempotency-Key` (resource-creating POST). Request: `{}` (no body fields; customer data comes later).
Response `201`:
```json
{
  "caseId": "0193f2a0-…",
  "status": "started",
  "uploads": [
    { "type": "cnic_front", "url": "https://s3…", "method": "PUT", "headers": {"Content-Type":"image/jpeg"}, "expiresIn": 300, "maxBytes": 5242880 },
    { "type": "cnic_back",  "url": "https://s3…", "method": "PUT", "expiresIn": 300, "maxBytes": 5242880 },
    { "type": "selfie",     "url": "https://s3…", "method": "PUT", "expiresIn": 300, "maxBytes": 5242880 }
  ],
  "vendor": { "name": "kyc-vendor", "sdkToken": "…", "expiresIn": 900 }
}
```
If an open case exists for the session, it is returned (`200`) with fresh URLs. Errors: `409 STATE_CONFLICT`
(session already completed), `401 TOKEN_EXPIRED`.

### 5.2 `POST /v1/onboarding/kyc/{caseId}/uploads/refresh`
Returns new pre-signed URLs (URLs live 5 min). Rate limit 10 / case / hour.

### 5.3 `POST /v1/onboarding/kyc/{caseId}/submit`
```json
{
  "documents": [
    { "type": "cnic_front", "sha256": "9f…" },
    { "type": "cnic_back",  "sha256": "1a…" },
    { "type": "selfie",     "sha256": "c4…" }
  ],
  "identity": {
    "cnicNumber": "3520112345679",
    "fullName": "HAMZA TARIQ",
    "fatherOrHusbandName": "TARIQ MAHMOOD",
    "dateOfBirth": "1995-04-12",
    "cnicIssueDate": "2019-06-01",
    "cnicExpiryDate": "2029-06-01",
    "gender": "M",
    "editedFields": ["fatherOrHusbandName"]
  },
  "address": { "line1": "…", "city": "Lahore", "province": "Punjab" },
  "occupation": "salaried", "sourceOfFunds": "salary", "expectedMonthlyTurnover": "100000_500000",
  "pepSelfDeclared": false
}
```
Validation: `cnicNumber` `^[0-9]{13}$` + checksum-free format; DOB ⇒ age ≥ 18; expiry ≥ today; each document
exists in S3 with matching sha256 and content type `image/jpeg|image/png`, ≤ 5 MB. Response `202 {status:
"checks_running"}`. Errors: `400 VALIDATION_FAILED`, `409 STATE_CONFLICT` (not in `started`),
`422 DOCUMENT_MISSING`, `422 UNDERAGE`.

### 5.4 `GET /v1/onboarding/kyc/{caseId}`
```json
{
  "caseId": "0193f2a0-…",
  "status": "manual_review",
  "reasonCode": null,
  "nextSteps": "We are reviewing your details. This usually takes less than 24 hours.",
  "ocrFields": { "fullName": "HAMZA TARIQ", "cnicNumber": "35201*****679" },
  "documentAttemptsRemaining": 2,
  "account": null,
  "next": null,
  "updatedAt": "2026-11-17T10:15:00Z"
}
```
On approval + account opened: `account: { "maskedIban": "PK** …4829", "raastId": "0300*****67" }, next:
"device_bind"`. Reason codes: `ID_UNREADABLE`, `LIVENESS_FAILED`, `NADRA_MISMATCH`, `SANCTIONS_HIT`,
`DUPLICATE_CNIC`, `UNDERAGE`, `ID_EXPIRED`. Rate limit 60 / min / case (polling). `404` if not caller's case.

### 5.5 Webhook `POST /hooks/kyc/{vendor}`
HMAC-SHA256 signature header + IP allowlist; body persisted to `inbound_webhooks` with `UNIQUE(source,
event_id)`, reply `200` immediately, processed by worker (integrations §4). Unknown/invalid signature → `401`,
nothing stored (TC-SEC-14).

## 6. Data model

```sql
CREATE TABLE kyc_cases (
  id                    uuid PRIMARY KEY,
  onboarding_session_id uuid NOT NULL,
  customer_id           uuid,                         -- set after account opening
  status                text NOT NULL CHECK (status IN ('started','documents_submitted','checks_running',
                          'approved','rejected','manual_review','pending_external')),
  reason_code           text,
  tier_requested        smallint NOT NULL DEFAULT 1,
  cnic_hash             bytea,                        -- HMAC for duplicate lookup
  identity_enc          bytea,                        -- submitted identity JSON, KMS envelope
  document_attempts     smallint NOT NULL DEFAULT 0 CHECK (document_attempts <= 3),
  external_retry_count  smallint NOT NULL DEFAULT 0,
  next_retry_at         timestamptz,
  decided_by            uuid,                         -- staff user or NULL (system)
  decided_at            timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX kyc_cases_open_per_session ON kyc_cases (onboarding_session_id)
  WHERE status NOT IN ('approved','rejected');
CREATE INDEX kyc_cases_retry_idx ON kyc_cases (next_retry_at) WHERE status = 'pending_external';
CREATE INDEX kyc_cases_review_idx ON kyc_cases (created_at) WHERE status = 'manual_review';

CREATE TABLE kyc_checks (
  id uuid PRIMARY KEY, case_id uuid NOT NULL REFERENCES kyc_cases(id),
  type text NOT NULL CHECK (type IN ('ocr','liveness','nadra','sanctions','pep','duplicate')),
  attempt smallint NOT NULL DEFAULT 1,
  vendor_ref text, result text NOT NULL CHECK (result IN ('pass','fail','review','error')),
  score numeric(5,2), reason_code text, raw jsonb,      -- raw vendor payload (PII-minimised, encrypted fields)
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX kyc_checks_case_idx ON kyc_checks (case_id, created_at);

CREATE TABLE kyc_documents (
  id uuid PRIMARY KEY, case_id uuid NOT NULL REFERENCES kyc_cases(id),
  type text NOT NULL CHECK (type IN ('cnic_front','cnic_back','selfie')),
  s3_key text NOT NULL, sha256 char(64) NOT NULL, content_type text NOT NULL, size_bytes int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (case_id, type, sha256)
);

CREATE TABLE kyc_case_events (                          -- state history (append-only)
  id uuid PRIMARY KEY, case_id uuid NOT NULL, from_status text, to_status text NOT NULL,
  actor_type text NOT NULL, actor_id uuid, data jsonb, created_at timestamptz NOT NULL DEFAULT now()
);

-- accounts module (see database.md §4): customers.cnic_hash UNIQUE, phone_hash UNIQUE,
-- accounts(partner_account_ref UNIQUE, iban_enc, product_code, currency CHAR(3), status), account_holders(role='owner')
```
- S3: bucket `kyc-documents` (SSE-KMS, private, versioned, object lock for retention), key
  `kyc/{caseId}/{type}/{uuid}.jpg`. Pre-signed PUT 5 min, conditions: content-type, content-length-range.
- Redis: `kyc:poll:{caseId}` cached status 2 s to absorb polling.

## 7. Module internals

```
modules/kyc/
  kyc.controller.ts           # /v1/onboarding/kyc*
  kyc-webhook.controller.ts   # /hooks/kyc/:vendor
  kyc.service.ts              # create/resume, submit, status view
  kyc.state-machine.ts        # transitions table above; throws STATE_CONFLICT on illegal moves
  kyc-decision.service.ts     # pure function: checks[] → decision (unit-tested matrix)
  kyc.repository.ts
  jobs/kyc-checks.processor.ts       # orchestrates NADRA + sanctions after vendor result
  jobs/kyc-external-retry.processor.ts  # claims pending_external with FOR UPDATE SKIP LOCKED
  dto/  events/kyc-approved.event.ts  events/kyc-rejected.event.ts
modules/accounts/
  consumers/kyc-approved.consumer.ts  # creates customer, opens partner account, ledger mirror
  accounts.service.ts  accounts.repository.ts
integrations/kyc-vendor/  kyc-vendor.adapter.ts (KycVerificationAdapter) · .real.ts · .mock.ts
integrations/nadra/       nadra.adapter.ts (NadraAdapter) · .real.ts · .mock.ts
integrations/core-banking/ core-banking.adapter.ts (openAccount …) · .real.ts · .mock.ts
```
- DI tokens: `KYC_VENDOR_ADAPTER`, `NADRA_ADAPTER`, `CORE_BANKING_ADAPTER`; chosen by config per environment.
- **Decision matrix** (`kyc-decision.service.ts`):

| NADRA | Liveness | Sanctions | Duplicate | Decision |
|---|---|---|---|---|
| match (score ≥ 0.85) | pass | clear | no | `approved` |
| mismatch | any | any | no | `rejected` NADRA_MISMATCH |
| any | any | any | yes | `rejected` DUPLICATE_CNIC |
| match | fail ×3 | clear | no | `manual_review` |
| match | pass | potential hit | no | `manual_review` (+ monitoring alert) |
| 0.70 ≤ score < 0.85 | pass | clear | no | `manual_review` |
| timeout / 5xx | — | — | — | `pending_external` |

- Mock adapters use sandbox identity ranges: CNIC ending `…0001` match, `…0002` mismatch, `…0003` timeout,
  name "SANCTION TEST" → hit (mirrors TC-ONB-06…10).
- Events published: `kyc.approved`, `kyc.rejected`, `kyc.manual_review_requested`, `account.opened`.
  Consumed: `kyc.approved` (accounts), `account.opened` (notifications, audit, ledger already done in-tx).
- Config: `KYC_NADRA_MATCH_THRESHOLD=0.85`, `KYC_REVIEW_THRESHOLD=0.70`, `KYC_MAX_DOC_ATTEMPTS=3`,
  `KYC_LIVENESS_MAX_FAILS=3`, `KYC_EXTERNAL_RETRY_MAX_H=24`, `KYC_UPLOAD_URL_TTL_S=300`.

## 8. Failure handling & edge cases

| Case | Handling |
|---|---|
| Webhook duplicates / out of order | `UNIQUE(source,event_id)`; state machine ignores events not valid for current state |
| Webhook never arrives | Worker polls `getResult` after 10 min for cases stuck in `checks_running` |
| NADRA down | `pending_external`, retries with backoff; circuit breaker opens after 5 failures/min |
| Partner `openAccount` timeout | Retry with same idempotency ref (case id); never create a second partner account; alert after 1 h |
| Two parallel submits | `SELECT … FOR UPDATE` on the case row; second gets `409 STATE_CONFLICT` |
| Same CNIC in two simultaneous sessions | `customers.cnic_hash` UNIQUE → second consumer fails → case `rejected DUPLICATE_CNIC` |
| Image never uploaded | Submit rejects `DOCUMENT_MISSING` (HEAD on S3 key + sha256 metadata) |
| Expired CNIC | `rejected ID_EXPIRED` with next steps (renew at NADRA) |
| Abandoned case | Session expiry 24 h → case closed; S3 objects kept per retention policy, not deleted early |

## 9. Observability & audit

- Logs mask CNIC (`35201*****679`), names truncated to initials in debug logs; vendor raw payloads never logged.
- Metrics: `kyc_cases_total{status}`, `kyc_auto_approval_rate`, `kyc_decision_latency_seconds`,
  `nadra_latency_seconds`, `nadra_errors_total`, `kyc_pending_external_gauge`, `account_opening_failures_total`.
- Alerts: pending_external > 50 or older than 6 h; account opening failures; manual review queue > SLA.
- Audit actions: `kyc.case_created`, `kyc.documents_submitted`, `kyc.check_completed`, `kyc.decided`,
  `kyc.manual_decision` (staff id, reason), `account.opened`.

## 10. Acceptance checklist

- [ ] Uploads via pre-signed URL only; images never pass through API — ONB-2
- [ ] Liveness ×3 fail → manual review — TC-ONB-09
- [ ] NADRA match → approved + account opened + push/SMS — TC-ONB-06
- [ ] NADRA mismatch → rejected `NADRA_MISMATCH` — TC-ONB-07
- [ ] NADRA down → pending_external, retried — TC-ONB-08
- [ ] Sanctions hit → manual review + back-office alert — TC-ONB-10
- [ ] Duplicate CNIC blocked — TC-ONB-11
- [ ] Webhook forgery rejected — TC-SEC-14
- [ ] BOLA on case id → 404 — TC-SEC-01
- [ ] Async status endpoint supports all UI states (DI-07)

## 11. Open questions

| # | Question | Owner |
|---|---|---|
| OQ-02-1 | eKYC vendor choice (Q6) — local NADRA-integrated vs international; affects whether NADRA is called by us or the vendor | Eng / Compliance |
| OQ-02-2 | Real-time vs batch partner account opening (E1) | Partner |
| OQ-02-3 | KYC document retention period (≥ 10 years?) and object-lock mode | Compliance |
| OQ-02-4 | Raast ID auto-registration at account opening — partner or us? | Partner |
