# Backend Security — 15 Ledger & Money Core (Ledger, Idempotency, Outbox, Limits, Reconciliation)

**Scope:** cross-cutting core behind ACC, TRF, BIL, CRD · **Modules:** `ledger`, `limits`, `infrastructure/{outbox,database}`, idempotency interceptor, reconciliation worker · **Phase:** 1 (P0)
**Related:** [database.md §3](../../../database.md#3-ledger-model-core) · [backend spec](../../backend/15-ledger-and-money-core.md) · [ADR-0002](../../../decisions/0002-postgresql-double-entry-ledger.md) · [testing.md §5.5, §6](../../../testing.md#55-ledger-core)

---

## 1. Scope

No public endpoints; exposed only through `LedgerService` (hold, settle, release, post, reverse, getBalances) and `LimitsService.check()`. Tables: `ledger_accounts`, `journal_entries`, `postings`, `account_balances`, `idempotency_keys`, `outbox_events`, `limit_rules`, `daily_usage`.

| Data | Class |
|---|---|
| Postings, balances | Financial (system of record mirror) |
| Idempotency stored responses | Security / may contain masked PII |
| Outbox payloads | Financial / PII (minimised, IDs + masked values) |
| DB credentials | Secret |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Tampering | Direct balance UPDATE | Bug or insider runs `UPDATE account_balances` | T9 | — |
| Tampering | Unbalanced entry | Postings don't sum to zero → money created | T8 | — |
| Tampering | Edit/delete history | `DELETE FROM postings` to hide fraud | T9 | — |
| Tampering | Race / deadlock leads to lost update | Concurrent holds | T8 | API6 |
| Tampering | Float rounding | JS number arithmetic | T8 | — |
| Repudiation | Missing event → no audit/notification | Event published outside transaction | T8 | — |
| Info disclosure | PII in outbox/Kafka later | Full account numbers in events | T10 | — |
| Tampering | Reconciliation drift unnoticed | Partner mirror diverges | T8 | — |
| Elevation | Other modules writing ledger tables | `payments` repository inserts postings | — | — |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Single writer | Only `ledger` module has repositories for ledger tables; ESLint boundary rule (`no-restricted-imports`) + architecture test | V1.x |
| C2 | DB roles | Runtime role `app_api`: `INSERT, SELECT` on `journal_entries`, `postings`, `audit_logs`; `UPDATE` only on `account_balances` (via `LedgerService`) ; no DDL; migrations run as separate `app_migrator` role | V1.x, V14.x |
| C3 | Zero-sum | Deferred constraint trigger: `SUM(amount) = 0` per entry and currency at commit; ≥ 2 postings | — |
| C4 | Immutability | Trigger raising on UPDATE/DELETE of postings/journal entries (defence in depth beyond grants); corrections = reversal entries | — |
| C5 | Locking | `SELECT … FOR UPDATE` on `account_balances` in ascending `ledger_account_id`; `lock_timeout` 2 s; retry on serialization/deadlock (max 3) | — |
| C6 | Non-negative | Reject if `available_balance` < 0 after hold; CHECK constraint `available_balance >= 0` for customer accounts (no overdraft product) | — |
| C7 | Money type | `NUMERIC(19,4)` + `CHAR(3)`; app `Money` value object (decimal.js/dinero) — floats banned by ESLint rule on money paths | V5.x |
| C8 | Idempotency | `idempotency_keys (customer_id, key)` UNIQUE, `request_hash`, `response`, `status`, `expires_at` 24 h; insert-first pattern inside the same transaction as the business write | V11.x |
| C9 | Outbox | Business write + `outbox_events` row in same transaction; relay uses `FOR UPDATE SKIP LOCKED`; consumers idempotent on `event_id`; payloads carry IDs and masked values only | — |
| C10 | Limits | `limit_rules` data-driven; usage counted in locked `daily_usage` row within the hold transaction; no client-supplied limit | V11.1 |
| C11 | Nightly checks | Recompute balances from postings, compare to `account_balances`; ledger imbalance → SEV1 alert | — |
| C12 | Reconciliation | Daily compare with partner settlement report; mismatch → ops exception + block outgoing payments on that account | — |
| C13 | Audit | `ledger.entry_posted`, `ledger.reversal_posted`, `reconciliation.mismatch` | V7.2 |
| C14 | Secrets | DB credentials via Secrets Manager rotation; TLS to RDS with `sslmode=verify-full` | V9.x |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-LED-01 | Unbalanced entry | Insert postings +100/−90 in one tx | Commit fails | P0 | TC-LED-01 |
| TC-SEC-BE-LED-02 | Update posting as app role | `psql -U app_api -c "UPDATE postings SET amount=0"` | Permission denied | P0 | TC-LED-02 |
| TC-SEC-BE-LED-03 | Delete journal entry | `DELETE FROM journal_entries` as app role | Permission denied | P0 | TC-LED-02 |
| TC-SEC-BE-LED-04 | Trigger defence | As owner role in test, attempt UPDATE posting | Trigger raises | P1 | — |
| TC-SEC-BE-LED-05 | DDL at runtime | `app_api` runs `ALTER TABLE` | Permission denied | P0 | — |
| TC-SEC-BE-LED-06 | Negative balance race | 50 parallel holds exceeding balance | Balance never < 0 | P0 | TC-TRF-09 |
| TC-SEC-BE-LED-07 | Deadlock safety | 100 parallel A↔B transfers | No leaked deadlock errors; totals conserved | P0 | TC-LED-05 |
| TC-SEC-BE-LED-08 | Float drift | Sum 10 000 × 0.01 | Exactly 100.0000 | P0 | TC-LED-06 |
| TC-SEC-BE-LED-09 | Module boundary | Architecture test: imports of ledger schema outside `ledger/` | Fails build | P0 | — |
| TC-SEC-BE-LED-10 | Idempotency insert race | Same key in 20 parallel transactions | One business write | P0 | TC-TRF-07 |
| TC-SEC-BE-LED-11 | Outbox atomicity | Kill process after business write before commit | Neither row persists | P0 | TC-RES-01 |
| TC-SEC-BE-LED-12 | Outbox duplicates | Relay crash mid-batch, restart | Consumers process each event once | P0 | TC-RES-05 |
| TC-SEC-BE-LED-13 | Outbox PII | Inspect `outbox_events.payload` | No full account/CNIC/phone | P0 | TC-SEC-09 |
| TC-SEC-BE-LED-14 | Balance recompute | Inject mismatch, run nightly job | SEV1 alert fired | P0 | TC-LED-04 |
| TC-SEC-BE-LED-15 | Reconciliation block | Seed partner mismatch | Outgoing payments on that account blocked | P0 | — |
| TC-SEC-BE-LED-16 | Reversal | Reverse completed payment | New reversal entry; original untouched | P0 | TC-LED-03 |
| TC-SEC-BE-LED-17 | Limit counter race | Parallel transfers across daily limit | Total ≤ limit | P0 | TC-TRF-06 |
| TC-SEC-BE-LED-18 | DB TLS | Connect without TLS | Refused | P1 | — |

## 5. Monitoring & detection

- SEV1 alerts: ledger imbalance ≠ 0, recompute mismatch, reconciliation mismatch.
- Metrics: lock wait time, deadlock retries, outbox lag (> 1 min alert), idempotency conflict rate.
- Kill switches: freeze customer (blocks holds), disable rails.

## 6. Release checklist

- [ ] DB grants and immutability triggers in reviewed migrations
- [ ] Concurrency suite (Testcontainers) green
- [ ] Nightly recompute and reconciliation jobs scheduled with alerting
- [ ] Float-ban lint rule active on money paths
