# Frontend Security — 09 Bills & Mobile Top-up

**Requirements:** BIL-1 … BIL-4 · **Screens:** 12 Bill inquiry; biller catalogue, consumer-number entry, saved billers, top-up, pay confirm (missing, DI-17)
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/09-bills-topup.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Browse/search billers, enter consumer number, inquiry (amount, due date, status), pay or top-up through the payment state machine with idempotency, save biller with nickname. |
| Data handled | Consumer numbers, bill holder name and address fragment, amounts, mobile numbers for top-up, aggregator reference. |
| Endpoints | `GET /v1/billers`, `POST /v1/bills/inquiry`, `POST /v1/bills/payments`, `GET/POST/DELETE /v1/saved-billers` |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Tampering | Amount changed between inquiry and pay | Hook edits amount to pay less/more | Wrong payment | Low | Payment references `inquiryRef`; server uses inquiry amount (or validates partial-pay rules) | T8 |
| 2 | Tampering | Double payment | Double tap / retry after timeout | Paid twice | Medium | Idempotency-Key per payment, persisted until final; pending state | T8 |
| 3 | Info disclosure | Inquiry used to look up others' bills | Enumerate consumer numbers to read names/addresses | Privacy | Medium | Server rate limits; client shows only holder name + area, not full address | T6 |
| 4 | Spoofing | Unauthorised payment | Unlocked phone | Funds lost | Medium | Biometric/PIN per payment; OTP over threshold | — |
| 5 | Info disclosure | Top-up number from contacts | Contacts uploaded | Privacy | Low | Local picker only | — |
| 6 | Tampering | Malicious biller icon URLs | Catalogue contains script/tracking URLs | Tracking / exploit | Low | Images only from allowlisted CDN; text rendered as plain text | T11 |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | Saved billers come from the server; no local persistence of consumer numbers. Biller catalogue (non-sensitive) may be cached on disk. |
| CRYPTO | Idempotency-Key from CSPRNG; device signature on payment. |
| AUTH | Same confirm flow as transfers ([08](08-transfers.md)): biometric/PIN → sign → optional OTP (428). |
| NETWORK | Pinned; image hosts allowlisted. |
| PLATFORM | `FLAG_SECURE` on pay confirmation. Deep links to a biller may preselect it but never prefill amount and never skip inquiry. |
| CODE | Consumer number validated against the biller's regex from the catalogue; mobile number zod; top-up amount from allowed denominations/range. Amount as integer minor units. |
| PRIVACY | Show bill holder name truncated, area only. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-BIL-01 | Amount tamper | Frida edits amount after inquiry | Server rejects / uses inquiry amount | P0 | TC-SEC-11 |
| TC-SEC-FE-BIL-02 | Double tap pay | Tap 5× | One payment | P0 | TC-TRF-07 |
| TC-SEC-FE-BIL-03 | Timeout | Mock aggregator timeout | Pending; same key on retry; never double-paid | P0 | TC-BIL-04 |
| TC-SEC-FE-BIL-04 | Already paid | Inquiry on paid bill | Pay button hidden/disabled; clear message | P0 | TC-BIL-02 |
| TC-SEC-FE-BIL-05 | Inquiry rate limit | Automate many inquiries | 429 handled | P1 | TC-SEC-12 |
| TC-SEC-FE-BIL-06 | Consumer number injection | SQL/script/long strings | Rejected by biller regex | P0 | TC-SEC-10 |
| TC-SEC-FE-BIL-07 | Biometric bypass | Hook biometric success | No signature → refused | P0 | TC-SEC-07 |
| TC-SEC-FE-BIL-08 | Missing signature | Drop signature header | 401 | P0 | TC-SEC-03 |
| TC-SEC-FE-BIL-09 | IDOR saved biller | Delete another customer's saved biller ID | 404 | P0 | TC-SEC-01 |
| TC-SEC-FE-BIL-10 | Deep link | `app://bills/pay?biller=lesco&amount=1` | Inquiry required; amount ignored | P0 | TC-SEC-15 |
| TC-SEC-FE-BIL-11 | Image host | Catalogue entry with non-allowlisted icon URL | Not loaded; placeholder | P2 | — |
| TC-SEC-FE-BIL-12 | Receipt masking | Share bill receipt | Consumer number partly masked, aggregator ref shown | P1 | TC-BIL-03 |
| TC-SEC-FE-BIL-13 | Logs | grep for consumer numbers / phone | Absent | P1 | TC-SEC-09 |

## 5. Design-related security notes

- **DI-17** — Only the inquiry result exists. Missing: catalogue + search, consumer-number entry, saved billers, top-up, pay confirmation with biometric/PIN, pending receipt, already-paid state. Screen 12 "PAY BILL NOW" goes straight to payment with no authentication — must open the same confirm + auth step as transfers.
- **DI-17** — Consumer ref differs between screen 12 (`09 28104 819400 U`) and 14 (`09281048194`). Use one canonical format from the API.
- Screen 12 shows "HAMZA TARIQ (GULBERG III)"; limit to name + area, never full address.

## 6. Release checklist (this feature)

- [ ] Pay uses inquiry reference; idempotency persisted
- [ ] Auth step before every bill/top-up payment
- [ ] Pending state; no double pay
- [ ] Input validated per biller regex
