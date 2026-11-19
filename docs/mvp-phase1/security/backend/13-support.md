# Backend Security — 13 Support: FAQ, Complaints, Branch/ATM Locator

**Features:** SUP-1…SUP-3 · **Module:** `support` · **Phase:** 1 (P0)
**Related:** [security.md](../../../security.md) · [backend spec](../../backend/13-support.md) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `GET /v1/faqs`, `GET/POST /v1/complaints`, `GET /v1/complaints/{id}`, `GET /v1/branches?lat&lng&city`. Admin: FAQ CMS, complaint handling (see 14).

| Data | Class |
|---|---|
| Complaint text, attachments (if any), linked transaction | PII / financial |
| Ticket number, SLA due date | Compliance |
| User location (lat/lng) | PII (transient, not stored) |
| FAQ content | Public (admin-authored) |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Info disclosure | BOLA on complaints | Read another customer's complaint | T7 | API1 |
| Tampering | Stored XSS into back-office | Complaint text with script viewed by agent | T6, T9 | API8 |
| Spoofing | Social engineering via FAQ CMS | Malicious FAQ edited to show fake phone number | T2, T9 | API5 |
| DoS / spam | Complaint flooding | 1000 complaints | T12 | API4 |
| Info disclosure | Location tracking | Storing lat/lng history | — | API3 |
| Tampering | Ticket number guessing | Sequential IDs | T7 | API1 |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Auth | Complaints: JWT + device; FAQs and branches: public but rate-limited | V4.x |
| C2 | BOLA | `complaints WHERE customer_id = :me` → 404 | V4.2.1 |
| C3 | Ticket ref | Human ticket number (`CMP-2026-000123`) is display-only; lookups by UUIDv7 + ownership | V4.2 |
| C4 | Input | Category enum, text ≤ 2000 chars, optional `transactionId` must be owned; whitelist DTO | V5.1 |
| C5 | Output encoding | Complaint text stored raw, rendered escaped in admin (React default; no `dangerouslySetInnerHTML`); FAQ markdown rendered with sanitiser allowlist | V5.3 |
| C6 | FAQ CMS | Admin-only edit with maker-checker for publish; links restricted to allowlisted domains; change audited | V4.x |
| C7 | SLA | `sla_due_at` computed server-side per SBP complaint rules; not client-settable | — |
| C8 | Rate limits | 5 complaints/day/customer; branches 60/min/IP | V11.1 |
| C9 | Location privacy | lat/lng used for query only, rounded to 3 decimals, not logged or stored | V8.3 |
| C10 | Branch query | PostGIS `ST_DWithin` with radius cap (50 km) and `limit ≤ 50` | V11.1 |
| C11 | Audit | `complaint.created`, `complaint.status_changed`, `faq.published` | V7.2 |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-SUP-01 | Complaint BOLA | A `GET /complaints/{B}` | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-SUP-02 | Foreign transaction link | Complaint with B's `transactionId` | 404/400 | P0 | TC-SEC-01 |
| TC-SEC-BE-SUP-03 | Stored XSS | Complaint text `<img src=x onerror=alert(1)>`; open in admin | Rendered as text | P0 | TC-SEC-10 |
| TC-SEC-BE-SUP-04 | SLA tampering | Body `slaDueAt`, `status` | 400 | P0 | TC-SEC-11 |
| TC-SEC-BE-SUP-05 | Complaint spam | 6 complaints/day | 429 | P1 | TC-SEC-12 |
| TC-SEC-BE-SUP-06 | FAQ edit without checker | Maker publishes own change | Rejected; needs checker | P1 | TC-ADM-03 |
| TC-SEC-BE-SUP-07 | FAQ malicious link | Link to non-allowlisted domain | Rejected at save | P1 | — |
| TC-SEC-BE-SUP-08 | Branch query abuse | `radius=100000`, `limit=10000`, invalid lat | Capped / 400 | P2 | TC-SEC-10 |
| TC-SEC-BE-SUP-09 | Location in logs | Query with lat/lng; grep logs | Not present | P1 | TC-SEC-09 |
| TC-SEC-BE-SUP-10 | Public endpoint scraping | k6 61 req/min | 429 | P2 | TC-SEC-12 |
| TC-SEC-BE-SUP-11 | Oversize text | 1 MB complaint | 413/400 | P1 | — |
| TC-SEC-BE-SUP-12 | Injection on city | `city=' OR 1=1` | 400/empty; no 500 | P0 | TC-SEC-10 |

## 5. Monitoring & detection

- Alerts: complaints approaching SLA breach (ops), complaint spike after a release (possible incident signal).

## 6. Release checklist

- [ ] SLA rules confirmed by compliance
- [ ] FAQ maker-checker enabled; content sanitiser configured
