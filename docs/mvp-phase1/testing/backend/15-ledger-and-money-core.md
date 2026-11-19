# Backend Test Plan — 15 Ledger and Money Core (cross-cutting)

**Modules / infra:** `ledger`, `common/money`, idempotency interceptor, outbox writer + relay, partner sync (incoming credits), reconciliation · **Spec:** [../../backend/15-ledger-and-money-core.md](../../backend/15-ledger-and-money-core.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Source | Covered |
|---|---|
| [CLAUDE.md rules 1–4](../../../../CLAUDE.md) | No floats; double-entry only via `LedgerService`; Idempotency-Key with UNIQUE; transactional outbox |
| [database.md §3](../../../database.md#3-ledger-model-core) | Zero-sum per entry & currency (deferred trigger), lock order, no negative available, insert-only postings, nightly recompute |
| [architecture.md §6](../../../architecture.md#6-ledger-mirror-vs-partner-core-banking) | Partner mirror; incoming movements posted; nightly reconciliation blocks outgoing payments on mismatch |
| [TRF-4](../../../requirements.md#14-transfers) | Idempotency 24 h |
| NFR data integrity | Ledger always balanced; RPO/RTO |

## 2. Test approach

- **Unit:** `Money` value object (decimal.js / big.js; add/sub/compare; currency mismatch throws; parse/format; banker's rounding policy where used), posting builder, lock-ordering helper.
- **Integration (Testcontainers real Postgres 16 — never in-memory):** constraint/trigger tests with raw SQL under the **app role**; concurrency with 2–100 parallel connections; outbox relay with `SKIP LOCKED`; reconciliation job with mock partner settlement file.
- **Property-based (fast-check):** random sequences of holds/settles/releases/reversals keep invariants.
- **Load:** k6 transfer runs end with zero-sum and recompute check (TC-PERF-02).
- **Migration tests:** apply all migrations from empty DB; schema snapshot; down-compat (expand/contract) check in CI.

## 3. Fixtures

- `ledgerAccounts.seed()` — customer accounts + internal `suspense:*`, `settlement:*`, `fees`.
- `appRoleConnection()` — connection as runtime role (no DDL, no UPDATE/DELETE on `postings`, `journal_entries`, `audit_logs`).
- `MockCoreBanking`: `listTransactions(since)`, `getStatementFile(date)` with scripted differences; webhook emitter for incoming credits (HMAC).

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-LED-01 | Zero-sum enforced | — | insert entry with postings +100 / −90 | commit fails (deferred trigger) | I | P0 | TC-LED-01 |
| TC-BE-LED-02 | Zero-sum per currency | — | +100 PKR / −100 USD | rejected | I | P0 | — |
| TC-BE-LED-03 | Single posting entry | — | 1 posting | rejected (≥ 2 postings) | I | P0 | — |
| TC-BE-LED-04 | Posting immutability | app role | `UPDATE postings` / `DELETE` | permission denied | I | P0 | TC-LED-02 |
| TC-BE-LED-05 | Journal immutability | app role | UPDATE/DELETE `journal_entries` | denied | I | P0 | TC-LED-02 |
| TC-BE-LED-06 | Balance only via service | static + DB | grep for `account_balances` writes outside `ledger` module; DB trigger/role check | none | U | P0 | rule 2 |
| TC-BE-LED-07 | Hold | 1,000 available | hold 400 | available 600, ledger 1,000 (or per model: suspense posting); one entry | I | P0 | — |
| TC-BE-LED-08 | Settle | hold 400 | settle | ledger 600, available 600 | I | P0 | — |
| TC-BE-LED-09 | Release | hold 400 | release | available back to 1,000 | I | P0 | TC-TRF-03 |
| TC-BE-LED-10 | Double settle | settled | settle again | `STATE_CONFLICT`; no postings | I | P0 | — |
| TC-BE-LED-11 | Release after settle | settled | release | rejected | I | P0 | — |
| TC-BE-LED-12 | Reversal | completed payment | reverse | new reversal entry; original untouched; balances restored | I | P0 | TC-LED-03 |
| TC-BE-LED-13 | Negative available blocked | 100 | hold 100.01 | `INSUFFICIENT_FUNDS`; rollback | I | P0 | TC-TRF-05 |
| TC-BE-LED-14 | Concurrent overspend | 100,000 | 2 × 70,000 parallel | one success; balance ≥ 0 | I | P0 | TC-TRF-09 |
| TC-BE-LED-15 | Deadlock safety | A↔B | 100 parallel transfers both directions | all complete/fail cleanly; no deadlock leaks (lock in `ledger_account_id` order); totals conserved | I | P0 | TC-LED-05 |
| TC-BE-LED-16 | Optimistic version | `account_balances.version` | concurrent updates | version increments monotonically; lost update impossible | I | P0 | — |
| TC-BE-LED-17 | Decimal precision | 10,000 × 0.01 | post | exact `100.0000` | U | P0 | TC-LED-06 |
| TC-BE-LED-18 | No floats in API | — | send `amount: 10.5` (number) | `400` | A | P0 | rule 1 |
| TC-BE-LED-19 | Money type | — | `Money.add(PKR, USD)` | throws | U | P0 | — |
| TC-BE-LED-20 | Column types | schema | inspect | all amount columns `numeric(19,4)` + `char(3)` currency; no `real/double/money` types (schema test) | U | P0 | rule 1 |
| TC-BE-LED-21 | Max amount | `999999999999999.9999` | post | ok; overflow beyond → rejected cleanly | U | P1 | — |
| TC-BE-LED-22 | Nightly recompute | seeded | run job | recomputed = `account_balances` | I | P0 | TC-LED-04 |
| TC-BE-LED-23 | Recompute detects drift | inject mismatch via superuser | run | alert raised; account flagged; outgoing payments blocked | I | P0 | TC-LED-04 |
| TC-BE-LED-24 | Global zero-sum check | after load | SQL `sum(amount) group by currency` | 0 | I | P0 | TC-PERF-02 |
| TC-BE-LED-25 | Property-based invariants | fast-check 500 runs | random ops | sum = 0; available ≤ ledger (no overdraft products); no negative | U/I | P0 | — |
| TC-BE-LED-26 | Idempotency UNIQUE | — | insert duplicate `(customer_id, idempotency_key)` | unique violation | I | P0 | rule 3 |
| TC-BE-LED-27 | Idempotency interceptor parallel | 10 parallel same key | — | 1 execution; others wait/return stored response or `409 IN_PROGRESS` per spec | I | P0 | TC-TRF-07 |
| TC-BE-LED-28 | Key + different body | — | — | `409 IDEMPOTENCY_CONFLICT` (body hash compared) | A | P0 | TC-TRF-08 |
| TC-BE-LED-29 | Stored response replay | completed | resend | byte-identical body + status | I | P0 | — |
| TC-BE-LED-30 | Failed request not cached as success | 500 mid-flight | retry same key | safe re-execution (no partial effects) | I | P0 | — |
| TC-BE-LED-31 | Outbox same transaction | rollback after business write | — | no outbox row | I | P0 | rule 4 |
| TC-BE-LED-32 | Outbox relay SKIP LOCKED | 2 relays | 1,000 events | each published once; `published_at` set | I | P0 | TC-RES-05 |
| TC-BE-LED-33 | Relay crash | crash after publish, before mark | restart | republished; consumers dedupe → effect once | I | P0 | TC-RES-05 |
| TC-BE-LED-34 | Outbox backlog | 100k unpublished | drain | no dupes; order per aggregate preserved | L | P1 | TC-RES-05 |
| TC-BE-LED-35 | Outbox cleanup | published > 7 days | job | deleted; unpublished kept | I | P2 | — |
| TC-BE-LED-36 | Incoming credit webhook | partner HMAC event | POST `/hooks/partner/transactions` | persisted (`UNIQUE(source,event_id)`) then posted once; `ledger.posted` | I | P0 | — |
| TC-BE-LED-37 | Incoming credit duplicate | same event ×2 | — | one posting | I | P0 | — |
| TC-BE-LED-38 | Forged partner webhook | bad HMAC / no mTLS | — | `401`; nothing stored | A | P0 | TC-SEC-14 |
| TC-BE-LED-39 | Daily reconciliation match | partner file = ours | run | no exceptions | I | P0 | — |
| TC-BE-LED-40 | Reconciliation: missing on our side | partner shows credit we lack | run | exception in ops queue; account flagged | I | P0 | — |
| TC-BE-LED-41 | Reconciliation: pending resolved | our `pending`, partner settled | run | payment → `completed` via state machine | I | P0 | TC-TRF-04 |
| TC-BE-LED-42 | Mismatch blocks outgoing | flagged account | transfer | `403 ACCOUNT_BLOCKED` reason recon | I | P0 | — |
| TC-BE-LED-43 | Module boundary | — | dependency-cruiser | only `ledger` imports ledger schema tables | U | P0 | rule 9 |
| TC-BE-LED-44 | Migrations from scratch | empty DB | apply all | success; schema snapshot matches | I | P0 | — |
| TC-BE-LED-45 | Applied migration edited | CI | checksum compare | build fails | U | P0 | CLAUDE.md |
| TC-BE-LED-46 | UUIDv7 keys | — | insert | ids time-ordered; PK type uuid | U | P2 | — |
| TC-BE-LED-47 | DB failover | multi-AZ sim (stop primary, promote) | during transfers | no committed txn lost; API recovers < 2 min | I | P1 | TC-RES-02 |
| TC-BE-LED-48 | Redis down | stop Redis | transfer | rejected safely; no limit bypass | I | P0 | TC-RES-03 |
| TC-BE-LED-49 | Statement timeout | long query | — | `statement_timeout`/`lock_timeout` set on pool | U | P2 | — |
| TC-BE-LED-50 | Log masking | ledger flows | grep | no full account numbers | I | P0 | TC-SEC-09 |

## 5. Example integration test

```ts
it('stays deadlock-free and conserves money under 100 bidirectional transfers', async () => {
  const s = await startStack();
  const [a, b] = await s.ledgerAccounts.customers(2, { balance: '1000000.00' });
  const ops = Array.from({ length: 100 }, (_, i) =>
    s.ledger.transfer({ from: i % 2 ? a : b, to: i % 2 ? b : a, amount: '137.25', currency: 'PKR', ref: s.uuid() }));
  const results = await Promise.allSettled(ops);
  expect(results.filter(r => r.status === 'rejected' && /deadlock/i.test(String(r.reason)))).toHaveLength(0);
  const total = await s.db.one(`select sum(ledger_balance) as t from account_balances where ledger_account_id = any($1)`, [[a, b]]);
  expect(total.t).toBe('2000000.0000');
  await s.ledger.assertZeroSum();
});
```

## 6. Exit criteria

- 100% of P0 green; `ledger` branch coverage ≥ **95%**; property tests 500 runs with no counter-example.
- Global zero-sum and recompute checks pass after every integration and load run.
- Any money bug fixed gets a regression test here first ([testing.md §1](../../../testing.md#1-strategy)).
