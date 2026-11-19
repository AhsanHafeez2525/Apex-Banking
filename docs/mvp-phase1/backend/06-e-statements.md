# Backend 06 — e-Statements (PDF)

**Status:** Draft · **Phase:** 1 (MVP, P0) · **Requirement IDs:** ACC-5 (+ NOT-1 push on ready)
**Owning module:** `statements` · **Depends on:** `ledger` (postings via service), `accounts`, `notifications`
**Related:** [requirements](../../requirements.md#13-accounts) · [api](../../api.md#accounts--statements) ·
[database](../../database.md#4-core-tables-phase-1) · [design issues](../design-issues.md)

---

## 1. What

Customers request a statement for any of the **last 24 months**. Generation is **asynchronous**: the API returns
`202` with a statement id, a BullMQ worker builds the PDF from ledger data, stores it in S3 (SSE-KMS) and sends a push
notification. The app downloads it through a **signed URL valid for 5 minutes**. Statement totals must match the
ledger exactly (TC-ACC-05).

The design only has a "Download e-statement (PDF)" button on history with no month picker or generating state
(**DI-13**); this spec supports month selection, a list of past statements and async status.

**In scope:** request, dedupe, generation job, PDF content, storage, signed download, expiry, notification.
**Out of scope:** tax certificates (shown in design screen 41 — Phase 2 candidate), email delivery (optional SES, flag off).

## 2. Use cases

| Actor | Use case |
|---|---|
| Customer | Picks October 2026 → "Generating…" → push "Your statement is ready" → opens/shares PDF |
| Customer | Requests the same month again → gets the existing ready statement (no regeneration) |
| Customer | Opens an old link after 5 min → denied; app requests a fresh URL (TC-ACC-06) |
| Worker `statements` | Builds PDF from postings, computes opening/closing balance, uploads to S3 |
| Notifications | Sends push + inbox entry on `statement.ready` |

**Alternates:** month older than 24 months / future month → 422 · current month (partial) → allowed, labelled
"to date", regenerated on each request after 1 h · generation failed → status `failed`, user can retry.

## 3. Life cycle

| From | Event | To |
|---|---|---|
| — | request | `queued` |
| `queued` | worker picks (SKIP LOCKED) | `generating` |
| `generating` | uploaded + totals verified | `ready` (outbox `statement.ready`) |
| `generating` | error (attempts < 3) | `queued` (backoff) |
| `generating` | error (attempts = 3) | `failed` |
| `failed` | user retry | `queued` |
| `ready` | retention > 24 months | `expired` (S3 lifecycle) |

```
App               API(statements)            DB                  Queue/Worker            Ledger svc      S3        Notifications
 | POST /v1/accounts/{id}/statements {month:"2026-10"}  (Idempotency-Key)
 |---------------->| ownership, range check
 |                 | find existing (account, period) -->|
 |                 | insert statements(queued) -------->| + outbox
 |                 | enqueue job ------------------------------------>|
 |<-- 202 {statementId, status:"queued"}
 |                                                    | getStatementData(account, period) -->|
 |                                                    | render PDF (pdfmake), sha256
 |                                                    | PUT s3 --------------------------------------->|
 |                                                    | UPDATE ready + outbox statement.ready ------------------------->| push
 | GET /v1/statements/{id}
 |<-- 200 {status:"ready", download:{url, expiresIn:300}}
```

## 4. UI contract

| Screen | Endpoint | States |
|---|---|---|
| Statements screen (missing in design, **DI-13/DI-22**) — month list of last 24 months | `GET /v1/accounts/{id}/statements` | per month: not requested, queued/generating (spinner), ready (open/share), failed (retry) |
| History "Download e-statement" button | `POST …/statements` | month picker sheet → generating toast |
| Push "statement ready" deep link | `app://statements/{id}` | requires login; then `GET /v1/statements/{id}` |

The app must not cache the signed URL; it requests a new one each time it opens the file. The PDF is opened in an
in-app viewer and shared through the OS share sheet only on explicit user action.

## 5. API

Auth: access JWT + `X-Device-Id`. Ownership checked; foreign ids → 404.

### 5.1 `POST /v1/accounts/{accountId}/statements`
Headers: `Idempotency-Key`. Body `{ "month": "2026-10" }` (regex `^\d{4}-(0[1-9]|1[0-2])$`, within last 24 months
incl. current).
Response `202`:
```json
{ "statementId": "0193…", "status": "queued", "period": { "from": "2026-10-01", "to": "2026-10-31" } }
```
If a `ready` statement exists for a closed month → `200` with it. Errors: `422 PERIOD_OUT_OF_RANGE`,
`404 NOT_FOUND`, `429 RATE_LIMITED` (10 requests / hour / customer).

### 5.2 `GET /v1/accounts/{accountId}/statements`
`{ "data": [{ "statementId", "month": "2026-10", "status": "ready", "generatedAt" }] }` — last 24 months only.

### 5.3 `GET /v1/statements/{statementId}`
```json
{
  "statementId": "0193…", "accountId": "0193…", "month": "2026-10", "status": "ready",
  "download": { "url": "https://s3…X-Amz-Expires=300…", "expiresIn": 300, "contentType": "application/pdf", "sizeBytes": 184233 },
  "generatedAt": "2026-11-17T10:16:02Z"
}
```
`download` present only when `ready`; each call produces a fresh URL (audit `statement.downloaded`). Rate limit
30 / hour / customer. `@NoSessionTouch()` when polled.

## 6. Data model

```sql
CREATE TABLE statements (
  id            uuid PRIMARY KEY,
  account_id    uuid NOT NULL,
  customer_id   uuid NOT NULL,
  period_start  date NOT NULL,
  period_end    date NOT NULL,
  is_partial    boolean NOT NULL DEFAULT false,
  status        text NOT NULL CHECK (status IN ('queued','generating','ready','failed','expired')),
  attempts      smallint NOT NULL DEFAULT 0,
  s3_key        text,
  sha256        char(64),
  size_bytes    int,
  opening_balance numeric(19,4), closing_balance numeric(19,4),
  total_credits numeric(19,4), total_debits numeric(19,4),
  currency      char(3) NOT NULL,
  failure_code  text,
  generated_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (period_end >= period_start)
);
CREATE UNIQUE INDEX statements_one_closed_period ON statements (account_id, period_start)
  WHERE is_partial = false AND status IN ('queued','generating','ready');
CREATE INDEX statements_queue_idx ON statements (created_at) WHERE status = 'queued';
```
- S3 bucket `statements` (private, SSE-KMS, block public access), key `statements/{accountId}/{yyyy-mm}/{statementId}.pdf`.
  Lifecycle: delete after 25 months (statements can be regenerated from the ledger later if needed).
- Pre-signed GET: 300 s, `response-content-disposition=attachment; filename="statement-2026-10.pdf"`.

## 7. Module internals

```
modules/statements/
  statements.controller.ts      statements.service.ts      statements.repository.ts
  jobs/generate-statement.processor.ts   # BullMQ queue 'statements', concurrency 4 per worker
  render/statement.template.ts           # pdfmake document definition
  render/statement-renderer.ts           # builds PDF buffer
  events/statement-ready.event.ts  dto/
infrastructure/storage/s3.service.ts     # putObject, presignGet
```
- Data source: `LedgerService.getStatementData(ledgerAccountId, from, to)` returns opening balance, postings
  (amount, created_at, journal kind, reference) and closing balance. Counterparty labels come from
  `AccountsService` read model — `statements` never reads other modules' tables (rule 9).
- **Verification step** before `ready`: `opening + Σcredits − Σdebits == closing` and `closing ==` ledger balance at
  `period_end 23:59:59.999 PKT`; mismatch → `failed` with `TOTALS_MISMATCH` + SEV2 alert (never ship a wrong statement).
- Period boundaries in **Asia/Karachi** time zone, stored as UTC ranges.
- PDF content: bank/partner header (brand per Q3), customer name, masked CNIC, full IBAN (statement is an official
  document), period, opening/closing balances, transactions table with tabular figures, totals, page numbers,
  generation timestamp, document id + sha256 footer. Fonts embedded (Inter, Noto Nastaliq Urdu ready).
- Large months (> 5,000 rows) stream rows in batches of 1,000 to keep memory bounded.
- Events: publishes `statement.ready`, `statement.failed`; notifications consumes → push + inbox.
- Config: `STATEMENT_MAX_MONTHS=24`, `STATEMENT_URL_TTL_S=300`, `STATEMENT_JOB_ATTEMPTS=3`.

## 8. Failure handling & edge cases

| Case | Behaviour |
|---|---|
| Worker crash mid-generation | Job lock expires → retried; S3 key is per statement id so re-upload overwrites safely |
| Duplicate requests in parallel | Idempotency-Key + partial unique index → one statement |
| S3 down | Retry with backoff; status stays `generating` → `failed` after 3 |
| Totals mismatch | `failed TOTALS_MISMATCH`, alert, no file exposed |
| Account closed | Statements still available for the retention window |
| Expired URL | S3 returns 403 (TC-ACC-06); app calls `GET /v1/statements/{id}` again |

## 9. Observability & audit

- Logs: no IBAN/CNIC; statement id + account id only.
- Metrics: `statements_requested_total`, `statement_generation_seconds` (SLO p95 < 60 s), `statements_failed_total{code}`.
- Audit: `statement.requested`, `statement.generated`, `statement.downloaded` (each URL issuance).

## 10. Acceptance checklist

- [ ] Any of last 24 months; async 202; push when ready — ACC-5, TC-ACC-05
- [ ] PDF totals equal ledger — TC-ACC-05
- [ ] Signed URL expires after 5 min — TC-ACC-06
- [ ] Foreign statement id → 404 — TC-SEC-01
- [ ] Month list + generating/failed states for corrected UI (DI-13, DI-22)

## 11. Open questions

| # | Question | Owner |
|---|---|---|
| OQ-06-1 | Must statements be digitally signed (PAdES) for visa/embassy acceptance? | Compliance |
| OQ-06-2 | Partner may already produce official statements (`getStatementFile`) — use theirs or ours? | Partner |
| OQ-06-3 | Monthly auto-email of statements (SBP requirement?) | Compliance |
