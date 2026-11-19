# Frontend test plan — 14 Back-office web (Next.js admin)

**Status:** Draft · **Phase:** 1 (MVP) · **App:** admin web (Next.js + shadcn/ui) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [ADM-1…ADM-5](../../../requirements.md#110-back-office), ONB-5 (manual review), SUP-1/SUP-2 (FAQ CMS, complaints) |
| Feature spec | [../../frontend/14-back-office.md](../../frontend/14-back-office.md) |
| Master test plan | [../../../testing.md §5.9, §6](../../../testing.md#59-back-office) (TC-ADM-01…05, TC-SEC-18) |
| Design issues covered | [DI-23](../../design-issues.md) (no back-office design exists) |

In scope: SSO login + MFA, role-based navigation (support, operations, compliance, admin), customer search and Customer 360, PII masking and reveal-with-reason, KYC manual review queue, maker-checker approvals, monitoring alerts queue, complaints workbench, FAQ CMS, audit log search, session timeout (15 min).

Code under test:
- `src/apps/admin/src/app/(auth)/login/page.tsx`, `(app)/customers/*`, `(app)/kyc-review/*`, `(app)/approvals/*`, `(app)/alerts/*`, `(app)/complaints/*`, `(app)/faqs/*`, `(app)/audit/*`
- `src/apps/admin/src/features/<feature>/` (api hooks, components), `src/apps/admin/src/lib/auth/` (session, RBAC `can()`), `src/apps/admin/src/components/ui/` (shadcn)

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Vitest | `can(role, permission)`, masking helpers, table filter → query mapper |
| Component | Testing Library (React) + MSW | Pages, forms, role-gated UI, reveal dialog |
| E2E | Playwright `tests/e2e/admin/*.spec.ts` against staging API with seeded staff users | Full workflows with two staff (maker + checker) |
| Accessibility | axe-core in Playwright + keyboard-only pass | WCAG 2.1 AA |
| Browsers | Chrome, Edge, Firefox latest; 1280px and 1920px | — |

## 3. Test data and mocks

| Fixture | Value |
|---|---|
| Staff | `support1`, `ops1`, `ops2`, `compliance1`, `admin1` (SSO test IdP) |
| Customer | masked `cnicMasked:"35202-*******-9"`, `phoneMasked`, KYC `manual_review` case, 2 devices, 30 txns, 1 complaint |

| Endpoint (`/admin/v1`) | Mocks |
|---|---|
| `GET /customers?q=` | results; empty; `403` |
| `GET /customers/{id}` | 360 payload (masked) |
| `POST /customers/{id}/reveal` | `{ field, reason }` → `200 { value }` · `403` (no `pii:reveal`) |
| `GET /kyc-cases?status=manual_review`, `POST /kyc-cases/{id}/decision` | `202 pendingApproval` (override needs checker) |
| `GET /approvals`, `POST /approvals/{id}/approve` | `200` · `409 SELF_APPROVAL_NOT_ALLOWED` |
| `GET /alerts` | velocity / large amount / new payee alerts |
| `GET /audit-logs?actor=&action=&from=&to=` | paginated |
| `GET/POST/PUT /faqs` | CMS |
| any | `401 STAFF_UNAUTHENTICATED`, `403 FORBIDDEN`, `403 IP_NOT_ALLOWED` |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-ADM-01 | SSO login with MFA | test IdP | Login | Redirect to IdP, MFA, back to dashboard; no local password form | E | P0 | ADM-1 |
| TC-FE-ADM-02 | IP not allowlisted | 403 IP_NOT_ALLOWED | Open app | Access-denied page, no data | E | P0 | TC-SEC-18 |
| TC-FE-ADM-03 | Role-based nav | support1 | Login | Only Support pages visible (customers, complaints, FAQ read) | C | P0 | TC-ADM-01 |
| TC-FE-ADM-04 | Forbidden route | support1 | Open `/approvals` URL | 403 page; API 403 mapped | C/E | P0 | TC-ADM-01 |
| TC-FE-ADM-05 | Customer search | ops1 | Search by phone/CNIC/name | Results masked; search term not in URL query for PII (POST or hashed) | C | P0 | ADM-2 |
| TC-FE-ADM-06 | Customer 360 tabs | — | Open customer | Profile, KYC, accounts, devices, transactions, complaints | C | P0 | ADM-2 |
| TC-FE-ADM-07 | PII masked by default | — | 360 | CNIC/phone/IBAN masked | C | P0 | ADM-2 |
| TC-FE-ADM-08 | Reveal needs reason | has `pii:reveal` | Click Reveal | Dialog requires reason (min 10 chars); value shown 60 s then re-masked | C | P0 | TC-ADM-02 |
| TC-FE-ADM-09 | Reveal without permission | support1 | — | Reveal button absent; API 403 handled | C | P0 | TC-ADM-02 |
| TC-FE-ADM-10 | KYC review queue | compliance1 | Open queue | Cases with check results (NADRA, liveness, sanctions) and document viewer (signed URLs) | C | P0 | ONB-5 |
| TC-FE-ADM-11 | KYC decision | — | Approve/Reject with reason code | Decision posted; override shows "Pending second approval" | C | P0 | ADM-3 |
| TC-FE-ADM-12 | Maker-checker self approval | ops1 created request | ops1 opens approval | Approve disabled + server 409 mapped "A second person must approve" | C/E | P0 | TC-ADM-03 |
| TC-FE-ADM-13 | Maker-checker second approver | ops2 | Approve | Status Approved; diff of change shown before approving | E | P0 | TC-ADM-03 |
| TC-FE-ADM-14 | Account block request | ops1 | Block account with reason | Creates approval request, not immediate block | C | P0 | ADM-3 |
| TC-FE-ADM-15 | Limit change request | ops1 | Change limit | Approval request; values validated as decimal strings | C | P1 | ADM-3 |
| TC-FE-ADM-16 | Alerts queue | compliance1 | Open alerts | List with rule, customer, linked payments; filter by rule/status | C | P1 | TC-ADM-05 |
| TC-FE-ADM-17 | Alert actions | — | Acknowledge / escalate | Status updates; audit entry visible | C | P1 | ADM-5 |
| TC-FE-ADM-18 | Audit log search | admin1 | Filter by actor, action, date | Paginated results; no edit/delete controls anywhere | C | P0 | TC-ADM-04 |
| TC-FE-ADM-19 | Complaints workbench | support1 | Update status + note | Status saved; SLA countdown; overdue highlighted (icon+text) | C | P1 | SUP-2 |
| TC-FE-ADM-20 | FAQ CMS | support lead | Create/edit/publish FAQ | Preview; publish appears in app without release | E | P1 | SUP-1 |
| TC-FE-ADM-21 | XSS in FAQ/notes | — | Enter `<img onerror>` | Escaped in admin and app | C | P0 | TC-SEC-10 |
| TC-FE-ADM-22 | Session timeout 15 min | idle | Wait | Logged out; unsaved form warning | E | P0 | security.md §10 |
| TC-FE-ADM-23 | CSRF / cookies | — | Inspect | Secure, HttpOnly, SameSite cookies; CSRF token on mutations | E | P0 | security.md §10 |
| TC-FE-ADM-24 | Loading/empty/error states | — | Each table | Skeleton, empty message, error + retry | C | P1 | — |
| TC-FE-ADM-25 | Keyboard navigation | — | Tab through 360, dialogs | Focus visible, trap in dialogs, Esc closes | A11y | P1 | — |
| TC-FE-ADM-26 | axe scan | — | Playwright axe on each page | 0 serious/critical violations | A11y | P1 | — |
| TC-FE-ADM-27 | No PII in browser storage | — | Inspect localStorage/sessionStorage | No PII or tokens | E | P0 | TC-SEC-08 |

## 5. Example tests

```tsx
// src/apps/admin/src/features/customers/reveal-dialog.test.tsx
it('requires a reason before revealing PII', async () => {
  render(<RevealButton customerId="c1" field="cnic" />, { role: 'compliance' });
  await user.click(screen.getByRole('button', { name: /reveal cnic/i }));
  expect(screen.getByRole('button', { name: 'Reveal' })).toBeDisabled();
  await user.type(screen.getByLabelText('Reason'), 'Customer called about KYC case 123');
  await user.click(screen.getByRole('button', { name: 'Reveal' }));
  expect(await screen.findByText('35202-1234567-9')).toBeInTheDocument();
});
```

```ts
// tests/e2e/admin/maker-checker.spec.ts (Playwright)
test('maker cannot approve own limit change', async ({ browser }) => {
  const maker = await loginAs(browser, 'ops1');
  await maker.goto('/customers/c1'); await maker.getByRole('button', { name: 'Change limit' }).click();
  await maker.getByLabel('Daily limit').fill('200000.00'); await maker.getByRole('button', { name: 'Submit for approval' }).click();
  await maker.goto('/approvals');
  await expect(maker.getByRole('button', { name: 'Approve' })).toBeDisabled();
  const checker = await loginAs(browser, 'ops2');
  await checker.goto('/approvals'); await checker.getByRole('button', { name: 'Approve' }).click();
  await expect(checker.getByText('Approved')).toBeVisible();
});
```

## 6. Exit criteria

- All P0 pass in Playwright against staging; axe clean.
- Coverage ≥ 70% `src/apps/admin/src/features`, 100% `lib/auth` RBAC helpers.
