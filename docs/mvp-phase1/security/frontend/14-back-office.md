# Frontend Security — 14 Back-office Web (Next.js Admin)

**Requirements:** ADM-1 … ADM-5 · **Screens:** none designed (DI-23) — login (SSO), customer search, Customer 360, KYC review, maker-checker approvals, audit log search, monitoring alert queue, complaints, FAQ CMS
**Related:** [security.md §10](../../../security.md#10-back-office-security) · [frontend spec](../../frontend/14-back-office.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Staff web app for support, operations, compliance and admin roles. |
| Data handled | Full customer PII (masked by default), KYC images, transactions, audit logs, staff session. Highest insider-risk surface (T9). |
| Endpoints | `/admin/v1/*` (separate guard, IP allowlist) |
| Stack | Next.js (App Router) + shadcn/ui; server components / route handlers call the API with the staff session. |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Spoofing | Staff credential phishing | Fake SSO page | Full PII access | Medium | SSO with phishing-resistant MFA (FIDO2/WebAuthn) for admins; IP allowlist / VPN | T9 |
| 2 | Tampering | XSS from customer data | Complaint text / name contains script | Session theft, actions as staff | Medium | React auto-escaping; no `dangerouslySetInnerHTML`; strict CSP with nonces; Markdown for FAQ sanitised (DOMPurify) | T6 |
| 3 | Tampering | CSRF on state-changing actions | Staff visits malicious page | Unwanted block/approval | Low | `SameSite=Strict` cookies + CSRF token on mutations; `Origin` check | — |
| 4 | Tampering | Clickjacking | Admin framed in attacker page | Tricked approvals | Low | `frame-ancestors 'none'`, `X-Frame-Options: DENY` | — |
| 5 | Elevation | Hidden UI treated as authorisation | Support user calls compliance endpoint directly | Unauthorised action | Medium | UI hiding is cosmetic; API enforces RBAC; tests call endpoints directly | T9 |
| 6 | Elevation | Self-approval in maker-checker | Same user approves own request | Control bypass | Medium | Server rejects; UI hides approve button for own requests | T9 |
| 7 | Info disclosure | PII reveal abuse | Staff reveals CNICs without reason | Insider leak | Medium | Masked by default; reveal requires reason text; audited; auto re-mask after 60 s; watermark with staff ID | T9 |
| 8 | Info disclosure | Bulk export / copy | Staff copies lists | Data exfiltration | Medium | No CSV export in Phase 1; pagination limits; DLP watermark | T9 |
| 9 | Info disclosure | Session hijack | Stolen cookie | Admin access | Low | `HttpOnly; Secure; SameSite=Strict; __Host-` cookies; 15-min idle timeout; absolute 8 h | — |
| 10 | Info disclosure | PII in browser cache/history | Back button shows revealed PII | Leak on shared PC | Low | `Cache-Control: no-store` on PII pages; no PII in URLs (POST/IDs only) | T10 |
| 11 | Tampering | Supply chain | Malicious npm package in admin bundle | Data theft | Low | Lockfile, SCA, SRI on any external script (prefer none), CSP `script-src 'self' 'nonce-…'` | T11 |

## 3. Required client controls (ASVS / web)

| Area | Control |
|---|---|
| Session storage | Session in `__Host-` `HttpOnly` `Secure` `SameSite=Strict` cookie. **Nothing** sensitive in `localStorage`/`sessionStorage`/IndexedDB. |
| Auth | SSO (OIDC) with MFA enforced by the IdP; admins use FIDO2 keys. Idle timeout 15 min with warning at 13 min; absolute timeout; logout revokes session server-side. |
| Network | HTTPS only, HSTS (`max-age=63072000; includeSubDomains; preload`). Strict CORS: admin origin only. |
| Headers | CSP: `default-src 'self'; script-src 'self' 'nonce-{n}'; style-src 'self' 'nonce-{n}'; img-src 'self' data: <s3-presigned-host>; connect-src 'self' <api-host>; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`. Plus `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` (camera, mic, geolocation off). |
| CSRF | Double-submit or synchroniser token on all mutations; server checks `Origin`. |
| Output | No `dangerouslySetInnerHTML`; FAQ Markdown sanitised with DOMPurify; customer text rendered as text. |
| Authorisation UI | Menus and buttons driven by permissions from the session, **but** every action is re-checked by the API. Maker cannot see "Approve" on own request. |
| PII | Masked by default (`35201-•••••••-9`); "Reveal" → reason modal → API call → reveal for 60 s → re-mask; watermark overlay with staff email + timestamp on Customer 360 and KYC images. KYC images via 5-min pre-signed URLs, `Cache-Control: no-store`. |
| Logging | Browser error reporting scrubs PII; no customer data in client logs. |
| Dependencies | `pnpm audit`, Dependabot, no third-party analytics on admin. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-ADM-01 | Non-allowlisted IP | Access admin from outside VPN | Denied | P0 | TC-SEC-18 |
| TC-SEC-FE-ADM-02 | MFA enforcement | Log in with SSO without MFA | Denied | P0 | TC-SEC-18 |
| TC-SEC-FE-ADM-03 | Stored XSS | Customer name/complaint `<img src=x onerror=alert(1)>`; open in admin | Rendered as text; CSP report if any attempt | P0 | TC-SEC-10 |
| TC-SEC-FE-ADM-04 | CSP | ZAP + manual header check | CSP with nonces, no `unsafe-inline`/`unsafe-eval` | P0 | TC-SEC-19 |
| TC-SEC-FE-ADM-05 | CSRF | Cross-site form POST to block-account action | Rejected (token/Origin) | P0 | — |
| TC-SEC-FE-ADM-06 | Clickjacking | Frame admin in another origin | Refused | P1 | — |
| TC-SEC-FE-ADM-07 | Cookie flags | Inspect cookies | `__Host-`, `HttpOnly`, `Secure`, `SameSite=Strict` | P0 | — |
| TC-SEC-FE-ADM-08 | Idle timeout | Idle 15 min | Logged out; server session revoked | P0 | — |
| TC-SEC-FE-ADM-09 | Hidden UI bypass | Support role calls compliance endpoint with Burp | 403 | P0 | TC-ADM-01 |
| TC-SEC-FE-ADM-10 | Self-approval | Maker approves own request via API | Rejected | P0 | TC-ADM-03 |
| TC-SEC-FE-ADM-11 | PII reveal | Reveal CNIC without reason / with reason | Requires reason; audit entry; re-masks after 60 s | P0 | TC-ADM-02 |
| TC-SEC-FE-ADM-12 | Browser storage | Inspect localStorage/sessionStorage/IndexedDB after use | No PII, no tokens | P0 | — |
| TC-SEC-FE-ADM-13 | Back-button cache | Reveal PII, logout, press back | No PII shown (`no-store`) | P1 | — |
| TC-SEC-FE-ADM-14 | PII in URLs | Inspect URLs / Referer | No CNIC/phone in URLs | P1 | — |
| TC-SEC-FE-ADM-15 | KYC image URL | Copy pre-signed image URL; open after 5 min | Denied | P1 | — |
| TC-SEC-FE-ADM-16 | IDOR across roles | Change customer ID in Customer 360 for a restricted case | Policy enforced server-side | P1 | TC-SEC-01 |
| TC-SEC-FE-ADM-17 | DAST | ZAP full scan on staging admin | No high/critical | P0 | TC-SEC-19 |
| TC-SEC-FE-ADM-18 | Error leakage | Trigger API errors | Generic messages; no stack traces | P1 | TC-SEC-17 |
| TC-SEC-FE-ADM-19 | Audit visibility | Perform an action; search audit log | Entry visible; no edit/delete controls exist | P0 | TC-ADM-04 |
| TC-SEC-FE-ADM-20 | Dependency scan | `pnpm audit`, Snyk on admin | No high/critical | P0 | TC-SEC-19 |

## 5. Design-related security notes

- **DI-23** — There is no back-office design. Before build, design must include: masked-by-default PII with a reveal-with-reason pattern, maker-checker request/approve screens that show "requested by" and block self-approval, a session-timeout warning, and a watermark on PII views.
- The back-office must not reuse the mobile dark glass theme blindly; dense tables need contrast ≥ 4.5:1 (see DI-24/DI-25).

## 6. Release checklist (this feature)

- [ ] SSO + MFA (FIDO2 for admins), IP allowlist
- [ ] CSP with nonces, HSTS, frame-ancestors none, CSRF tokens
- [ ] Secure cookies; 15-min idle timeout
- [ ] PII masked by default; reveal with reason, audited
- [ ] RBAC verified by direct API calls, not UI
- [ ] ZAP scan clean
