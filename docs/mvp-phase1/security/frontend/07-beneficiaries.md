# Frontend Security — 07 Beneficiaries (Add / Edit / Delete, Title Fetch, Cooling-off)

**Requirements:** TRF-7, TRF-2 (title fetch) · **Screens:** Beneficiary list/add/edit (missing, DI-14/DI-22), 09 title-fetch card
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/07-beneficiaries.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Add payee by Raast ID / IBAN / account + bank, fetch and show the account title before saving, nickname, delete; new payees have a cooling-off period with reduced limit; adding may require OTP step-up (`428`). |
| Data handled | Payee account numbers (PII), titles, nicknames, cooling-off end time, phone contacts (if Raast ID picked from contacts). |
| Endpoints | `POST /v1/title-fetch`, `GET/POST /v1/beneficiaries`, `PATCH/DELETE /v1/beneficiaries/{id}`, `POST /v1/challenges/{id}/otp` |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Spoofing | APP scam payee | Scammer tells victim to add "safe account" | Funds lost | High | Title fetch shown prominently; mismatch warning when typed name ≠ title; cooling-off limit; scam copy on add screen | T2 |
| 2 | Tampering | Title spoofed in UI | Hooked client shows a different title | User misled | Low | Title rendered only from API response; saved beneficiary carries server title | T4 |
| 3 | Info disclosure | Title-fetch scraping | Script enumerates accounts to harvest names | Privacy breach | Medium | Server rate limit; client debounces and only calls on explicit "Verify" | T6 |
| 4 | Elevation | Bypass cooling-off | Client hides banner and sends big amount | Large scam payment | Low | Enforced server-side (`BENEFICIARY_COOLING_OFF`); client shows remaining time | T2 |
| 5 | Info disclosure | Contacts over-collection | App uploads the address book | Privacy breach | Medium | Contacts read locally on demand via `expo-contacts` picker; only the chosen number is used; nothing uploaded | — |
| 6 | Spoofing | Step-up bypass | Hook to skip OTP screen | Payee added without OTP | Low | Server requires completed challenge (`X-Challenge-Id`) | T1 |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | Beneficiary list in memory cache only; no persisted full account numbers. |
| AUTH | Add/delete are security-relevant: device signature + Idempotency-Key on `POST`; handle `428` → OTP screen → retry same key with `X-Challenge-Id`. |
| NETWORK | Pinned. |
| PLATFORM | `FLAG_SECURE` on the add screen and OTP. Contacts permission asked only when the user taps "Choose from contacts". Clipboard paste allowed for IBAN input but validate format; never auto-read clipboard. |
| CODE | zod: IBAN `^PK\d{2}[A-Z]{4}\d{16}$` + mod-97 check; Raast ID = valid mobile; account number digits 8–20; nickname ≤ 30, no control/RTL-override chars (`‮`). Render titles as plain text. |
| PRIVACY | Show masked account (`•• 1234`) in list; full only on detail with `FLAG_SECURE`. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-BEN-01 | Title shown before save | Add payee | Save disabled until title fetched and shown | P0 | TC-TRF-12 |
| TC-SEC-FE-BEN-02 | Name mismatch | Type "Ali Khan", title returns "Usman Khan" | Clear mismatch warning; requires explicit confirmation | P0 | TC-TRF-12 |
| TC-SEC-FE-BEN-03 | Title tamper | Frida modifies displayed title | Saved beneficiary keeps server title; later screens show server value | P1 | TC-SEC-07 |
| TC-SEC-FE-BEN-04 | Scraping | Script many title-fetch calls via UI automation | 429 with `Retry-After`; UI shows wait | P0 | TC-SEC-12 |
| TC-SEC-FE-BEN-05 | OTP bypass | Hook to drop `X-Challenge-Id` | Server returns 428 again; payee not added | P0 | TC-TRF-10 |
| TC-SEC-FE-BEN-06 | Cooling-off | Pay new payee above reduced limit | `BENEFICIARY_COOLING_OFF` with remaining time shown | P0 | TC-TRF-11 |
| TC-SEC-FE-BEN-07 | Mass assignment | Add `coolingUntil: null`, `title` to POST body | 400 unknown field | P0 | TC-SEC-11 |
| TC-SEC-FE-BEN-08 | IDOR on edit/delete | Use another customer's beneficiary ID | 404 | P0 | TC-SEC-01 |
| TC-SEC-FE-BEN-09 | Nickname injection | `‮`, `<b>`, 200 chars | Rejected / sanitised | P1 | TC-SEC-10 |
| TC-SEC-FE-BEN-10 | IBAN checksum | Invalid mod-97 IBAN | Rejected client-side | P1 | — |
| TC-SEC-FE-BEN-11 | Contacts upload | Pick a contact; inspect traffic | Only chosen number sent in title-fetch; no contacts upload | P1 | — |
| TC-SEC-FE-BEN-12 | Clipboard auto-read | Copy an IBAN, open add screen | App does not read clipboard until user pastes | P2 | — |
| TC-SEC-FE-BEN-13 | Missing signature | Drop `X-Device-Signature` | 401 `INVALID_SIGNATURE` | P0 | TC-SEC-03 |
| TC-SEC-FE-BEN-14 | Security notification | Add payee | Notification received | P1 | — |

## 5. Design-related security notes

- **DI-14 / DI-22** — No beneficiary list, add or edit screens; no cooling-off notice. Screen 09 shows only a fetched Raast title. Build add flow with title fetch → mismatch warning → OTP if required → saved with cooling-off banner.
- **DI-16** — Raast ID (phone) is shown unmasked on screens 09–11. Mask it in lists and receipts.
- Add scam-awareness copy on the add-payee screen ("Has someone asked you to add this account? The bank will never ask you to move money to a 'safe account'.") — Phase 2 adds risk-triggered interstitials (SEC-1).

## 6. Release checklist (this feature)

- [ ] Title fetched and shown before save; mismatch warning
- [ ] OTP step-up retry with same Idempotency-Key
- [ ] Cooling-off message from server
- [ ] Contacts used locally only
- [ ] Input validation incl. RTL override chars
