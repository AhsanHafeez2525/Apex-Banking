# Backend 14 — Back-office (admin API)

**Phase:** 1 (P0) · **Requirements:** ADM-1, ADM-2, ADM-3, ADM-4, ADM-5 (+ ONB-5 manual review, SUP-1/2 CMS) · **Modules:** `admin`, `audit` (calls `kyc`, `accounts`, `payments`, `limits`, `support`, `devices` via their services)
**Related:** [../frontend/14-back-office.md](../frontend/14-back-office.md) · [../design-issues.md](../design-issues.md) (DI-23) · [../../security.md §10](../../security.md#10-back-office-security) · [../../api.md §7](../../api.md#7-admin-api)

---

## 1. What

The admin API (`/admin/v1`) serves the Next.js back-office used by support, operations and compliance staff:

- **SSO login + roles (ADM-1):** OIDC SSO with MFA (phishing-resistant for admins), roles `support`, `operations`, `compliance`, `admin`; IP allowlist / VPN; 15-min idle session.
- **Customer 360 (ADM-2):** profile, KYC status, accounts and balances, devices, transactions, complaints. PII masked by default; **revealing requires a reason and is audited**.
- **Maker-checker (ADM-3):** limit changes, account block/unblock, KYC overrides, staff role changes, payment reversals need a second approver (never the maker).
- **Audit log (ADM-4):** every staff and customer action, append-only, searchable by actor, target, action, date.
- **Monitoring alerts (ADM-5):** Phase 1 rule set produces alerts in a queue (velocity, large amount, new beneficiary + large transfer, etc.).
- **KYC manual review queue** (ONB-3/ONB-5), **complaints work queue** and **FAQ / branch CMS** (SUP-1/2).

There is no back-office design yet (DI-23); this API defines the screens' data. The admin app never talks to the database directly and uses the generated `api-client`.

## 2. Use cases

| # | Role | Scenario | Result |
|---|---|---|---|
| UC-1 | support | Search customer by phone | Masked results; open Customer 360 |
| UC-2 | support | Reveal full CNIC with reason "customer call verification" | Full value shown 60 s; `pii.revealed` audit |
| UC-3 | compliance | Review KYC case flagged `manual_review` (sanctions potential match) | Approve / reject with reason; approve of a sanctions hit needs checker |
| UC-4 | operations | Block account (fraud suspicion) | Approval request created; second ops/compliance approves → account blocked |
| UC-5 | operations | Change customer daily Raast limit | Maker-checker; customer gets security notification |
| UC-6 | compliance | Work monitoring alert "velocity" | Assign, add note, close as legitimate / escalate |
| UC-7 | admin | Search audit log for actor X last 7 days | Paginated results; export CSV (audited) |
| UC-8 | support | Respond to complaint, resolve | Customer sees reply |
| UC-9 | support | Publish FAQ change | Live in app within 10 min |
| UC-10 | anyone | Call from non-allowlisted IP | 403, security event |

## 3. Life cycle

### 3.1 Approval (maker-checker) state machine

```
pending ──approve (checker ≠ maker, has permission)──▶ approved ──execute──▶ executed
   │                                                       └── execution error ──▶ failed
   ├── reject (checker) ──▶ rejected
   ├── cancel (maker) ──▶ cancelled
   └── 24 h no decision ──▶ expired
```

| Action type | Maker roles | Checker roles | Executes |
|---|---|---|---|
| `account.block` / `account.unblock` | operations, compliance | operations, compliance | `AccountsService.setStatus` |
| `limit.change` (customer override) | operations | compliance | `LimitsService.setCustomerOverride` |
| `kyc.override` (approve despite failed check) | compliance | compliance (different user) | `KycService.decide` |
| `staff.role_change` | admin | admin | `StaffService.setRoles` |
| `payment.reversal` | operations | compliance | `PaymentsService.reverse` |
| `category_rules.publish`, `limit_rules.change` | operations | compliance | owning service |

Execution happens in the same DB transaction as `status = approved → executed` where the target service is in the monolith; the approval stores a `payload_hash` and the executed payload must match it.

### 3.2 Monitoring alert state machine

`open → assigned → (closed_legitimate | closed_false_positive | escalated)`; Phase 2 links escalated alerts to fraud cases.

### 3.3 Sequence — PII reveal

```
Admin UI ── POST /admin/v1/customers/{id}/reveal { field: "cnic", reason } ──▶ AdminController
  StaffAuthGuard (OIDC JWT, MFA claim) → IpAllowlistGuard → PermissionGuard('pii:reveal')
  AccountsService.decryptField(customerId, 'cnic')
  AuditService.append(actor=staff, action='pii.revealed', target=customer, data={ field, reason })
◀── 200 { value, expiresInSeconds: 60 }    # Cache-Control: no-store
```

### 3.4 Sequence — monitoring rule evaluation

```
outbox: payment.initiated / payment.completed / beneficiary.added / auth.locked / device.bound
   ──▶ MonitoringConsumer → loads customer's recent window from Redis counters + event data
   ──▶ evaluate Phase 1 rules → insert monitoring_alerts (dedupe key) → optional action:
        hold (payment stays initiated pending review)  |  require step-up  |  alert only
```

## 4. UI contract (back-office screens, DI-23)

| Screen | Endpoints |
|---|---|
| Login (SSO redirect) | `/admin/v1/auth/*` |
| Customer search | `GET /admin/v1/customers?q=` |
| Customer 360 tabs: Profile, KYC, Accounts, Devices, Transactions, Complaints, Audit | `GET /admin/v1/customers/{id}` + sub-resources |
| Reveal PII dialog (reason required) | `POST /admin/v1/customers/{id}/reveal` |
| KYC review queue + case detail (images via short-lived URLs) | `GET /admin/v1/kyc/cases?status=manual_review`, `POST …/decision` |
| Approvals inbox (mine to approve / I created) | `GET /admin/v1/approvals`, `POST …/approve|reject|cancel` |
| Monitoring alerts queue | `GET /admin/v1/alerts`, `PATCH /admin/v1/alerts/{id}` |
| Complaints queue | `GET /admin/v1/complaints`, `POST …/messages`, `POST …/transition` |
| FAQ CMS, branches | `/admin/v1/faqs`, `/admin/v1/branches` |
| Audit search | `GET /admin/v1/audit-logs` |

## 5. API

Headers: `Authorization: Bearer <staff OIDC access token>` (or secure httpOnly session cookie set by the admin BFF), `X-Request-Id`, `Idempotency-Key` on creating writes. CSRF token on cookie sessions. Every endpoint is audited by `AuditInterceptor`.

| Method | Path | Permission |
|---|---|---|
| GET | `/admin/v1/me` | any |
| GET | `/admin/v1/customers?q=&cursor=` | `customers:read` |
| GET | `/admin/v1/customers/{id}` | `customers:read` |
| GET | `/admin/v1/customers/{id}/accounts` · `/devices` · `/transactions` · `/complaints` · `/kyc` | `customers:read` |
| POST | `/admin/v1/customers/{id}/reveal` | `pii:reveal` |
| GET | `/admin/v1/kyc/cases?status=` · `/admin/v1/kyc/cases/{id}` | `kyc:review` |
| POST | `/admin/v1/kyc/cases/{id}/decision` | `kyc:review` (override → approval) |
| GET | `/admin/v1/kyc/documents/{id}/url` | `kyc:review` (60 s presigned) |
| POST | `/admin/v1/approvals` | depends on `actionType` |
| GET | `/admin/v1/approvals?status=&role=checker` | `approvals:read` |
| POST | `/admin/v1/approvals/{id}/approve` · `/reject` · `/cancel` | per action type |
| GET | `/admin/v1/alerts?status=&rule=` · `/admin/v1/alerts/{id}` (with linked payments) | `alerts:work` |
| PATCH | `/admin/v1/alerts/{id}` | `alerts:work`; body `{ status?, assigneeId?, note? }` (assign, note, close) |
| GET/POST/PATCH | `/admin/v1/complaints`, `/admin/v1/complaints/{id}`, `POST /admin/v1/complaints/{id}/messages`, `POST /admin/v1/complaints/{id}/transition` | `complaints:work` |
| GET/POST/PATCH | `/admin/v1/faqs`, `/admin/v1/faqs/{id}` | `faqs:write` |
| POST | `/admin/v1/faqs/{id}/publish` | `faqs:publish` (second person, not the author) |
| GET/POST/PATCH | `/admin/v1/branches…` | `branches:write` |
| GET | `/admin/v1/audit-logs?actorId=&targetId=&action=&from=&to=&cursor=` | `audit:read` |
| POST | `/admin/v1/audit-logs/export` | `audit:export` (async CSV, audited) |

### 5.1 Role → permission matrix

| Permission | support | operations | compliance | admin |
|---|---|---|---|---|
| customers:read | ✓ | ✓ | ✓ | ✓ |
| pii:reveal | ✓ (cnic, phone) | ✓ | ✓ | — |
| kyc:review | — | — | ✓ | — |
| approvals (account block, limits) | — | maker/checker | maker/checker | — |
| alerts:work | — | ✓ | ✓ | — |
| complaints:work | ✓ | ✓ | — | — |
| faqs:write / publish | ✓ / — | — | — / ✓ | — |
| audit:read / export | — | ✓ / — | ✓ / ✓ | ✓ / — |
| staff roles | — | — | — | maker/checker |

Admins administer staff but cannot see customer PII (separation of duties). Permissions are checked server-side by `PermissionGuard` on every route, never inferred from the UI.

### 5.2 DTO examples

```ts
class RevealPiiDto {
  @IsIn(['cnic', 'phone', 'iban', 'dob']) field: string;
  @IsString() @Length(10, 300) reason: string;
}
class CreateApprovalDto {
  @IsIn(APPROVAL_ACTION_TYPES) actionType: string;
  @IsUUID(7) targetId: string;
  @IsObject() @ValidateNested() payload: Record<string, unknown>;  // validated per actionType schema (zod)
  @Length(10, 500) reason: string;
}
class KycDecisionDto {
  @IsIn(['approve', 'reject']) decision: string;
  @IsIn(KYC_REASON_CODES) reasonCode: string;
  @Length(10, 1000) note: string;
}
class AuditQueryDto { @IsOptional() @IsUUID() actorId?; @IsOptional() @IsUUID() targetId?; @IsOptional() @Matches(/^[a-z_.]+$/) action?; @IsISO8601() from; @IsISO8601() to; }
```

Customer 360 masked response sample:

```json
{
  "id": "0193e1…", "fullName": "HAMZA TARIQ", "cnicMasked": "35201-*******-9",
  "phoneMasked": "+92 300 ***4567", "kyc": { "status": "approved", "tier": 1 },
  "status": "active",
  "accounts": [{ "id": "…", "ibanMasked": "PK** APEX **** **** **** 4829", "available": { "amount": "1849250.00", "currency": "PKR" }, "status": "active" }],
  "devices": [{ "id": "…", "model": "iPhone 16 Pro", "status": "active", "boundAt": "…", "lastSeenAt": "…" }],
  "openAlerts": 1, "openComplaints": 0
}
```

### 5.3 Errors

`401 STAFF_UNAUTHENTICATED` · `403 FORBIDDEN` (permission) · `403 IP_NOT_ALLOWED` · `403 MFA_REQUIRED` · `404 NOT_FOUND` · `409 SELF_APPROVAL_NOT_ALLOWED` · `409 STATE_CONFLICT` (approval already decided / expired) · `409 PAYLOAD_CHANGED` · `422 REASON_REQUIRED` · `429 RATE_LIMITED` (reveal > 30/h/staff → also security alert).

## 6. Data model

```sql
CREATE TABLE staff_users (
  id uuid PRIMARY KEY, sso_subject text NOT NULL UNIQUE, email text NOT NULL UNIQUE,
  display_name text NOT NULL, roles text[] NOT NULL CHECK (roles <@ ARRAY['support','operations','compliance','admin']),
  status text NOT NULL CHECK (status IN ('active','disabled')),
  last_login_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE approvals (
  id uuid PRIMARY KEY, action_type text NOT NULL, target_type text NOT NULL, target_id uuid NOT NULL,
  payload jsonb NOT NULL, payload_hash bytea NOT NULL, reason text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending','approved','rejected','cancelled','expired','executed','failed')),
  maker_id uuid NOT NULL REFERENCES staff_users(id), checker_id uuid REFERENCES staff_users(id),
  decision_note text, decided_at timestamptz, executed_at timestamptz, expires_at timestamptz NOT NULL,
  idempotency_key uuid NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT approvals_checker_not_maker CHECK (checker_id IS NULL OR checker_id <> maker_id)
);
CREATE UNIQUE INDEX approvals_one_pending_per_target ON approvals (action_type, target_id) WHERE status = 'pending';

CREATE TABLE monitoring_alerts (
  id uuid PRIMARY KEY, rule_code text NOT NULL, severity text NOT NULL CHECK (severity IN ('low','medium','high')),
  customer_id uuid NOT NULL, payment_ids uuid[] NOT NULL DEFAULT '{}',
  dedupe_key text NOT NULL UNIQUE, details jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('open','assigned','closed_legitimate','closed_false_positive','escalated')),
  assignee_id uuid REFERENCES staff_users(id), resolution_note text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX monitoring_alerts_open_idx ON monitoring_alerts (created_at) WHERE status IN ('open','assigned');

CREATE TABLE audit_logs (
  id uuid PRIMARY KEY, actor_type text NOT NULL CHECK (actor_type IN ('customer','staff','system')),
  actor_id uuid, action text NOT NULL, target_type text, target_id uuid,
  ip inet, device_id uuid, request_id text, data jsonb NOT NULL DEFAULT '{}',   -- masked
  created_at timestamptz NOT NULL DEFAULT now()
) PARTITION BY RANGE (created_at);
CREATE INDEX audit_actor_idx ON audit_logs (actor_id, created_at DESC);
CREATE INDEX audit_target_idx ON audit_logs (target_id, created_at DESC);
CREATE INDEX audit_action_idx ON audit_logs (action, created_at DESC);
-- REVOKE UPDATE, DELETE, TRUNCATE ON audit_logs FROM app_api, app_worker;   (rule 8)
-- plus trigger raising an exception on UPDATE/DELETE as defence in depth
```

Monthly partitions created ahead by a job; archived to S3 (Parquet) after the online window, never deleted before the regulatory retention period.

### 6.1 Phase 1 monitoring rules (config, versioned in code; rules engine is Phase 3)

| Code | Condition (defaults, configurable) | Action |
|---|---|---|
| `VELOCITY_COUNT` | > 10 outgoing payments in 1 h | alert (medium) |
| `VELOCITY_AMOUNT` | > PKR 300,000 outgoing in 24 h | alert (medium) |
| `LARGE_SINGLE` | single payment ≥ PKR 200,000 | alert (low) |
| `NEW_BENEFICIARY_LARGE` | first payment to a beneficiary < 24 h old ≥ PKR 50,000 | alert (high) + hold for review if ≥ PKR 100,000 |
| `NEW_DEVICE_PAYEE_LARGE` | new device (< 24 h) + new payee + amount ≥ PKR 25,000 | alert (high); blocked by device cap anyway |
| `PIN_FAILS_THEN_TRANSFER` | ≥ 3 failed PIN attempts in 1 h followed by a transfer | alert (high) |
| `JUST_UNDER_LIMIT` | ≥ 3 payments within 5 % below a limit in 24 h | alert (medium) |
| `RECON_MISMATCH` | reconciliation mismatch on an account | alert (high) + outgoing block |

Counters in Redis: `mon:cnt:{customerId}:{window}`; rule evaluation is idempotent by `dedupe_key = rule:customer:window`.

## 7. Module internals

```
modules/admin/
  admin.module.ts
  guards/ staff-auth.guard.ts  ip-allowlist.guard.ts  permission.guard.ts  mfa.guard.ts
  decorators/ require-permission.decorator.ts
  controllers/ customers.admin.controller.ts  kyc.admin.controller.ts  approvals.controller.ts
               alerts.controller.ts  complaints.admin.controller.ts  faqs.admin.controller.ts
               branches.admin.controller.ts  audit.admin.controller.ts  staff.controller.ts
  services/ customer360.service.ts  approvals.service.ts  approval-executors/*.ts  monitoring.service.ts
  consumers/ monitoring.consumer.ts
  jobs/ approvals-expire.processor.ts  audit-partition.processor.ts  audit-export.processor.ts
modules/audit/
  audit.module.ts  audit.service.ts (append only)  audit.repository.ts  audit.interceptor.ts  consumers/audit-events.consumer.ts
```

- Admin routes are mounted under a separate Nest router module with its own global guards; mobile JWTs are rejected (`aud` must be `admin`).
- `Customer360Service` composes data by calling exported services (`AccountsService`, `KycService`, `DevicesService`, `PaymentsQueryService`, `SupportService`) — no cross-module table reads.
- Approval executors are registered by injection token per `actionType`, so adding an action is additive.
- Exports of audit logs run as a worker job writing a KMS-encrypted CSV to S3 with a 5-min presigned link.

## 8. Failure handling

| Failure | Behaviour |
|---|---|
| Checker equals maker | `409 SELF_APPROVAL_NOT_ALLOWED` + DB CHECK |
| Target changed since request (e.g. limits) | `409 PAYLOAD_CHANGED`; new request required |
| Executor error | Approval `failed`, error stored, alert to ops; no partial change (single tx) |
| SSO provider down | Admin login unavailable; break-glass account (hardware key, alerted on use) |
| Audit write fails | Request fails (audit is mandatory for staff actions) |
| Monitoring consumer lag | Alert after 5 min lag; payments unaffected |

## 9. Observability & audit

- Every admin request → `audit_logs` (`staff.<resource>.<verb>`), including reads of Customer 360 (`customer.viewed`).
- Security alerts to on-call: reveal rate spike, failed admin logins > 5/10 min, access from new IP, break-glass use, approval executed outside business hours.
- Metrics: `approvals_pending`, `alerts_open{rule}`, `kyc_manual_review_age_hours`, `admin_requests_total{permission,outcome}`.

## 10. Acceptance checklist

- [ ] Role check 403 (TC-ADM-01)
- [ ] PII reveal requires reason and is audited (TC-ADM-02)
- [ ] Maker cannot approve own request (TC-ADM-03)
- [ ] Audit rows cannot be modified by app roles (TC-ADM-04)
- [ ] Velocity rule creates an alert with linked payments (TC-ADM-05)
- [ ] Sanctions hit goes to manual review queue (TC-ONB-10)
- [ ] Non-allowlisted IP / no MFA denied (TC-SEC-18)

## 11. Open questions

- SSO provider (Azure AD / Okta / Google Workspace) and hardware-key policy.
- Monitoring thresholds to be set by compliance; which rules hold payments vs. alert only.
- Does the partner bank require its own staff to access our back-office (separate tenant/roles)?
