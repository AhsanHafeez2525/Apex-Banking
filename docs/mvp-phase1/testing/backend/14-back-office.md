# Backend Test Plan — 14 Back-office (Admin API)

**Modules:** `admin`, `audit` (+ read access to other modules via their services) · **Spec:** [../../backend/14-back-office.md](../../backend/14-back-office.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [ADM-1](../../../requirements.md#110-back-office) | SSO + roles (support, operations, compliance, admin), IP allowlist |
| ADM-2 | Customer 360; PII masked by default; reveal logged with reason |
| ADM-3 | Maker-checker for limit changes, account blocks, KYC overrides |
| ADM-4 | Append-only audit log, searchable by user/date/action |
| ADM-5 | Rule-based monitoring alerts queue |
| [security.md §10](../../../security.md#10-back-office-security) | MFA, 15 min idle timeout, CSRF, secure cookies |

Base path `/admin/v1/*`. Approval states: `pending → approved | rejected | expired`, executes on approve.

## 2. Test approach

- **Unit:** permission matrix (role × endpoint), maker-checker policy (maker ≠ checker, checker role allowed), masking functions, monitoring rule evaluators (velocity, large amount, new payee + large, failed PINs then transfer, just-under-limit).
- **Integration:** Postgres with **separate DB roles** (app role has no UPDATE/DELETE on `audit_logs`); mock OIDC IdP (signed ID tokens with `amr: mfa`).
- **API e2e:** every admin endpoint × every role (generated from OpenAPI), IP allowlist via `X-Forwarded-For` from trusted proxy only.

## 3. Fixtures

`staffFactory({role})`, `oidcToken(staff, {mfa:true})`, `customer360Seed()`, monitoring scenario seeds.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-ADM-01 | SSO login | IdP token with MFA | exchange | admin session (httpOnly, Secure, SameSite=strict cookie) | A | P0 | — |
| TC-BE-ADM-02 | No MFA | `amr` without mfa | login | `403` | A | P0 | TC-SEC-18 |
| TC-BE-ADM-03 | IP not allowlisted | IP outside list | any call | `403` | A | P0 | TC-SEC-18 |
| TC-BE-ADM-04 | Spoofed X-Forwarded-For | untrusted hop | — | real IP used; `403` | A | P0 | — |
| TC-BE-ADM-05 | Role matrix | each role | each endpoint | allowed → 2xx, denied → `403` (support cannot call compliance endpoints) | A | P0 | TC-ADM-01 |
| TC-BE-ADM-06 | Customer token on admin API | customer JWT | `/admin/v1/customers` | `401` | A | P0 | — |
| TC-BE-ADM-07 | Idle timeout | 15 min idle | call | `401` | A | P1 | — |
| TC-BE-ADM-08 | CSRF | cookie session, no CSRF token | POST | `403` | A | P0 | — |
| TC-BE-ADM-09 | Customer search | by phone/CNIC | search | lookup via `*_hash`; results masked | I | P0 | — |
| TC-BE-ADM-10 | Customer 360 | seeded | GET | profile, KYC status, accounts, devices, transactions, complaints — via owning module services; PII masked | I | P0 | — |
| TC-BE-ADM-11 | PII reveal | support with `pii:reveal` | `POST /reveal {field, reason}` | value returned; audit row with reason | A | P0 | TC-ADM-02 |
| TC-BE-ADM-12 | Reveal without reason | — | — | `400` | A | P0 | TC-ADM-02 |
| TC-BE-ADM-13 | Reveal without permission | role lacking `pii:reveal` | — | `403`; attempt audited | A | P0 | — |
| TC-BE-ADM-14 | Maker creates limit change | ops maker | POST | `approvals` row `pending`; no effect yet | I | P0 | — |
| TC-BE-ADM-15 | Same user approves | maker approves own | — | `409 SELF_APPROVAL_NOT_ALLOWED` | A | P0 | TC-ADM-03 |
| TC-BE-ADM-16 | Second user approves | checker | approve | change executed once; audit rows for both | I | P0 | TC-ADM-03 |
| TC-BE-ADM-17 | Double approve race | 2 checkers parallel | approve | executed once; second `409 STATE_CONFLICT` | I | P0 | — |
| TC-BE-ADM-18 | Reject | checker rejects | — | not executed | I | P0 | — |
| TC-BE-ADM-19 | Approval expiry | 24 h pending | job | `expired` | I | P2 | — |
| TC-BE-ADM-20 | Account block via maker-checker | — | approve | account `blocked`; transfers rejected; customer notified | I | P0 | — |
| TC-BE-ADM-21 | KYC override | manual_review case | maker approve + checker | case `approved` → account opening flow | I | P0 | — |
| TC-BE-ADM-22 | Payload tamper | change approval payload after creation | approve | rejected (payload hash) | I | P0 | — |
| TC-BE-ADM-23 | Audit append-only | app DB role | `UPDATE/DELETE audit_logs` | permission denied | I | P0 | TC-ADM-04 |
| TC-BE-ADM-24 | Every admin call audited | call each endpoint | — | `audit_logs` row per call incl. reads of PII | I | P0 | ADM-4 |
| TC-BE-ADM-25 | Audit search | seeded | filter by actor/date/action | correct, paginated, p95 < 1 s | I | P1 | — |
| TC-BE-ADM-26 | Customer actions audited | login, transfer | — | rows with actor_type `customer` | I | P1 | — |
| TC-BE-ADM-27 | Velocity alert | 6 transfers in 10 min | rule run | alert with linked payment ids | I | P1 | TC-ADM-05 |
| TC-BE-ADM-28 | Large amount alert | > threshold | — | alert | I | P1 | — |
| TC-BE-ADM-29 | New payee + large | — | — | alert | I | P1 | — |
| TC-BE-ADM-30 | Failed PINs then transfer | 4 wrong PINs then transfer | — | alert | I | P1 | — |
| TC-BE-ADM-31 | Alert dedupe | rule fires twice same window | — | one open alert | I | P1 | — |
| TC-BE-ADM-32 | Alert queue actions | compliance assigns / closes | — | state + audit | A | P1 | — |
| TC-BE-ADM-33 | FAQ CMS | publish | — | FAQ visible to app; audited | A | P1 | SUP-1 |
| TC-BE-ADM-34 | Mass assignment | extra fields in admin DTOs | — | `400` | A | P0 | TC-SEC-11 |
| TC-BE-ADM-35 | Error leakage | force 500 | — | problem+json without stack | A | P0 | TC-SEC-17 |
| TC-BE-ADM-36 | Log masking | all admin flows | grep | revealed PII never logged | I | P0 | TC-SEC-09 |

## 5. Example integration test

```ts
it('blocks the maker from approving their own limit change', async () => {
  const s = await startStack();
  const maker = await s.seed.staff({ role: 'operations' });
  const req = await s.admin(maker).post('/admin/v1/approvals').send({ action: 'limit.change', payload: { customerId: s.ids.c1, daily: '300000.00' } }).expect(201);
  const self = await s.admin(maker).post(`/admin/v1/approvals/${req.body.id}/approve`);
  expect(self.status).toBe(409);
  expect(self.body.code).toBe('SELF_APPROVAL_NOT_ALLOWED');
  expect(await s.db.count('audit_logs', { action: 'approval.self_approve_denied' })).toBe(1);
});
```

## 6. Exit criteria

P0 green; `admin`/`audit` coverage ≥ **80%**; role matrix test auto-generated from OpenAPI covers 100% of `/admin/v1` routes.
