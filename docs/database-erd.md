# Banking Database Schema & Entity Relationship Diagram (ERD)

**Project:** Apex Banking (`apexbanking`)  
**Database Host:** `db.xhpsovpazvcldjkwuxqj.supabase.co` (PostgreSQL 17)  
**Schema Standard:** [database.md](file:///Users/devmac/Documents/banking/docs/database.md) & [architecture.md](file:///Users/devmac/Documents/banking/docs/architecture.md)  
**Applied Best Practices:** `supabase-postgres-best-practices`

---

## 1. Overview of Database Tables

The following 27 tables are live and verified in the Supabase `public` schema:

| Domain | Tables | Description |
|---|---|---|
| **Identity & Access** | `customers`, `credentials`, `devices`, `refresh_tokens`, `auth_challenges` | Device-bound authentication, encrypted PII, HMAC lookup hashes, argon2id PIN credentials, token rotation families. |
| **KYC & Onboarding** | `kyc_cases`, `kyc_checks`, `kyc_documents` | State-machine driven KYC pipeline, audit logs of NADRA/sanctions checks, document metadata linked to S3. |
| **Accounts** | `accounts`, `account_holders` | Customer deposit/current accounts, parent-child pots, multi-holder roles. |
| **Core Ledger (Double-Entry)** | `ledger_accounts`, `journal_entries`, `postings`, `account_balances` | Immutable double-entry book of record. Enforces $\sum \text{amount} = 0$ per entry, with row-level locks on `account_balances`. |
| **Payments & Transfers** | `payments`, `payment_events`, `beneficiaries` | Raast & 1LINK IBFT payment rail records, idempotency enforcement, state audit trails, cooling-off beneficiary controls. |
| **Cards** | `cards`, `card_controls` | Virtual/physical card states (no PAN/CVV stored), toggles for ecommerce/atm/pos/international. |
| **Bills & Limits** | `billers`, `saved_billers`, `bill_payments`, `limit_rules` | Utility bill aggregators and Tier-based velocity limit matrices. |
| **Audit & Reliability** | `outbox_events`, `audit_logs`, `notifications`, `statements` | Transactional outbox relay pattern for event consumers, immutable audit logs with actor/target indices. |

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    customers ||--o{ accounts : "owns"
    customers ||--|| credentials : "authenticates via"
    customers ||--o{ devices : "binds"
    devices ||--o{ refresh_tokens : "issues"
    customers ||--o{ auth_challenges : "receives"
    customers ||--o{ kyc_cases : "submits"
    kyc_cases ||--o{ kyc_checks : "evaluates"
    kyc_cases ||--o{ kyc_documents : "attaches"
    
    accounts ||--o{ account_holders : "held by"
    customers ||--o{ account_holders : "participates in"
    accounts ||--o| ledger_accounts : "mirrors"
    
    ledger_accounts ||--|| account_balances : "maintains"
    ledger_accounts ||--o{ postings : "records entries"
    journal_entries ||--|{ postings : "contains (sum=0)"
    
    customers ||--o{ beneficiaries : "saves"
    customers ||--o{ payments : "initiates"
    beneficiaries ||--o{ payments : "receives"
    payments ||--o{ payment_events : "transitions"
    
    accounts ||--o{ cards : "issues"
    cards ||--|| card_controls : "configured by"
    
    billers ||--o{ saved_billers : "catalogued by"
    customers ||--o{ saved_billers : "saves"
    customers ||--o{ bill_payments : "pays"
    billers ||--o{ bill_payments : "receives"
    payments ||--o| bill_payments : "settles"
    
    customers ||--o{ notifications : "receives"
    accounts ||--o{ statements : "generates"

    customers {
        uuid id PK
        text cnic_enc
        text cnic_hash UK
        text full_name
        text phone_hash UK
        kyc_tier kyc_tier
        customer_status status
        timestamptz created_at
    }

    accounts {
        uuid id PK
        uuid customer_id FK
        text partner_account_ref UK
        text iban_enc
        char currency
        account_status status
        text kind
        timestamptz opened_at
    }

    ledger_accounts {
        uuid id PK
        uuid account_id FK
        text code UK
        ledger_account_type type
        char currency
    }

    journal_entries {
        uuid id PK
        text kind
        text reference_type
        uuid reference_id
        timestamptz created_at
    }

    postings {
        uuid id PK
        uuid journal_entry_id FK
        uuid ledger_account_id FK
        numeric amount
        char currency
        timestamptz created_at
    }

    account_balances {
        uuid ledger_account_id PK,FK
        numeric ledger_balance
        numeric available_balance
        bigint version
        timestamptz updated_at
    }

    payments {
        uuid id PK
        uuid customer_id FK
        payment_rail rail
        numeric amount
        char currency
        payment_status status
        text idempotency_key UK
        uuid beneficiary_id FK
        timestamptz created_at
    }

    cards {
        uuid id PK
        uuid account_id FK
        text issuer_token UK
        char last4
        integer expiry_month
        integer expiry_year
        card_status status
    }
```

---

## 3. Best Practices Applied (`supabase-postgres-best-practices`)

1. **Exact Numeric Types for Balances & Money:** All financial columns (`ledger_balance`, `available_balance`, `amount`, `max_amount`) use `NUMERIC(19,4)` — zero floating point drift.
2. **Deterministic Primary Keys & UUID Generation:** Defaulting to `gen_random_uuid()` with time-ordering compatibility for index locality.
3. **Compound & Partial Indexes for Hot Queries:**
   - `idx_postings_account_time` on `postings (ledger_account_id, created_at DESC)` for fast ledger history reads.
   - `idx_payments_pending` on `payments (created_at) WHERE status = 'pending'` for polling/reconciliation workers.
   - `idx_outbox_events_unpublished` on `outbox_events (created_at) WHERE published_at IS NULL` for zero-overhead outbox dispatch.
4. **Strict Foreign Key Constraints & Data Integrity:** Referential actions defined (`RESTRICT` on financial records, preventing accidental cascading deletes of critical ledger and audit data).
