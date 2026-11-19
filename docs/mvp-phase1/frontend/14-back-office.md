# 14 · Back-office Admin Web — Frontend

**Status:** Draft · **Phase:** 1 (P0) · **Requirements:** ADM-1, ADM-2, ADM-3, ADM-4, ADM-5, ONB-3/ONB-5 (manual review), SUP-1, SUP-2, SUP-3
**App:** `src/apps/admin` (Next.js App Router + shadcn/ui + TanStack Query + orval client)
**Related:** [requirements.md §1.10](../../requirements.md#110-back-office) · [api.md §7 Admin API](../../api.md#7-admin-api) ·
[security.md §10](../../security.md#10-back-office-security) · [design-issues.md](../design-issues.md) (DI-23) ·
Backend: [../backend/14-back-office.md](../backend/14-back-office.md)

---

## 1. What

An internal web app for **support, operations, compliance and admin** staff:
- SSO login with MFA, roles, IP allowlist (ADM-1).
- **Customer 360**: profile, KYC status, accounts, devices, transactions, complaints; **PII masked by default, reveal-with-reason, logged** (ADM-2).
- **Maker-checker** for limit changes, account block/unblock and KYC overrides — a second, different user approves (ADM-3).
- **Audit log** search by user/date/action (ADM-4).
- **Monitoring alerts** queue (velocity, large amount, new beneficiary + large transfer) (ADM-5).
- **KYC manual-review queue** (liveness failed ×3, sanctions potential match, NADRA retry exhausted) (ONB-3, ONB-5).
- **Complaints** handling with SLA, **FAQ CMS**, **branches/ATM CMS** (SUP-1..3).

There is **no design** for the back-office (DI-23). It uses shadcn/ui defaults with a neutral **light** theme (staff work long hours on
desktop; the mobile dark "Sleek" look does not apply), dense tables, and the same Inter + tabular figures for money.

## 2. Roles & permissions (UI gating; server enforces)

| Permission | support | operations | compliance | admin |
|---|---|---|---|---|
| `customer:read` (masked) | ✓ | ✓ | ✓ | ✓ |
| `pii:reveal` | — | ✓ | ✓ | ✓ |
| `complaint:manage` | ✓ | ✓ | ✓ | — |
| `kyc:review` | — | — | ✓ | — |
| `account:block` (maker) | — | ✓ | ✓ | — |
| `limit:change` (maker) | — | ✓ | — | — |
| `approval:decide` (checker) | — | ✓ | ✓ | — |
| `alert:manage` | — | ✓ | ✓ | — |
| `audit:read` | — | — | ✓ | ✓ |
| `cms:faq`, `cms:branches` | ✓ (faq) | ✓ | — | ✓ |
| `staff:manage` (maker-checker) | — | — | — | ✓ |

The matrix is **returned by the API** in `GET /admin/v1/me` (`permissions: string[]`); the UI hides/disables actions without the
permission, but never relies on that for security (backend guards, TC-ADM-01). Final matrix to confirm with compliance (FQ-14-1).

## 3. Life cycle

### 3.1 Session

```
/login → redirect to IdP (OIDC, e.g. Azure AD/Okta; FQ-14-2) with PKCE
       → callback /api/auth/callback (Next.js route handler, server-side) → exchange code → session cookie
          (httpOnly, Secure, SameSite=Strict, 15-min idle timeout, 8-h absolute)
       → GET /admin/v1/me → permissions
idle 15 min → client modal "Session expiring in 60 s" → logout
```
Tokens stay **server-side** (Next.js server components / route handlers call `/admin/v1`); the browser never holds the admin bearer token.
CSP strict, CSRF token on mutations, no third-party scripts.

### 3.2 Maker-checker

```
maker submits change (reason required) → POST /admin/v1/approvals { action, targetId, payload, reason }
   → status pending_approval (UI shows "Waiting for approval by another user")
checker opens Approvals queue → sees diff (before → after), maker, reason, time
   → Approve (re-auth/MFA step-up if required) | Reject (reason required)
   → server applies change; audit entries written
same user tries to approve own request → button disabled + server 403 (TC-ADM-03)
```

### 3.3 PII reveal

```
masked field "35201-•••••••-9" + eye button (only with pii:reveal)
 → dialog "Reason for viewing" (select: Customer call / KYC review / Fraud investigation / Other + free text min 10 chars)
 → POST /admin/v1/customers/{id}/reveal { fields:["cnic"], reason } → value shown for 60 s, then re-masked
 → audit log entry (TC-ADM-02)
```

## 4. UI

### 4.1 Routes (`src/apps/admin/src/app/`)

| Route | Screen | Permission |
|---|---|---|
| `(auth)/login/page.tsx` | SSO start | — |
| `(dashboard)/layout.tsx` | Sidebar nav, top bar (user, role, env badge "PROD" red / "STAGING"), session timer | any |
| `(dashboard)/page.tsx` | Overview: my queues counts (alerts, KYC reviews, approvals, complaints near SLA) | any |
| `(dashboard)/customers/page.tsx` | Customer search | `customer:read` |
| `(dashboard)/customers/[id]/page.tsx` | Customer 360 (tabs) | `customer:read` |
| `(dashboard)/kyc/page.tsx` + `kyc/[caseId]/page.tsx` | KYC manual-review queue + case | `kyc:review` |
| `(dashboard)/alerts/page.tsx` + `alerts/[id]/page.tsx` | Monitoring alerts queue + detail | `alert:manage` |
| `(dashboard)/approvals/page.tsx` + `approvals/[id]/page.tsx` | Maker-checker queue | `approval:decide` |
| `(dashboard)/complaints/page.tsx` + `complaints/[id]/page.tsx` | Complaints | `complaint:manage` |
| `(dashboard)/audit/page.tsx` | Audit log search | `audit:read` |
| `(dashboard)/cms/faqs/...` | FAQ CMS (list, edit, publish) | `cms:faq` |
| `(dashboard)/cms/branches/...` | Branches/ATMs CMS | `cms:branches` |
| `(dashboard)/staff/...` | Staff & roles (maker-checker) | `staff:manage` |

### 4.2 Customer search

- Search by phone, CNIC, account number/IBAN, customer id, ticket number. Input is sent to the API which hashes for lookup (`*_hash`);
  the UI never shows full PII in results — results show name, masked phone `0300•••4567`, masked CNIC, KYC status, account status.
- Minimum 4 chars for partial name search; exact match for identifiers.

### 4.3 Customer 360 (`customers/[id]`)

Header: name, customer id, KYC status badge, account status badge, actions (Block account / Unblock — maker; Change limits — maker).

Tabs:
| Tab | Content |
|---|---|
| Profile | Masked CNIC, phone, DOB (masked year?), address; reveal buttons; created at |
| KYC | Case status timeline, checks (NADRA, liveness, sanctions) with result + reason codes, document thumbnails via short-lived signed URLs (reveal-logged) |
| Accounts | Accounts with masked IBAN, available/ledger balance (tabular), status, limits (effective, per channel) |
| Devices | Bound device model/platform, status, bound_at, last_seen; Phase 1 read-only (revoke is Phase 2) |
| Transactions | Server-paginated table: date, type, rail, amount, status, counterparty (masked), network ref; filters; row → payment detail with status timeline (payment_events) |
| Complaints | Ticket list |
| Notifications | Sent notifications (type, channel, status) — no OTP content ever shown |
| Audit | Audit entries for this customer |

### 4.4 KYC review case

- Left: document images (CNIC front/back, selfie) loaded through signed URL (≤ 5 min), watermark with staff id; right: OCR data, NADRA result,
  liveness attempts, sanctions hits (list name, score, matched fields).
- Decision panel: Approve / Reject (reason code select: `NADRA_MISMATCH`, `ID_UNREADABLE`, `SANCTIONS_HIT`, …) / Request re-capture.
  A **KYC override** (approving despite a failed automated check) goes through maker-checker (ADM-3).
- Case lock: opening a case assigns it to the reviewer ("Assigned to you"); others see "In review by S. Ahmed".

### 4.5 Monitoring alerts queue

- Table: created, rule (velocity / large amount / new payee + large transfer / failed PINs then transfer / near-limit), customer, amount,
  severity, status (open, in_review, closed_legit, closed_escalated), assignee.
- Detail: rule explanation, linked payments, customer summary, actions: Assign to me, Add note, Close as legitimate, Escalate (Phase 2
  cases), Request account block (→ maker-checker).

### 4.6 Approvals queue

- Tabs: "Waiting for me", "My requests", "History".
- Detail shows structured diff (e.g. `Raast daily limit: Rs 500,000.00 → Rs 200,000.00`), maker, reason, created; Approve/Reject buttons
  disabled for the maker with tooltip "You created this request".

### 4.7 Complaints

- Queue sorted by SLA due (overdue red badge + icon + "Overdue 2 d"), filters by status/category.
- Detail: customer summary, linked transaction, timeline, internal notes (staff-only), public reply (visible in app), status change.

### 4.8 Audit log

- Filters: actor (staff/customer id), action, target type/id, date range (required, max 31 days per query), IP.
- Results table read-only; export CSV (permission `audit:export`, itself audited). No edit/delete affordance anywhere (ADM-4).

### 4.9 CMS

- FAQ: list, create/edit with Markdown editor + preview (sanitised), category, locale (en; ur later), draft → published, version history.
- Branches: form with name, type (branch/ATM), address, city, lat/lng (map pick), hours, services; CSV import (validated preview before commit).

### 4.10 UI conventions

- shadcn/ui: `DataTable` (TanStack Table) with server-side pagination/sort, `Dialog` for reveal/decision, `Sheet` for quick views,
  `Badge` with icon + text for statuses, `Toast` for results.
- Money: `formatMoney()` from `@banking/shared` (no float), right-aligned tabular.
- Every destructive or approval action needs a reason textarea; buttons describe the action ("Submit block request").
- Accessibility: keyboard navigable tables, visible focus, WCAG AA contrast, labels on icon buttons.
- Environment banner colour per env to prevent prod mistakes.

## 5. API integration

All calls via server-side fetch to `/admin/v1/*` (orval-generated client in `src/packages/api-client`, admin target).

Contract owner: [backend/14 §5](../backend/14-back-office.md#5-api).

| Area | Endpoints |
|---|---|
| Session | `GET /admin/v1/me` (staff, role, permissions → drives which actions are shown) |
| Customers | `GET /admin/v1/customers?q=&cursor=` · `GET /admin/v1/customers/{id}` · `…/accounts` · `…/devices` · `…/transactions` · `…/complaints` · `…/kyc` · `POST …/reveal` |
| KYC | `GET /admin/v1/kyc/cases?status=manual_review` · `GET /admin/v1/kyc/cases/{id}` · `GET /admin/v1/kyc/documents/{id}/url` (60 s image URL) · `POST /admin/v1/kyc/cases/{id}/decision` |
| Alerts | `GET /admin/v1/alerts?status=&rule=` · `GET /admin/v1/alerts/{id}` (linked payments) · `PATCH /admin/v1/alerts/{id}` (`{ status, assigneeId, note }`: assign, add note, close) |
| Approvals | `GET /admin/v1/approvals?status=&role=checker` · `POST /admin/v1/approvals` · `POST /admin/v1/approvals/{id}/approve` · `/reject` · `/cancel` |
| Complaints | `GET /admin/v1/complaints` · `GET/PATCH /admin/v1/complaints/{id}` · `POST /admin/v1/complaints/{id}/messages` · `POST /admin/v1/complaints/{id}/transition` |
| Audit | `GET /admin/v1/audit-logs?actorId=&targetId=&action=&from=&to=&cursor=` · `POST /admin/v1/audit-logs/export` |
| CMS | `GET/POST/PATCH /admin/v1/faqs` · `POST /admin/v1/faqs/{id}/publish` · `GET/POST/PATCH /admin/v1/branches` |

Approval create body:
```json
{ "actionType": "account.block", "targetId": "0193…",
  "payload": { "reason": "suspected_fraud" }, "reason": "Alert AL-2211: velocity rule, customer confirmed not them" }
```

Error mapping: `403` → "You don't have permission for this action" (and hide action on refetch of `/me`); `409 STATE_CONFLICT` →
"This item was changed by someone else. Reload."; `409 PAYLOAD_CHANGED` → "The target changed since this request was made. Create a new request."; `409 SELF_APPROVAL_NOT_ALLOWED` →
"You can't approve your own request".

Query keys: `['admin', resource, params]`; mutations invalidate the queue and the detail. Polling queues every 30 s (no websockets Phase 1).

## 6. Code structure

```
src/apps/admin/
  src/app/(auth)/login/page.tsx
  src/app/(dashboard)/{layout,page}.tsx
  src/app/(dashboard)/{customers,kyc,alerts,approvals,complaints,audit,cms,staff}/...
  src/app/api/auth/[...]/route.ts       # OIDC callback, session
  src/middleware.ts                      # session check, redirects; IP allowlist enforced at edge/WAF
  src/features/
    customers/  kyc-review/  alerts/  approvals/  complaints/  audit/  cms-faq/  cms-branches/  staff/
      api/ (server actions or query hooks)  components/  schemas.ts  types.ts
  src/components/ui/                     # shadcn generated
  src/components/                        # DataTable, MaskedField, RevealDialog, ReasonDialog, StatusBadge, PermissionGate
  src/lib/{auth.ts, api.ts, permissions.ts, money.ts → re-export shared}
```

`PermissionGate` component: `<PermissionGate perm="pii:reveal">…</PermissionGate>`.

## 7. Edge cases

- Revealed PII must not be stored in client cache/localStorage; clear on re-mask and on route change.
- Two checkers approve simultaneously → second gets 409.
- Maker leaves the company → pending requests remain; admin can cancel (audited).
- Signed image URL expired while viewing → refetch on error.
- Large audit queries → enforce date range; server-side pagination only.
- Browser back after logout must not show cached PII pages → `Cache-Control: no-store` on dashboard routes.

## 8. Acceptance checklist

- [ ] SSO + MFA login, 15-min idle timeout, IP allowlist (ADM-1, TC-SEC-18).
- [ ] Customer 360 tabs complete; PII masked by default; reveal requires reason and is audited (ADM-2, TC-ADM-02).
- [ ] Maker-checker for limits, block/unblock, KYC override, staff roles; self-approval blocked (ADM-3, TC-ADM-03).
- [ ] Audit log searchable; no edit/delete UI (ADM-4, TC-ADM-04).
- [ ] Alerts queue with linked payments (ADM-5, TC-ADM-05).
- [ ] KYC manual-review queue and decisions (TC-ONB-09, TC-ONB-10).
- [ ] FAQ CMS publish reflected in app without release (SUP-1).
- [ ] Role check: support user cannot see compliance actions (TC-ADM-01).

## 9. Open questions

| # | Question | Owner |
|---|---|---|
| FQ-14-1 | Final RBAC matrix | Compliance |
| FQ-14-2 | IdP (partner's AD vs our Okta/Entra) | Security / Partner |
| FQ-14-3 | Back-office design (DI-23) — accept shadcn defaults or commission a design? | Design |
| FQ-14-4 | Hosting: admin behind VPN only, or WAF + allowlist? | Security |
