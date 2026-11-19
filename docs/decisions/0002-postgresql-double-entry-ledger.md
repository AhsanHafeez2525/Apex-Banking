# ADR-0002: Database: PostgreSQL with a double-entry ledger

**Status:** Accepted
**Date:** 2026-11-17
**Deciders:** Engineering lead

## Context
Balances must be exact and auditable. Concurrent requests (double taps, retries, two devices) must never
overspend or duplicate a payment. Auditors need a full history of every movement.

## Decision
Use **PostgreSQL 16+** as the system of record, with a **double-entry ledger** (`journal_entries`,
`postings`, `account_balances`) owned by the `ledger` module. Money is stored as `NUMERIC(19,4)` with a currency code.
**Redis** is only for ephemeral data and **S3** for files.

## Options considered

### Option A: PostgreSQL + double-entry ledger (chosen)
Complexity: Med · Cost: Low (managed RDS) · Scalability: High to very high (replicas, partitioning) · Team familiarity: High

**Pros:** ACID, row locks, SERIALIZABLE isolation, exact decimals, constraints and triggers to enforce invariants,
JSONB for vendor payloads, PostGIS and pgvector extensions for later phases.
**Cons:** a single primary for writes, so very high write volume eventually needs partitioning or sharding.

### Option B: MongoDB
**Cons:** multi-document transactions are available but not the natural model; no `NUMERIC`-style constraints or
relational integrity; ledgers fit relational data better. Rejected for core data.

### Option C: Single balance column (no ledger)
**Cons:** no audit trail, easy to corrupt under concurrency, impossible to reconcile. Rejected.

### Option D: Dedicated ledger database (e.g. TigerBeetle) or a vendor ledger
**Pros:** extreme throughput, built-in double-entry.
**Cons:** an extra system to operate, and too early for our volume. Worth revisiting in Phase 3.

## Consequences
- Easier: reconciliation, audits, correct balances under concurrency.
- Harder: every money feature must go through `LedgerService`; the team must understand double-entry.
- Revisit: partition `postings` by month at ~500M rows; consider a dedicated ledger engine at very high TPS.

## Action items
1. [ ] Implement `LedgerService` with deferred zero-sum check and ordered row locks.
2. [ ] Nightly balance-recompute job + alert.
3. [ ] Concurrency test suite (parallel transfers on the same account).
