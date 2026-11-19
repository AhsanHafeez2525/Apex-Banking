# Database

**Status:** Draft · **Last updated:** 2026-11-17 · **Engine:** PostgreSQL 16+ · **ORM:** Drizzle (ADR-0002, ADR-0004)

## 1. Stores and what goes where

| Store | Holds | Why |
|---|---|---|
| **PostgreSQL** | Everything that must be durable and consistent: customers, accounts, ledger, payments, KYC cases, cards, audit | ACID, row locks, exact `NUMERIC`, constraints, mature tooling |
| **Redis** | OTP hashes, session/denylist, rate-limit counters, card-control cache, BullMQ queues | Expiry built in, sub-ms reads; nothing here is the source of truth |
| **S3 (SSE-KMS)** | KYC images, statements, receipts | Blobs don't belong in the DB; lifecycle and retention rules |
| **Warehouse** (Phase 3) | Analytics, regulatory reports | Keeps heavy queries off the primary |

## 2. Conventions

- Table and column names: `snake_case`, plural tables (`payments`).
- Primary keys: `uuid` (UUIDv7, time-ordered for index locality).
- Money: `amount NUMERIC(19,4) NOT NULL` + `currency CHAR(3) NOT NULL`. **Never float.**
- Timestamps: `timestamptz`, stored in UTC; `created_at` default `now()`, `updated_at` maintained by the app.
- Status columns: Postgres `ENUM` or `text` + `CHECK`, driven by a state machine in code.
- PII (CNIC, full account numbers, phone): encrypted at the application level (KMS envelope) + a separate
  `*_hash` column (HMAC) for lookup.
- Soft delete only where business-required (`deleted_at`). Ledger, payments and audit are **never** deleted.
- Each module owns its tables (see [architecture.md §4](architecture.md#4-module-boundaries)). Optional:
  one Postgres schema per module (`ledger.postings`).

## 3. Ledger model (core)

Double-entry: every journal entry has ≥ 2 postings, and their signed amounts sum to zero per currency.

```sql
CREATE TABLE ledger_accounts (
  id            uuid PRIMARY KEY,
  account_id    uuid UNIQUE,              -- customer account (NULL for internal accounts)
  code          text UNIQUE,              -- internal: 'suspense:raast', 'settlement:1link', 'fees'
  type          text NOT NULL CHECK (type IN ('asset','liability','income','expense')),
  currency      char(3) NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE journal_entries (
  id              uuid PRIMARY KEY,
  kind            text NOT NULL,          -- 'transfer_hold','transfer_settle','bill_payment','reversal',...
  reference_type  text NOT NULL,          -- 'payment','card_txn','fee',...
  reference_id    uuid NOT NULL,
  description     text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE postings (
  id                 uuid PRIMARY KEY,
  journal_entry_id   uuid NOT NULL REFERENCES journal_entries(id),
  ledger_account_id  uuid NOT NULL REFERENCES ledger_accounts(id),
  amount             numeric(19,4) NOT NULL,   -- signed: + credit to liability, - debit
  currency           char(3) NOT NULL,
  created_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX postings_account_time_idx ON postings (ledger_account_id, created_at DESC);

CREATE TABLE account_balances (
  ledger_account_id  uuid PRIMARY KEY REFERENCES ledger_accounts(id),
  ledger_balance     numeric(19,4) NOT NULL DEFAULT 0,
  available_balance  numeric(19,4) NOT NULL DEFAULT 0,   -- ledger minus holds
  version            bigint NOT NULL DEFAULT 0,
  updated_at         timestamptz NOT NULL DEFAULT now()
);
```

**Rules enforced by `LedgerService`**
1. One DB transaction per journal entry: insert entry + postings + update `account_balances`.
2. Lock balances with `SELECT ... FOR UPDATE` in a **consistent order** (by `ledger_account_id`) to avoid deadlocks.
3. Reject if `available_balance` would go below zero (unless the product allows overdraft).
4. A deferred constraint trigger checks `SUM(amount) = 0` per entry and currency at commit.
5. `postings` and `journal_entries` are insert-only; corrections are new reversal entries.
6. A nightly job recomputes balances from postings and alerts on any difference.

## 4. Core tables (Phase 1)

| Table | Key columns | Notes |
|---|---|---|
| `customers` | id, cnic_enc, cnic_hash UNIQUE, full_name, dob, phone_enc, phone_hash UNIQUE, kyc_tier, status | Phase 3: `customer_type`, link to `organisations` |
| `accounts` | id, customer_id, partner_account_ref, iban_enc, product_code, currency, status, opened_at | Phase 3: holders via `account_holders` |
| `account_holders` | account_id, customer_id, role | Create now with a single `owner` row, so joint accounts later need no migration |
| `devices` | id, customer_id, public_key, platform, model, status, bound_at, last_seen_at | One `active` per customer in Phase 1 (partial unique index) |
| `credentials` | customer_id, pin_hash, failed_attempts, locked_until | argon2id |
| `refresh_tokens` | id, device_id, token_hash, family_id, expires_at, revoked_at | Rotation + reuse detection by family |
| `auth_challenges` | id, customer_id, action, payload_hash, status, expires_at | Phase 1 OTP; Phase 2 device approval |
| `kyc_cases` | id, customer_id, status, tier_requested, decided_by, decided_at | State machine |
| `kyc_checks` | id, case_id, type (nadra, liveness, sanctions), vendor_ref, result, raw JSONB | Raw vendor payload kept for audit |
| `kyc_documents` | id, case_id, type, s3_key, sha256 | Images live in S3 |
| `payments` | id, customer_id, type, rail, amount, currency, status, idempotency_key, beneficiary_id, network_ref, failure_code | `UNIQUE (customer_id, idempotency_key)` |
| `payment_events` | id, payment_id, from_status, to_status, data JSONB, created_at | State machine history |
| `beneficiaries` | id, customer_id, rail, account_enc, account_hash, title, nickname, cooling_until, last_used_at | |
| `limit_rules` | id, scope (tier/product/channel), period, max_amount, currency | Data-driven limits |
| `billers` / `saved_billers` / `bill_payments` | | Catalogue synced daily |
| `cards` | id, account_id, issuer_token, last4, expiry_month/year, status | **No PAN, no CVV** |
| `card_controls` | card_id, ecommerce, international, atm_limit, pos_limit | Cached in Redis |
| `transaction_categories` | posting_id / payment_id, category, source (mcc/rule/user) | |
| `monthly_spend` | customer_id, month, category, total | Rollup refreshed by event consumer |
| `notifications` / `push_tokens` | | Inbox (90 days) |
| `statements` | id, account_id, period, s3_key, status | |
| `complaints` / `faqs` / `branches` | | `branches.location geography(Point)` (PostGIS) |
| `outbox_events` | id, aggregate_type, aggregate_id, type, payload JSONB, created_at, published_at | Relay polls `WHERE published_at IS NULL` with `SKIP LOCKED` |
| `audit_logs` | id, actor_type, actor_id, action, target_type, target_id, ip, device_id, data JSONB, created_at | Append-only; UPDATE/DELETE revoked from the app role |
| `staff_users` / `approvals` | | Back-office RBAC and maker-checker |

## 5. Indexing guidelines

- History: `(ledger_account_id, created_at DESC)` on `postings`; `(customer_id, created_at DESC)` on `payments`.
- Search: `pg_trgm` GIN index on counterparty/merchant name.
- Pending work: partial indexes such as `payments (created_at) WHERE status = 'pending'`,
  `outbox_events (created_at) WHERE published_at IS NULL`.
- Lookups by PII: on `*_hash` columns only.

## 6. Isolation and concurrency

- Default `READ COMMITTED` + explicit row locks for ledger writes.
- `SERIALIZABLE` for limit checks that read aggregates and then write (with retry on serialization failure),
  or keep a locked per-account `daily_usage` row.
- Job workers claim rows with `FOR UPDATE SKIP LOCKED`.

## 7. Migrations

- SQL migrations generated by `drizzle-kit`, reviewed by hand, committed under `src/apps/api/drizzle/`.
- Never edit an applied migration; add a new one.
- Backward-compatible (expand → migrate → contract) so blue/green deploys work.
- Large tables: create indexes `CONCURRENTLY`; backfill in batches from a worker.

## 8. Backup, retention and environments

- RDS automated backups + PITR (RPO ≤ 5 min), multi-AZ, plus a cross-region snapshot copy (if SBP rules allow).
- Restore drill every quarter.
- Retention: ledger, payments, KYC and audit for the SBP-mandated period (confirm with compliance; typically ≥ 10 years for transaction records).
- Non-prod environments use synthetic data only. No production copies.

## 9. Phase 2 tables

| Table | Key columns | Notes |
|---|---|---|
| `accounts` (change) | + `parent_account_id`, `kind` (`main`, `pot`, `deposit`), `name`, `emoji`, `goal_amount`, `goal_date` | **Pots are accounts**, so they get full ledger guarantees for free. Moving money between pots is an internal journal entry |
| `auth_challenges` (change) | + `method` (`otp`, `device_approval`), `device_id`, `signature`, `decided_at` | In-app approval (AUTH-9) |
| `video_kyc_sessions` | id, case_id, vendor_room_id, agent_id, status, recording_s3_key, started_at, ended_at | Retention per SBP |
| `payment_schedules` | id, customer_id, template (payment fields JSONB), rule (`rrule` text), next_run_at, last_run_at, status, failure_count | Partial index on `next_run_at WHERE status = 'active'`; claimed with `SKIP LOCKED` |
| `payment_requests` | id, requester_id, amount, currency, note, public_token (unique), status, expires_at, paid_payment_id | |
| `budgets` | id, customer_id, category, amount, period_start_day | |
| `savings_rules` | id, customer_id, type (`round_up`, `recurring`), config JSONB, target_account_id, enabled | Round-ups and auto-save |
| `round_up_batches` | id, customer_id, window_start, window_end, amount, journal_entry_id | One ledger entry per hourly batch |
| `alert_preferences` | customer_id, type, threshold, enabled | |
| `cards` (change) | + `form` (`physical`, `virtual`), `wallet_tokens` JSONB | |
| `card_controls` (change) | + `contactless`, `blocked_mccs text[]`, `gambling_block`, `gambling_block_until` | Cached in Redis for authorisation |
| `card_authorizations` | id, card_id, processor_ref (unique), amount, currency, mcc, merchant, decision, reason, latency_ms, created_at | Every JIT decision; partition by month |
| `deposit_products` | id, code, tenor_days, rate, profit_basis, min_amount, early_break_penalty | Rate history kept |
| `deposits` | id, account_id (kind = deposit), product_id, principal, rate, start_date, maturity_date, rollover, status | |
| `accruals` | id, deposit_id / account_id, date, amount, journal_entry_id | Unique `(deposit_id, date)`, so a re-run never doubles profit |
| `risk_profiles` | customer_id, answers JSONB, score, category, valid_until | Needed before investing in funds |
| `fund_orders` | id, customer_id, fund_id, side, amount, units, nav, status, amc_ref | |
| `fund_holdings` | customer_id, fund_id, units, avg_cost, updated_at | Rebuilt from confirmed orders |
| `conversations` / `messages` | | Only when we run our own chat (not a vendor) |
| `cases` | id, customer_id, type, status, priority, assignee_id, outcome, opened_at, closed_at | Fraud / AML (ADM-6) |
| `case_events` | id, case_id, type (note, action, alert_linked, str_filed), actor_id, data JSONB, created_at | Append-only |
| `case_alerts` | case_id, alert_id | Links monitoring alerts to cases |
| `feature_flags` | key, value JSONB, updated_by, approved_by, updated_at | Kill switches (ADM-7) |
| `scam_holds` | payment_id, rule_ids, release_at, released_by, cancelled_at | Delayed high-risk payments (SEC-1) |

## 10. Phase 3 tables

| Table | Key columns | Notes |
|---|---|---|
| `kyc_tiers` (data) | tier, max_balance, daily_limit, monthly_limit, allowed_features text[] | Drives ONB-10 through the limits engine |
| `organisations` | id, legal_name, registration_no, type, kyb_status | Business customers |
| `memberships` | organisation_id, customer_id, role, status | Roles: owner, admin, preparer, viewer |
| `approval_requests` | id, organisation_id, action, payload JSONB, required_approvals, status | Multi-person approval |
| `approval_votes` | request_id, member_id, decision, signature, created_at | |
| `account_holders` (data) | role: `owner`, `joint`, `guardian`, `minor` | Table exists from Phase 1; joint and teen just add rows |
| `guardian_controls` | account_id, guardian_id, limits JSONB, blocked_mccs, notify | Teen accounts |
| `fx_rates` | pair, rate, source, fetched_at | |
| `fx_quotes` | id, customer_id, from_ccy, to_ccy, rate, fee, amount_from, amount_to, expires_at, used_at | A conversion must reference an unexpired, unused quote |
| `remittances` | id, payment_id, partner, recipient JSONB (encrypted), purpose_code, status, partner_ref, tracking JSONB | |
| `splits` / `split_members` | split_id, member contact, amount, payment_request_id, status | |
| `recurring_merchants` | customer_id, merchant_key, avg_amount, interval_days, last_seen_at, blocked | Subscription manager |
| `card_merchant_controls` | card_id, merchant_key, mode (`allow`, `block`, `lock`) | |
| `risk_decisions` | id, subject_type (login/payment), subject_id, score, decision, reasons JSONB, model_version, created_at | Explainability and model monitoring |
| `assistant_conversations` / `assistant_messages` | id, customer_id, role, content (PII-masked), tool_calls JSONB, model, tokens, created_at | Audited; retention policy applies |
| `kb_chunks` | id, source, content, embedding `vector(1024)` | pgvector HNSW index; FAQ and product knowledge only, **no customer data** |
| `insight_cards` | id, customer_id, type, payload, shown_at, dismissed_at, feedback | |
| `loan_products` | id, code, min/max amount, tenors, pricing | |
| `loan_applications` | id, customer_id, product_id, amount, tenor, bureau_consent_at, status, decision_reasons | |
| `credit_reports` | id, customer_id, bureau, score, report_s3_key, fetched_at | Raw report kept in S3 (encrypted) |
| `loans` | id, application_id, account_id, principal, rate, disbursed_at, status, dpd | Loan balance is a ledger account |
| `repayment_schedules` | loan_id, due_date, principal, profit, fee, status, paid_journal_entry_id | |
| `instalment_plans` | id, card_transaction_id, tenor, fee, status | BNPL |
| `fraud_rules` | id, name, definition JSONB (json-rules-engine), version, status, created_by, approved_by | Versioned; dry-run results stored |
| `regulatory_reports` | id, type, period, file_s3_key, totals JSONB, status, submitted_at | Produced from the warehouse |

## 11. Growth and partitioning plan

| Table | Partition / archive | When |
|---|---|---|
| `postings`, `journal_entries` | Range partition by month | ~500M rows, or when index size outgrows memory |
| `audit_logs`, `card_authorizations`, `security_events` | Monthly partitions; archive older ones to S3 (Parquet) after the online retention window | From the start for `card_authorizations` (Phase 2) |
| `notifications` | Delete after 90 days (the inbox only keeps 90 days) | Phase 1 |
| `outbox_events` | Delete published rows after 7 days (Kafka keeps history from Phase 3) | Phase 1 |

Analytics and reporting (Phase 3) read from the warehouse, fed by Kafka / CDC (change data capture), never from the primary database.
