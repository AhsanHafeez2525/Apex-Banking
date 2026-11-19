# Backend 07 — Beneficiaries & Title Fetch

**Status:** Draft · **Phase:** 1 (MVP, P0) · **Requirement IDs:** TRF-7 (+ title fetch for TRF-2/TRF-3)
**Owning module:** `beneficiaries` · **Depends on:** `payments` adapters (title fetch), `challenges` (step-up), `limits` (cooling-off)
**Related:** [requirements](../../requirements.md#14-transfers) · [api](../../api.md#transfers--beneficiaries) ·
[integrations §2.1](../../integrations.md#21-paymentrailadapter) · [security §8](../../security.md#8-fraud-and-transaction-security) ·
[transfers](08-transfers.md) · [design issues](../design-issues.md)

---

## 1. What

Customers save payees (another account in our bank, any Pakistani bank account/IBAN via IBFT, or a Raast ID /
IBAN via Raast). Before saving, the backend performs a **title fetch** (account-holder name lookup) so the user can
confirm the right person (Confirmation-of-Payee style, threat T2). Adding a beneficiary is a security-relevant action:
it is device-signed, may require an OTP step-up (`428`), and starts a **cooling-off period** (default 6 h,
configurable) during which transfers to that payee have a reduced limit. Edit (nickname) and delete are supported.

The design shows title fetch inline on the transfer screen but no beneficiary list, add form, bank picker or
cooling-off notice (**DI-14**, **DI-22**); this spec provides the APIs for those screens.

**In scope:** title fetch endpoint, bank directory, add/list/edit/delete, cooling-off, duplicate detection,
mismatch warning data, last-used ordering. **Out of scope:** the transfer itself (08), contacts upload (never — the
app resolves contacts locally and calls title fetch per number).

## 2. Use cases

| Actor | Use case |
|---|---|
| Customer | Adds "Usman (HBL)" by Raast ID 03009876543 → sees title "MUHAMMAD USMAN KHAN" → saves with nickname |
| Customer | Adds an IBFT payee by IBAN → bank derived from IBAN → title fetched |
| Customer | Sends money to a saved payee (list sorted by last used) |
| Customer | Renames or deletes a payee |
| Customer | Pays a one-off new account without saving → title fetch still required (feature 08, `saveAsBeneficiary=false`) |
| Fraud rule engine | "New beneficiary + large transfer" rule uses `created_at` / `cooling_until` (ADM-5) |
| Attacker | Scrapes names via title fetch → rate-limited per customer/device/IP (T6, TC-SEC-12) |

**Alternates:** account not found (`TITLE_NOT_FOUND`) · rail down (`UPSTREAM_UNAVAILABLE`, user can retry; save not
allowed without a title) · user-typed name differs from fetched title → `nameMatch: "mismatch"` warning
(TC-TRF-12) · duplicate payee → `409 BENEFICIARY_EXISTS` returning existing id · own account as payee → rejected
(use own-account transfer) · OTP required (`428`).

## 3. Life cycle

### 3.1 Title fetch token
Title fetch returns a short-lived **`titleToken`** (signed, 10 min) binding `{rail, accountHash, bankCode, title}`.
Adding a beneficiary or making a one-off transfer must present a valid `titleToken`, so the client cannot invent a
title.

### 3.2 Beneficiary state

| From | Event | To | Notes |
|---|---|---|---|
| — | add (challenge passed) | `cooling` | `cooling_until = now + BENEFICIARY_COOLING_H` |
| `cooling` | time passes | `active` | computed (`cooling_until <= now()`), no job needed |
| `cooling`/`active` | edit nickname | same | audit |
| `cooling`/`active` | delete | `deleted` | soft delete (`deleted_at`) — payments keep referencing it |
| `deleted` | re-add same account | `cooling` (new row) | cooling restarts (prevents bypass by delete/re-add) |

### 3.3 Sequence

```
App                         API(beneficiaries)             payments.RailAdapter / Ledger      DB          challenges
 | POST /v1/title-fetch {rail, accountOrRaastId, bankCode?}
 |-------------------------->| rate limit, normalise, validate IBAN checksum
 |                           | intra-bank? → AccountsService.lookupTitle
 |                           | else adapter.titleFetch ---------->|
 |                           |<---------------- {title, maskedAccount}
 |<-- 200 {title, maskedAccount, bank, titleToken, nameMatch?}
 | POST /v1/beneficiaries {titleToken, nickname}  (Idempotency-Key, device signature)
 |-------------------------->| verify titleToken, duplicate check ------------------------->|
 |                           | ChallengesService.require('beneficiary_add', payloadHash) ---------------------->|
 |<-- 428 {challengeId, methods:["otp"]}
 | POST /v1/challenges/{id}/otp {code} → approved
 | POST /v1/beneficiaries (same Idempotency-Key + X-Challenge-Id)
 |-------------------------->| BEGIN insert beneficiary(cooling), consume challenge, outbox beneficiary.added COMMIT
 |<-- 201 {id, title, nickname, coolingUntil, coolingLimit}
                              outbox → notifications (security alert "new payee added"), audit, monitoring
```

## 4. UI contract

| Screen | Endpoint | Data / states |
|---|---|---|
| Beneficiaries list (missing, **DI-22**) | `GET /v1/beneficiaries` | avatar initials, nickname, title, bank, masked account, cooling badge with time left; empty state |
| Add payee form (missing, **DI-14**) | `GET /v1/banks`, `POST /v1/title-fetch` | rail selector (Raast ID / IBAN / account in our bank), bank picker, fetching, title found (✓ TITLE FETCHED), not found, mismatch warning, rail unavailable |
| Save payee | `POST /v1/beneficiaries` | OTP sheet on 428, cooling-off notice ("Up to Rs 10,000 until 4:30 PM", values from API), duplicate → open existing |
| 09 Send money header | beneficiary object | title, bank, Raast ID **masked** in lists (`0300****543`) — full value only in the add confirmation |
| Edit / delete | `PATCH`, `DELETE` | rename, confirm delete |

## 5. API

Auth: access JWT + `X-Device-Id`; `X-Device-Signature` on POST/PATCH/DELETE. Ownership in every query → foreign
id 404.

### 5.1 `GET /v1/banks`
`{ "data": [{ "code": "HABB", "name": "HBL", "imd": "588974", "rails": ["ibft","raast"], "logoUrl": "…" }] }` —
cached 24 h (ETag). Bank directory synced daily from partner/1LINK.

### 5.2 `POST /v1/title-fetch`
```json
{ "rail": "raast", "accountOrRaastId": "03009876543", "bankCode": null, "expectedName": "Usman Khan" }
```
| Field | Rule |
|---|---|
| `rail` | `intra` \| `raast` \| `ibft` |
| `accountOrRaastId` | Raast ID: `^03[0-9]{9}$` (mobile) or IBAN `^PK[0-9]{2}[A-Z]{4}[0-9]{16}$` with ISO 7064 mod-97 check; IBFT account: `^[0-9]{6,20}$` + `bankCode` required unless IBAN |
| `bankCode` | from `/v1/banks`, required for non-IBAN IBFT |
| `expectedName` | optional ≤ 64 chars; used only to compute `nameMatch` |

Response `200`:
```json
{
  "title": "MUHAMMAD USMAN KHAN",
  "maskedAccount": "0300****543",
  "bank": { "code": "HABB", "name": "HBL" },
  "rail": "raast",
  "nameMatch": "partial",
  "titleToken": "tt_eyJ…",
  "titleTokenExpiresIn": 600
}
```
`nameMatch`: `match` | `partial` | `mismatch` | `not_checked` (normalised token comparison, Jaro-Winkler ≥ 0.9 =
match). Errors: `422 TITLE_NOT_FOUND`, `422 OWN_ACCOUNT`, `503 UPSTREAM_UNAVAILABLE`, `504 UPSTREAM_TIMEOUT`,
`429 RATE_LIMITED`.
Rate limits: 20 / hour / customer, 10 / 10 min / device, 100 / hour / IP; failures (not found) count double to slow
enumeration. Responses for not-found are identical in shape and timing.

### 5.3 `GET /v1/beneficiaries`
Query `rail?`, `q?` (nickname/title search), `limit` ≤ 100, `cursor`. Sorted `last_used_at DESC NULLS LAST, created_at DESC`.
```json
{ "data": [{
  "id": "0193…", "rail": "raast", "nickname": "Usman", "title": "MUHAMMAD USMAN KHAN",
  "bank": { "code": "HABB", "name": "HBL" }, "maskedAccount": "0300****543",
  "status": "cooling", "coolingUntil": "2026-11-17T16:30:00Z",
  "coolingLimit": { "amount": "10000.00", "currency": "PKR" },
  "lastUsedAt": null, "createdAt": "2026-11-17T10:30:00Z" }],
  "nextCursor": null }
```

### 5.4 `POST /v1/beneficiaries`
Headers: `Idempotency-Key`, device signature, `X-Challenge-Id` (on retry). Body
`{ "titleToken": "tt_…", "nickname": "Usman" }` (`nickname` 1–32 chars, letters/digits/space/.-'; trimmed).
Response `201` = list item shape. Errors: `428 CHALLENGE_REQUIRED`, `409 BENEFICIARY_EXISTS` (`meta.beneficiaryId`),
`422 TITLE_TOKEN_EXPIRED`, `422 BENEFICIARY_LIMIT_REACHED` (max 200), `403` kill switch "new beneficiaries
disabled" → `503 FEATURE_DISABLED`.
Step-up policy (Phase 1): OTP **always** for a new beneficiary (in-app approval replaces it in Phase 2, AUTH-9).

### 5.5 `PATCH /v1/beneficiaries/{id}` · `DELETE /v1/beneficiaries/{id}`
PATCH body `{ "nickname": "Usman Bhai" }` only (account/title immutable; mass-assignment of other fields → 400).
DELETE → `204`, soft delete. Neither needs OTP; both audited and device-signed.

### 5.6 Exported service (for `payments`, `limits`)
`BeneficiariesService.getForPayment(customerId, beneficiaryId)` → `{ rail, accountDecrypted, bankCode, title,
coolingUntil }` and `markUsed(id, at)`. `LimitsService` applies `BENEFICIARY_COOLING_LIMIT` per transaction and
per cooling window; exceeding → `422 BENEFICIARY_COOLING_OFF` (TC-TRF-11) with `meta.remaining` and `meta.coolingUntil`.

## 6. Data model

```sql
CREATE TABLE beneficiaries (
  id            uuid PRIMARY KEY,
  customer_id   uuid NOT NULL,
  rail          text NOT NULL CHECK (rail IN ('intra','raast','ibft')),
  account_enc   bytea NOT NULL,                 -- IBAN / account / Raast ID, KMS envelope
  account_hash  bytea NOT NULL,                 -- HMAC(normalised) for duplicate lookup
  account_last4 char(4) NOT NULL,
  bank_code     text,
  title         text NOT NULL,                  -- from title fetch, never client-supplied
  nickname      text NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 32),
  title_fetched_at timestamptz NOT NULL,
  cooling_until timestamptz NOT NULL,
  last_used_at  timestamptz,
  deleted_at    timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX beneficiaries_unique_active ON beneficiaries (customer_id, rail, account_hash)
  WHERE deleted_at IS NULL;
CREATE INDEX beneficiaries_list_idx ON beneficiaries (customer_id, last_used_at DESC NULLS LAST)
  WHERE deleted_at IS NULL;

CREATE TABLE banks (
  code text PRIMARY KEY, name text NOT NULL, imd text, iban_bank_code char(4) UNIQUE,
  rails text[] NOT NULL, active boolean NOT NULL DEFAULT true, updated_at timestamptz NOT NULL DEFAULT now()
);
```
Redis: `rl:title:{customerId}` 1 h · `rl:title:dev:{deviceId}` 10 min · `title:cache:{rail}:{accountHash}` 10 min
(avoid repeated network lookups; holds title only) · `banks:v{etag}` 24 h.

## 7. Module internals

```
modules/beneficiaries/
  beneficiaries.controller.ts      # /v1/beneficiaries CRUD
  title-fetch.controller.ts        # /v1/title-fetch, /v1/banks
  beneficiaries.service.ts         # add/list/edit/delete, getForPayment, markUsed
  title-fetch.service.ts           # validation, routing to rail adapter, name match, titleToken
  name-match.ts                    # normalisation (case, honorifics "MUHAMMAD/MOHAMMAD", spaces) + Jaro-Winkler
  iban.ts                          # PK IBAN parse + mod-97 (shared via packages/shared too)
  beneficiaries.repository.ts  banks.repository.ts
  jobs/bank-directory-sync.processor.ts   # daily
  events/beneficiary-added.event.ts  beneficiary-deleted.event.ts
  dto/
```
- Rail adapters (`RAAST_ADAPTER`, `IBFT_ADAPTER`) are **owned by `payments`** and exposed through
  `PaymentsRailGateway.titleFetch()` — `beneficiaries` does not import adapters directly.
- Mock adapter: Raast ID `03000000001` → "TEST USER ONE"; `03000000404` → not found; `03000000504` → timeout.
- Events: `beneficiary.added` (→ notifications security alert, audit, monitoring rule "new beneficiary + large
  transfer"), `beneficiary.deleted`, `beneficiary.renamed`.
- Config: `BENEFICIARY_COOLING_H=6`, `BENEFICIARY_COOLING_LIMIT=10000.0000`, `BENEFICIARY_MAX=200`,
  `TITLE_TOKEN_TTL_S=600`, `TITLE_FETCH_TIMEOUT_MS=5000`.

## 8. Failure handling & edge cases

| Case | Behaviour |
|---|---|
| Rail timeout on title fetch | `504 UPSTREAM_TIMEOUT`, no retry by server (read-only, user retries); circuit breaker per rail |
| Title changes later (account renamed) | Stored title kept; transfer re-fetches title for Raast/IBFT and warns if different (feature 08) |
| Delete then re-add to skip cooling | New row → cooling restarts |
| Parallel adds of same account | Unique partial index → second `409 BENEFICIARY_EXISTS` |
| Challenge reused for a different payee | payload hash mismatch → `403 CHALLENGE_MISMATCH` |
| Kill switch "disable new beneficiaries" (security §12) | `503 FEATURE_DISABLED` with friendly message; list/edit still work |

## 9. Observability & audit

- Logs: account/Raast ID masked (`0300****543`), titles not logged at info level.
- Metrics: `title_fetch_total{rail,result}`, `title_fetch_latency_seconds{rail}`, `beneficiary_added_total{rail}`,
  `name_mismatch_total`.
- Alerts: title-fetch not-found ratio > 30 % for a customer/device (scraping), rail error rate > 10 %.
- Audit: `beneficiary.title_fetched` (hash only), `beneficiary.added`, `beneficiary.renamed`, `beneficiary.deleted`.

## 10. Acceptance checklist

- [ ] Title shown before save; mismatch warning — TC-TRF-12
- [ ] Cooling-off reduced limit enforced — TC-TRF-11
- [ ] OTP step-up on add, retry with same key — TC-TRF-10
- [ ] Title-fetch rate limits — TC-SEC-12
- [ ] Foreign beneficiary id → 404 — TC-SEC-01
- [ ] Unknown fields (e.g. `title`, `coolingUntil`) rejected — TC-SEC-11
- [ ] Masked identifiers in list responses (DI-16 masking rule applied to payees)

## 11. Open questions

| # | Question | Owner |
|---|---|---|
| OQ-07-1 | Does the partner expose Raast alias lookup and IBFT title fetch with per-call fees? | Partner |
| OQ-07-2 | Cooling-off default 6 h and PKR 10,000 cooling limit — confirm with risk | Risk |
| OQ-07-3 | OTP on every new beneficiary vs only above a risk score in Phase 1 | Product / Security |
