# Backend Security — 06 e-Statements

**Feature:** ACC-5 · **Module:** `statements` (+ worker `statements.generate`) · **Phase:** 1 (P0)
**Related:** [security.md §7](../../../security.md#7-data-protection) · [backend spec](../../backend/06-e-statements.md) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `POST /v1/accounts/{id}/statements { month }` → 202, `GET /v1/statements/{id}`. Worker builds PDF from ledger data, stores in S3, emits `statement.ready`.

| Data | Class | Storage |
|---|---|---|
| Statement PDF (name, IBAN, all transactions) | PII + financial | S3 `statements/{customerId}/{statementId}.pdf`, SSE-KMS, private |
| Download URL | Secret | Pre-signed GET, ≤ 5 min, `response-content-disposition=attachment` |
| `statements` metadata | Internal | id, account_id, period, s3_key, sha256, status |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Info disclosure | BOLA on statement | `GET /statements/{otherId}` | T7 | API1 |
| Info disclosure | Leaked / long-lived URL | URL forwarded via WhatsApp | T10 | API8 |
| Tampering | Forged statement | User edits PDF for a visa application | — | — |
| DoS | Generation flooding | 24 months × 100 requests | T12 | API4 |
| Tampering | PDF injection | Merchant name with PDF/JS payload | T6 | API8 |
| Info disclosure | Statement in email in clear | SES email with attachment | T10 | API8 |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | BOLA | Create: account must belong to `:me`; read: `WHERE statements.id = :id AND account_id IN (my accounts)` → 404 | V4.2.1 |
| C2 | Input | `month` `YYYY-MM`, within last 24 months and not future; whitelist DTO | V5.1 |
| C3 | Idempotency / dedupe | `UNIQUE (account_id, period)` — repeat request returns existing statement; regeneration only if status `failed` | — |
| C4 | Rate limit | 10 requests/day/customer | V11.1 |
| C5 | URL | Generated only on `GET` when `ready`, TTL 300 s, single object key, attachment disposition | V8.3 |
| C6 | Storage | Private bucket, KMS key per environment, lifecycle: delete generated file after 30 days (re-generate on demand); metadata kept | V6.x |
| C7 | Integrity | Store SHA-256; PDF includes statement ID + verification reference; optional PAdES signature (Phase 2) so third parties can verify | V6.x |
| C8 | Safe rendering | Template engine escapes all text; fonts embedded; no JavaScript, links or embedded files in PDF | V5.3 |
| C9 | Worker | Reads ledger through `LedgerService` read API (module boundary); job idempotent on `statementId` | — |
| C10 | Email | If emailed, link to app only — never the PDF attachment | V8.x |
| C11 | Logging | Never log pre-signed URLs; log statement ID only | V7.1 |
| C12 | Audit | `statement.requested`, `statement.downloaded` (URL issued) | V7.2 |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-STM-01 | BOLA read | A `GET /statements/{B}` | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-STM-02 | BOLA create | A `POST /accounts/{B}/statements` | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-STM-03 | URL expiry | Download at 5 min 1 s | 403 from S3 | P0 | TC-ACC-06 |
| TC-SEC-BE-STM-04 | URL key swap | Edit key in URL to another customer's PDF | SignatureDoesNotMatch | P0 | — |
| TC-SEC-BE-STM-05 | Month out of range | `2020-01`, `2099-01`, `13-2026` | 400 | P1 | TC-SEC-10 |
| TC-SEC-BE-STM-06 | Flooding | 11 requests/day | 11th → 429 | P1 | TC-SEC-12 |
| TC-SEC-BE-STM-07 | Duplicate requests | Same month ×5 concurrently | One statement row, one job | P1 | — |
| TC-SEC-BE-STM-08 | PDF injection | Seed merchant name `) /JS (app.alert(1))` | Rendered as text; no JS objects in PDF (`qpdf --show-npages`, `pdfid`) | P1 | — |
| TC-SEC-BE-STM-09 | Bucket public | Anonymous GET on object | 403 | P0 | — |
| TC-SEC-BE-STM-10 | URL in logs | grep logs for `X-Amz-Signature` | Absent | P0 | TC-SEC-09 |
| TC-SEC-BE-STM-11 | Totals correct | Compare PDF totals to postings | Equal (integrity) | P0 | TC-ACC-05 |
| TC-SEC-BE-STM-12 | Not-ready URL | `GET` while `generating` | No URL field | P2 | — |
| TC-SEC-BE-STM-13 | Mass assignment | `{ month, s3Key: "../x" }` | 400 | P0 | TC-SEC-11 |

## 5. Monitoring & detection

- Alerts: statement generation failures > 5%, download URL issuance spikes per customer (data exfiltration via stolen session).
- Kill switch: disable statement generation (in-app banner).

## 6. Release checklist

- [ ] Bucket policy and lifecycle applied by Terraform
- [ ] PDF template reviewed for escaping
- [ ] URL TTL ≤ 300 s verified in staging
