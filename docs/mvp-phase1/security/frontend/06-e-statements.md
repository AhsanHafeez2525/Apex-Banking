# Frontend Security — 06 e-Statements

**Requirements:** ACC-5 · **Screens:** Statements list / month picker (missing, DI-13), PDF viewer
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/06-e-statements.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Pick a month (last 24), request generation (`202`), get push when ready, open PDF from a signed URL valid 5 min, view/share. |
| Data handled | Statement PDF (full name, full IBAN, all transactions), signed S3 URL, statement ID. |
| Endpoints | `POST /v1/accounts/{id}/statements`, `GET /v1/statements/{id}` |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Info disclosure | PDF left on device | Downloaded to Documents / Downloads | Full statement on lost phone | High | Download to cache dir, delete on viewer close and on logout | T10 |
| 2 | Info disclosure | Signed URL leaked | URL in logs, shared instead of the file | Anyone downloads within 5 min | Low | Never log or share the URL; share the file | T10 |
| 3 | Info disclosure | IDOR on statement ID | Hooked client requests another ID | Other customer's statement | Low | Server ownership; 404 | T7 |
| 4 | Spoofing | Fake statement push | Phishing notification "Your statement is ready" with link | Credential phishing | Medium | Push payload carries only the statement ID; app fetches via API; no external links | T2 |
| 5 | Info disclosure | Screenshots of statement | Screen sharing scam | Leak | Medium | `FLAG_SECURE` on PDF viewer | T3 |
| 6 | Tampering | Malicious PDF | Compromised storage serves a crafted PDF | Viewer exploit | Low | Use maintained `react-native-pdf`; no JS in PDF; host allowlist on URL | T11 |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | PDF saved to `FileSystem.cacheDirectory/statements/<id>.pdf`, excluded from backup, deleted when the viewer closes, on logout and on app start (sweep). Never into Photos/Downloads unless the user explicitly shares/saves via the OS share sheet. |
| NETWORK | Signed URL host must match the S3 allowlist; download over TLS. API calls pinned. |
| PLATFORM | `FLAG_SECURE` on the viewer. Share via `expo-sharing` (file, not URL). Push handler opens the statements screen only after login. |
| CODE | Month picker limited to the last 24 months client-side; server validates. Poll `GET /statements/{id}` with backoff (2 s, 4 s, 8 s, max 60 s) or wait for push. |
| PRIVACY | Warn before sharing: "This statement contains your full account number and all transactions." |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-STM-01 | PDF residue | Open a statement, close viewer; inspect sandbox | File deleted | P0 | TC-SEC-08 |
| TC-SEC-FE-STM-02 | Residue after logout/crash | Kill app while viewing; relaunch; inspect | Startup sweep removes it | P1 | TC-SEC-08 |
| TC-SEC-FE-STM-03 | Backup | `adb backup` / iTunes backup with a statement open | Not included | P1 | TC-SEC-08 |
| TC-SEC-FE-STM-04 | URL expiry | Capture signed URL on test build; open after 5 min | Access denied | P0 | TC-ACC-06 |
| TC-SEC-FE-STM-05 | URL in logs | grep logs/Sentry for `X-Amz-Signature` | Absent | P0 | TC-SEC-09 |
| TC-SEC-FE-STM-06 | IDOR | Hook to fetch another customer's statement ID | 404 | P0 | TC-SEC-01 |
| TC-SEC-FE-STM-07 | Host allowlist | Hook response to point URL at attacker host | Client refuses | P1 | — |
| TC-SEC-FE-STM-08 | Screenshot | Screenshot viewer | Blocked | P1 | — |
| TC-SEC-FE-STM-09 | Push deep link | Send a crafted push with a URL field | App ignores URLs; opens statements screen after login | P0 | TC-SEC-15 |
| TC-SEC-FE-STM-10 | Month out of range | Hook to request 36 months ago | Server 400; client shows message | P2 | TC-SEC-10 |
| TC-SEC-FE-STM-11 | Share warning | Tap share | Warning dialog, then OS share sheet with file | P2 | — |
| TC-SEC-FE-STM-12 | Polling abuse | Background/foreground rapidly | Polling bounded; no rate-limit errors | P2 | TC-SEC-12 |

## 5. Design-related security notes

- **DI-13** — History screen has "DOWNLOAD E-STATEMENT (PDF)" with no month picker or generating state; there is no statements screen. Build the month list with `generating` / `ready` / `failed` states. A direct "download" implies a synchronous file and encourages saving to Downloads.
- **DI-21** — Profile screen 41 mentions "Tax Cert" (FBR certificate). Not a Phase 1 requirement; leave out until specified.

## 6. Release checklist (this feature)

- [ ] PDFs only in cache, deleted on close/logout/start
- [ ] Signed URL never logged; host allowlist
- [ ] `FLAG_SECURE` on viewer
- [ ] Push opens in-app screen only
