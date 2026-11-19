# Frontend Security — 13 Support (FAQ, Complaints, Branch/ATM Locator)

**Requirements:** SUP-1, SUP-2, SUP-3 · **Screens:** Support hub, FAQ, complaint form/list/detail, locator map+list+city picker (all missing, DI-22)
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/13-support.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Back-office-managed FAQ, complaint with ticket number and SLA status, branch/ATM locator by distance or city. |
| Data handled | Complaint text (free text — users may type CNIC, card numbers, OTPs), linked transaction ID, location (optional). FAQ content from CMS. |
| Endpoints | `GET /v1/faqs`, `GET/POST /v1/complaints`, `GET /v1/branches?lat=&lng=&city=` |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Tampering | Stored XSS via FAQ CMS | Compromised admin injects HTML/JS in FAQ | Script in app WebView | Low | Render FAQ as Markdown subset to native text; no WebView; no raw HTML | T9 |
| 2 | Tampering | Complaint text XSS into admin | User submits `<script>` | Admin web compromise | Medium | Client limits length/strips control chars; admin escapes output (see [14](14-back-office.md)) | T6 |
| 3 | Info disclosure | Users paste secrets into complaints | Card number / OTP typed in text | Secrets stored and seen by staff | Medium | Client warning "Never write your PIN, OTP or full card number"; client-side PAN/OTP pattern detection prompts the user to remove it | — |
| 4 | Info disclosure | Location over-collection | Precise location sent / stored | Privacy | Low | Location only when the user taps "Near me"; foreground only; coarse rounding (3 decimals) | — |
| 5 | Spoofing | Social engineering via support | Fake "support" asks for OTP | ATO | High | Support hub copy: "We will never ask for your PIN or OTP"; official numbers from FAQ CMS | T2 |
| 6 | Info disclosure | Complaint IDOR | Read another customer's complaint | Privacy | Low | Server ownership; 404 | T7 |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | FAQ (public content) may be cached on disk. Complaints memory-only. Draft complaint not persisted (or only in memory). |
| NETWORK | Pinned. Map tiles via platform SDK. |
| PLATFORM | `expo-location` with `requestForegroundPermissionsAsync` only on demand; works without permission (city picker). Links in FAQ: only `https` to allowlisted bank domains, `tel:` official numbers; opened in system browser, not an in-app WebView. |
| CODE | Complaint form zod: categoryId from `GET /v1/complaint-categories`, subject 5–100, description 20–2,000 chars, control chars stripped, optional transaction ID from a picker (not typed). Regex warning for 13–19 digit sequences passing Luhn and 6-digit codes. |
| PRIVACY | Show ticket number and status only; no staff names. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-SUP-01 | FAQ HTML injection | CMS entry with `<script>`, `<img onerror>`, `javascript:` link | Rendered as text; link not opened | P0 | TC-SEC-10 |
| TC-SEC-FE-SUP-02 | FAQ link allowlist | FAQ link to non-bank domain | Not clickable / warning | P1 | — |
| TC-SEC-FE-SUP-03 | Complaint injection | Submit script/SQL payloads | Accepted as text only after sanitisation; no crash | P0 | TC-SEC-10 |
| TC-SEC-FE-SUP-04 | PAN in complaint | Type a Luhn-valid card number | Warning shown before submit | P1 | — |
| TC-SEC-FE-SUP-05 | Complaint IDOR | Fetch another customer's complaint ID | 404 | P0 | TC-SEC-01 |
| TC-SEC-FE-SUP-06 | Mass assignment | Add `status`, `slaDueAt` to POST | 400 | P0 | TC-SEC-11 |
| TC-SEC-FE-SUP-07 | Location denied | Deny permission | City picker; list works | P2 | TC-SUP-02 |
| TC-SEC-FE-SUP-08 | Location precision | Inspect `/branches` request | Rounded coordinates; no background location | P2 | — |
| TC-SEC-FE-SUP-09 | Permissions manifest | MobSF | Only foreground location; no background | P1 | TC-SEC-19 |
| TC-SEC-FE-SUP-10 | Rate limit | Submit many complaints | 429 handled | P2 | TC-SEC-12 |
| TC-SEC-FE-SUP-11 | Logs | grep complaint text in logs/Sentry | Absent | P1 | TC-SEC-09 |
| TC-SEC-FE-SUP-12 | Official contacts | Verify phone numbers come from CMS and match bank's published list | Match | P1 | — |

## 5. Design-related security notes

- **DI-22** — No support screens exist (FAQ, complaints, locator). Add the "We will never ask for your PIN, OTP or card number" banner on the support hub and complaint form.
- **DI-28** — Use icons, not emoji, in the support hub.

## 6. Release checklist (this feature)

- [ ] FAQ rendered as native text; link allowlist
- [ ] Complaint sanitisation and secret warning
- [ ] Location on demand, foreground only
