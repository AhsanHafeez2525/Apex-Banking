# Backend 13 — Support (FAQ, complaints, branch/ATM locator)

**Phase:** 1 (P0) · **Requirements:** SUP-1, SUP-2, SUP-3 · **Module:** `support`
**Related:** [14-back-office.md](14-back-office.md) · [../frontend/13-support.md](../frontend/13-support.md) · [../design-issues.md](../design-issues.md) (DI-22) · [../../requirements.md §1.9](../../requirements.md#19-support)

---

## 1. What

- **FAQ (SUP-1):** categorised questions and answers managed in the back-office CMS, published without an app release, cached for the app.
- **Complaints (SUP-2):** customer creates a complaint → gets a ticket number, sees status, SLA due date tracked per SBP complaint-handling rules; staff work it in the back-office.
- **Branch / ATM locator (SUP-3):** map + list sorted by distance (PostGIS), and a city-based list when location permission is denied.

None of these screens exist in the current design (DI-22); the API below is the contract the frontend specs are built on.

## 2. Use cases

| # | Actor | Scenario | Result |
|---|---|---|---|
| UC-1 | Customer | Search FAQ "raast limit" | Matching published FAQs |
| UC-2 | Customer | File complaint about a failed transfer, linked to the transaction | Ticket `CMP-2026-000123`, SLA date, ack push + SMS |
| UC-3 | Customer | View complaint status / staff replies | Timeline |
| UC-4 | Staff | Resolve complaint with resolution note | Status `resolved`; customer notified |
| UC-5 | Customer | Reopen within 7 days if unhappy | `reopened` |
| UC-6 | Customer | Nearby ATMs with location | Sorted by distance, 20 per page |
| UC-7 | Customer | Denies location, picks "Lahore" | Branches/ATMs in Lahore alphabetically |
| UC-8 | Ops | SLA breach approaching | Alert in back-office queue at 80 % of SLA |

## 3. Life cycle

### 3.1 Complaint state machine

```
 submitted ──assign──▶ in_progress ──resolve──▶ resolved ──(7 days)──▶ closed
     │                    │    ▲                    │
     │                    ▼    │ customer replies   └── reopen (≤ 7 d) ──▶ reopened ──▶ in_progress
     │             awaiting_customer
     └── reject as duplicate/invalid (staff, with reason) ──▶ closed
```

| From | To | Actor | Rule |
|---|---|---|---|
| `submitted` | `in_progress` | staff | Assign to queue/agent |
| `in_progress` | `awaiting_customer` | staff | Info requested; SLA clock paused only if SBP rules allow (config) |
| `awaiting_customer` | `in_progress` | customer reply | |
| `in_progress` | `resolved` | staff | Resolution note mandatory |
| `resolved` | `reopened` | customer | Within 7 days |
| `resolved` | `closed` | system job | After 7 days |
| `submitted`/`in_progress` | `closed` | staff (support lead) | Duplicate/invalid, reason mandatory |

SLA: `sla_due_at = submitted_at + sla_days(category)` (business days, PKT, holiday calendar). Default values are config until compliance confirms SBP timelines.

### 3.2 Sequence — create complaint

```
App ── POST /v1/complaints (Idempotency-Key) ──▶ SupportController
   validate; if transactionId → TransactionsReadService.assertOwned()
   BEGIN
     insert complaints (ticket_no from sequence), complaint_events(submitted)
     outbox(complaint.created)
   COMMIT
◀── 201 { ticketNo, status, slaDueAt }
outbox → notifications (ack push + SMS with ticket no), audit, admin queue
```

## 4. UI contract

| Screen | API |
|---|---|
| Help hub: FAQ categories + search, "File a complaint", "Find ATM/branch" | `GET /v1/faqs/categories`, `GET /v1/faqs?q=` |
| FAQ accordion | `GET /v1/faqs?categoryId=` |
| Complaint form: category, description, optional transaction link, image attachments (Phase 2) | `GET /v1/complaint-categories`, `POST /v1/complaints` |
| My complaints list + detail timeline | `GET /v1/complaints`, `GET /v1/complaints/{id}` |
| Reply / reopen | `POST /v1/complaints/{id}/messages`, `POST /v1/complaints/{id}/reopen` |
| Locator: map + list, type filter (ATM/branch), city picker | `GET /v1/branches?lat=&lng=&type=` / `?city=`, `GET /v1/cities` |

## 5. API

| Method | Path | Notes |
|---|---|---|
| GET | `/v1/faqs/categories` | Public within app (auth required, no signature) |
| GET | `/v1/faqs?categoryId=&q=` | Published only; `q` full-text (`tsvector`) |
| GET | `/v1/complaint-categories` | With SLA days |
| POST | `/v1/complaints` | Idempotency-Key; 5/day/customer |
| GET | `/v1/complaints` · `/v1/complaints/{id}` | Owner only |
| POST | `/v1/complaints/{id}/messages` | `{ body }` max 2,000 chars |
| POST | `/v1/complaints/{id}/reopen` | Within 7 days of resolution |
| GET | `/v1/branches?lat=&lng=&radiusKm=&type=&cursor=` | Distance sort |
| GET | `/v1/branches?city=&type=` | Alphabetical |
| GET | `/v1/cities` | Cities with at least one location |

```ts
class CreateComplaintDto {
  @IsUUID(7) categoryId: string;
  @IsString() @Length(5, 100) subject: string;          // shown in the app's complaint list
  @IsString() @Length(20, 2000) description: string;   // sanitised, stored as plain text
  @IsOptional() @IsUUID(7) transactionId?: string;
}
class BranchQueryDto {
  @ValidateIf(o => !o.city) @IsLatitude() lat?: number;
  @ValidateIf(o => !o.city) @IsLongitude() lng?: number;
  @IsOptional() @Min(1) @Max(50) radiusKm = 10;
  @ValidateIf(o => o.lat == null) @Length(2, 60) city?: string;
  @IsOptional() @IsIn(['atm', 'branch', 'all']) type = 'all';
}
```

Complaint response:

```json
{
  "id": "0193fb…", "ticketNo": "CMP-2026-000123", "subject": "Raast transfer pending for 2 days",
  "category": { "id": "…", "name": "Failed or pending transfer" },
  "status": "in_progress", "slaDueAt": "2026-11-27T18:00:00+05:00",
  "transactionId": "0193f3…",
  "events": [
    { "type": "submitted", "at": "2026-11-17T10:20:00Z" },
    { "type": "staff_message", "body": "We are checking with the network.", "at": "2026-11-17T12:00:00Z" }
  ]
}
```

Branch item: `{ id, type, name, address, city, location: { lat, lng }, distanceKm: "1.4", openingHours, services: ["cash_deposit"], is24x7 }`.

Errors: `400 VALIDATION_FAILED`, `404 NOT_FOUND`, `409 STATE_CONFLICT` (reopen after 7 days), `429 RATE_LIMITED`.

## 6. Data model

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE faq_categories (id uuid PRIMARY KEY, name text NOT NULL, position int NOT NULL, status text NOT NULL);
CREATE TABLE faqs (
  id uuid PRIMARY KEY, category_id uuid NOT NULL REFERENCES faq_categories(id),
  question text NOT NULL, answer_md text NOT NULL, locale text NOT NULL DEFAULT 'en',
  status text NOT NULL CHECK (status IN ('draft','published','archived')),
  search tsvector GENERATED ALWAYS AS (to_tsvector('simple', question || ' ' || answer_md)) STORED,
  version int NOT NULL DEFAULT 1, updated_by uuid, published_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX faqs_search_idx ON faqs USING gin (search);

CREATE TABLE complaint_categories (id uuid PRIMARY KEY, name text NOT NULL, sla_business_days int NOT NULL, active boolean NOT NULL DEFAULT true);
CREATE SEQUENCE complaint_ticket_seq;
CREATE TABLE complaints (
  id uuid PRIMARY KEY, ticket_no text NOT NULL UNIQUE, customer_id uuid NOT NULL,
  category_id uuid NOT NULL REFERENCES complaint_categories(id),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 5 AND 100),
  description text NOT NULL, transaction_id uuid,
  status text NOT NULL CHECK (status IN ('submitted','in_progress','awaiting_customer','resolved','reopened','closed')),
  assignee_id uuid, sla_due_at timestamptz NOT NULL, resolved_at timestamptz,
  idempotency_key uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, idempotency_key)
);
CREATE INDEX complaints_customer_idx ON complaints (customer_id, created_at DESC);
CREATE INDEX complaints_open_sla_idx ON complaints (sla_due_at) WHERE status NOT IN ('resolved','closed');

CREATE TABLE complaint_events (     -- append-only
  id uuid PRIMARY KEY, complaint_id uuid NOT NULL REFERENCES complaints(id),
  type text NOT NULL, actor_type text NOT NULL, actor_id uuid, body text, data jsonb NOT NULL DEFAULT '{}',
  visible_to_customer boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE branches (
  id uuid PRIMARY KEY, type text NOT NULL CHECK (type IN ('atm','branch')),
  name text NOT NULL, address text NOT NULL, city text NOT NULL,
  location geography(Point, 4326) NOT NULL, opening_hours jsonb, services text[] NOT NULL DEFAULT '{}',
  is_24x7 boolean NOT NULL DEFAULT false, status text NOT NULL DEFAULT 'active',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX branches_location_gist ON branches USING gist (location);
CREATE INDEX branches_city_idx ON branches (city, type) WHERE status = 'active';
```

Nearby query uses `ST_DWithin(location, ST_MakePoint(:lng,:lat)::geography, :radius_m)` ordered by `location <-> point` (KNN on GiST). Customer coordinates are used for the query only and never stored or logged (privacy).

Redis: `faq:all:{locale}` (10 min, invalidated on publish), `branches:city:{city}:{type}` (1 h), `rl:complaint:{customerId}` (24 h).

## 7. Module internals

```
modules/support/
  support.module.ts  faqs.controller.ts  complaints.controller.ts  branches.controller.ts
  faqs.service.ts  complaints.service.ts  branches.service.ts  sla.service.ts (business-day calendar)
  faqs.repository.ts  complaints.repository.ts  branches.repository.ts
  complaint.state-machine.ts
  dto/  events/ complaint-created.event.ts complaint-status-changed.event.ts
  jobs/ complaint-sla-watch.processor.ts (every 15 min)  complaint-autoclose.processor.ts (daily)
        branches-import.processor.ts (partner file, weekly)
```

Admin operations on FAQs and complaints are exposed by the `admin` module, which calls `SupportService` methods (see [14](14-back-office.md)).

## 8. Failure handling

- Duplicate complaint submission → idempotency key returns the original ticket.
- Ticket numbers come from a DB sequence (gaps are acceptable, duplicates impossible).
- Branch import failure keeps the previous data and alerts.
- If PostGIS query fails, fall back to the city list.

## 9. Observability & audit

Metrics: `complaints_open{category}`, `complaints_sla_breached_total`, `faq_search_zero_results_total` (content gaps). Audit: complaint created/status change/staff message, FAQ publish. Complaint descriptions are free text and may contain PII: masked in logs, visible only to staff with `complaints:read`.

## 10. Acceptance checklist

- [ ] Complaint → ticket number, status visible, SLA date set (TC-SUP-01)
- [ ] Locator works without location via city (TC-SUP-02)
- [ ] FAQ change visible without release (SUP-1)
- [ ] BOLA on complaints (TC-SEC-01); injection payloads rejected/sanitised (TC-SEC-10)

## 11. Open questions

- SBP complaint SLA days per category and whether "awaiting customer" pauses the clock.
- Source of branch/ATM data (partner file vs. 1LINK ATM directory).
- Attachments on complaints: Phase 1 or Phase 2 (requires malware scanning).
