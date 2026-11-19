# Backend Security — 14 Back-office (Admin API)

**Features:** ADM-1…ADM-5 · **Modules:** `admin`, `audit`, monitoring alerts · **Phase:** 1 (P0)
**Related:** [security.md §10](../../../security.md#10-back-office-security) · [backend spec](../../backend/14-back-office.md) · [api.md §7](../../../api.md#7-admin-api) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

`/admin/v1/*`: SSO login, customer search, customer 360, KYC review, account block/unblock (maker-checker), limit changes (maker-checker), monitoring alert queue, complaints, FAQ CMS, audit log search, PII reveal.

| Data | Class |
|---|---|
| All customer PII (masked by default) | PII |
| Staff identities, roles | Internal |
| Approvals (maker-checker) | Compliance |
| `audit_logs` | Compliance (append-only) |
| SSO client secret, session cookies | Secret |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Elevation | Role escalation | Support calls compliance endpoint | T9 | API5 BFLA |
| Info disclosure | Insider browsing PII | Bulk reveal CNICs | T9 | API3 |
| Tampering | Self-approval | Maker approves own limit change | T9 | API5 |
| Repudiation | Audit tampering | DELETE from `audit_logs` | T9 | — |
| Spoofing | Phished staff credentials | No MFA | T2 | API2 |
| Tampering | CSRF on admin web | Forged POST from another site | T6 | API8 |
| Info disclosure | Export / mass search | Search `a` returns all customers | T9 | API4, API6 |
| Spoofing | Access from internet | Admin API exposed publicly | T6 | API8 |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Network | Separate ALB / path guarded by IP allowlist or VPN; WAF; `/admin/v1` not reachable from mobile edge | V14.x |
| C2 | SSO + MFA | OIDC with phishing-resistant MFA (WebAuthn) for admin role, MFA for all; `amr` claim checked | V2.x L3 |
| C3 | Sessions | Secure, HttpOnly, SameSite=Strict cookies; 15 min idle timeout; CSRF token on state-changing requests; strict CORS (admin origin only); CSP | V3.x, V13.x |
| C4 | RBAC | Roles support / operations / compliance / admin with explicit permissions (`customer:read`, `pii:reveal`, `kyc:decide`, `account:block`, `limits:change`, `faq:publish`, `audit:read`); `@RequirePermissions()` + `PermissionsGuard` on every route; default deny | V4.1 |
| C5 | PII masking | Serializers mask by default; `POST /admin/v1/customers/{id}/reveal { field, reason }` requires `pii:reveal`, reason ≥ 10 chars, returns value once, audited; reveal rate limit 20/hour/staff | V8.3 |
| C6 | Maker-checker | `approvals` table: action, payload hash, maker_id, checker_id, status; checker ≠ maker (DB CHECK + service); payload hash verified at execution; expiry 24 h | V4.x |
| C7 | Search limits | Min 3 chars or exact identifier (phone/CNIC → hashed lookup), max 50 results, no bulk export in Phase 1 | V11.1 |
| C8 | Audit log | `audit_logs` insert-only: app role has `INSERT, SELECT` only; `REVOKE UPDATE, DELETE, TRUNCATE`; optional hash chain (`prev_hash`) for tamper evidence; every admin request audited (actor, action, target, IP, reason) | V7.2, V7.3 |
| C9 | Monitoring alerts | Rules (velocity, large amount, new beneficiary + large transfer) create alerts; alert actions audited | — |
| C10 | Staff role changes | Maker-checker; break-glass logged and alerted | V4.x |
| C11 | Logging | Same masking logger; no PII reveal values in logs | V7.1 |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-ADM-01 | Role check | Support token → `POST /admin/v1/kyc/{id}/decision` | 403 | P0 | TC-ADM-01 |
| TC-SEC-BE-ADM-02 | Route permission sweep | Script: every admin route × every role | Matches permission matrix | P0 | TC-ADM-01 |
| TC-SEC-BE-ADM-03 | PII masked default | Customer 360 response | CNIC, phone, IBAN masked | P0 | TC-ADM-02 |
| TC-SEC-BE-ADM-04 | Reveal without reason | Reveal with empty reason | 400 | P0 | TC-ADM-02 |
| TC-SEC-BE-ADM-05 | Reveal audit | Reveal CNIC | Audit row with staff, reason, field | P0 | TC-ADM-02 |
| TC-SEC-BE-ADM-06 | Self-approval | Same user creates and approves | Rejected | P0 | TC-ADM-03 |
| TC-SEC-BE-ADM-07 | Approval payload swap | Approve, then change payload before execution | Execution rejected (hash mismatch) | P0 | — |
| TC-SEC-BE-ADM-08 | Audit immutability | `UPDATE audit_logs …` / `DELETE` as app role | Permission denied | P0 | TC-ADM-04 |
| TC-SEC-BE-ADM-09 | Non-allowlisted IP | curl from outside | Denied | P0 | TC-SEC-18 |
| TC-SEC-BE-ADM-10 | No MFA | OIDC token without MFA `amr` | Denied | P0 | TC-SEC-18 |
| TC-SEC-BE-ADM-11 | CSRF | Cross-origin form POST to block account | Rejected (SameSite + CSRF token) | P0 | — |
| TC-SEC-BE-ADM-12 | Session timeout | Idle 15 min | Re-auth required | P1 | — |
| TC-SEC-BE-ADM-13 | Mass search | Search `a` | 400 (min length) / ≤ 50 results | P1 | — |
| TC-SEC-BE-ADM-14 | Reveal rate limit | 21 reveals/hour | 429 + alert | P1 | TC-SEC-12 |
| TC-SEC-BE-ADM-15 | Mobile token on admin | Customer JWT on `/admin/v1` | 401 | P0 | TC-SEC-02 |
| TC-SEC-BE-ADM-16 | XSS in admin | Customer-controlled fields rendered | Escaped; CSP blocks inline | P0 | TC-SEC-10 |
| TC-SEC-BE-ADM-17 | Monitoring alert | Seed velocity pattern | Alert with linked payments | P1 | TC-ADM-05 |
| TC-SEC-BE-ADM-18 | DAST | ZAP authenticated scan of admin | No high/critical | P0 | TC-SEC-19 |

## 5. Monitoring & detection

- Alerts: reveals per staff > threshold, admin logins outside hours / new IP, failed permission checks, break-glass use, approvals with very short maker→checker time.
- Kill switches are operated from here and themselves require maker-checker.

## 6. Release checklist

- [ ] Permission matrix reviewed by compliance and tested
- [ ] DB grants on `audit_logs` verified in prod migration
- [ ] SSO MFA enforced; IP allowlist applied
