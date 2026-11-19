# Backend Test Plan — 13 Support: FAQ, Complaints, Branch/ATM Locator

**Module:** `support` · **Spec:** [../../backend/13-support.md](../../backend/13-support.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [SUP-1](../../../requirements.md#19-support) | FAQ managed from back-office without app release |
| SUP-2 | Complaint → ticket number; status visible; SLA due date per SBP rules |
| SUP-3 | Branch/ATM locator sorted by distance; works without location (by city) |

Endpoints: `GET /v1/faqs`, `GET /v1/branches?lat=&lng=&city=`, `GET/POST /v1/complaints`; admin FAQ CMS + complaint handling (see [14-back-office](14-back-office.md)).
Complaint states: `open → in_progress → resolved → closed`, `→ escalated`.

## 2. Test approach

- **Unit:** ticket number generator (unique, non-guessable sequence `CMP-2026-000123`), SLA calculator (business days, PK public holidays table), complaint state machine.
- **Integration:** Postgres with **PostGIS** (Testcontainers `postgis/postgis:16`), FAQ cache in Redis invalidated on publish.
- **API e2e:** auth, BOLA, validation, attachment limits (if any).

## 3. Fixtures

Branches seed (Lahore, Karachi, Islamabad) with known coordinates; FAQ seed with draft/published; holiday calendar fixture.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-SUP-01 | FAQ list | published + draft | GET | only published, ordered, localized `en` | A | P0 | — |
| TC-BE-SUP-02 | FAQ update w/o release | admin publishes edit | GET | new content within cache TTL (≤ 60 s) or immediately on invalidation | I | P0 | — |
| TC-BE-SUP-03 | FAQ HTML safety | admin content with `<script>` | GET | sanitized / markdown-only | I | P0 | TC-SEC-10 |
| TC-BE-SUP-04 | Create complaint | — | `POST {category, description, transactionId?}` | `201 {ticketNumber, status:"open", slaDueAt}`; outbox `complaint.created`; notification | A | P0 | TC-SUP-01 |
| TC-BE-SUP-05 | SLA calculation | created Fri 17:00 PKT | — | due date skips weekend/holidays per configured SBP rule | U | P0 | TC-SUP-01 |
| TC-BE-SUP-06 | Ticket uniqueness | 1,000 parallel creates | — | all unique | I | P0 | — |
| TC-BE-SUP-07 | Link to own transaction | transactionId of A | create as A | linked | I | P1 | — |
| TC-BE-SUP-08 | Link to other's transaction | B's txn id | create as A | `404` / `422` | A | P0 | TC-SEC-01 |
| TC-BE-SUP-09 | Validation | empty description, 10k chars, bad category | — | `400` | A | P0 | TC-SEC-10 |
| TC-BE-SUP-10 | Mass assignment | `status:"resolved"`, `slaDueAt` | — | `400` | A | P0 | TC-SEC-11 |
| TC-BE-SUP-11 | Idempotent create | same Idempotency-Key ×2 | — | one complaint | I | P1 | — |
| TC-BE-SUP-12 | List own complaints | 3 complaints | GET | own only, newest first, status | A | P0 | TC-SUP-01 |
| TC-BE-SUP-13 | BOLA | B token | GET A's complaint | `404` | A | P0 | TC-SEC-01 |
| TC-BE-SUP-14 | Status transitions | staff moves open→in_progress→resolved | — | customer sees status; push on change | I | P0 | — |
| TC-BE-SUP-15 | Illegal transition | closed → in_progress | — | `409 STATE_CONFLICT` | U | P0 | — |
| TC-BE-SUP-16 | SLA breach alert | past due, not resolved | job | flagged `sla_breached`; ops alert | I | P1 | — |
| TC-BE-SUP-17 | Branches by location | lat/lng Lahore | GET | sorted by distance ascending (PostGIS `<->`), distance in km | I | P1 | — |
| TC-BE-SUP-18 | Branches by city | `city=Karachi` | GET | city list, no location needed | A | P1 | TC-SUP-02 |
| TC-BE-SUP-19 | Invalid coordinates | lat 200 | GET | `400` | A | P1 | — |
| TC-BE-SUP-20 | Neither param | — | GET | `400` or default city per spec | A | P2 | — |
| TC-BE-SUP-21 | Branch type filter | `type=atm` | GET | ATMs only | A | P2 | — |
| TC-BE-SUP-22 | Rate limit locator | public-ish endpoint | 200/min | `429` | A | P2 | TC-SEC-12 |
| TC-BE-SUP-23 | Auth failure | no token | complaints | `401` (FAQ/branches may be public per spec — asserted either way) | A | P0 | — |
| TC-BE-SUP-24 | Log masking | complaint text with CNIC | grep | masked by logger | I | P1 | TC-SEC-09 |
| TC-BE-SUP-25 | Audit | staff status change | — | `audit_logs` row | I | P1 | TC-ADM-04 |

## 5. Example integration test

```ts
it('returns branches sorted by distance using PostGIS', async () => {
  const s = await startStack({ postgis: true });
  await s.seed.branches([
    { name: 'Gulberg', lat: 31.5204, lng: 74.3587 },
    { name: 'DHA', lat: 31.4697, lng: 74.4086 },
    { name: 'Clifton', lat: 24.8138, lng: 67.0300 },
  ]);
  const c = await s.seed.loggedInCustomer();
  const res = await request(s.http).get('/v1/branches').query({ lat: 31.52, lng: 74.35 }).set(c.auth()).expect(200);
  expect(res.body.data.map((b: { name: string }) => b.name)).toEqual(['Gulberg', 'DHA', 'Clifton']);
});
```

## 6. Exit criteria

P0 green; `support` coverage ≥ **80%**.
