# Frontend Security — 08 Transfers (Own, Intra-bank, Raast, IBFT) + Receipt

**Requirements:** TRF-1 … TRF-6, TRF-8 · **Screens:** 09 Send money, 10 Confirm sheet, 11 Receipt, OTP step-up (missing, DI-15), pending/failed receipts (DI-16)
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/08-transfers.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Choose rail and payee, enter amount/purpose/note, review, authenticate (biometric/PIN), OTP above threshold, submit with `Idempotency-Key` + device signature, show final or `pending` status, share masked receipt. |
| Data handled | Amount, payee details, purpose code, note, Idempotency-Key, device signature, challenge ID, receipt data (RRN/STAN). |
| Endpoints | `GET /v1/limits`, `POST /v1/title-fetch`, `POST /v1/transfers`, `GET /v1/transfers/{id}`, `GET /v1/transfers/{id}/receipt`, `POST /v1/challenges/{id}/otp` |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Tampering | Double submit / retry → double debit | Double tap, network drop, app restart mid-request | Duplicate payment | High | One Idempotency-Key per review session, persisted in secure-store until final status; retries reuse it; button disabled while in flight | T8 |
| 2 | Tampering | Amount/payee tampering after review | Malware/hook changes body after the user confirms | Money to attacker | Low | Body signed by the device key after biometric/PIN; server verifies signature over body hash | T3, T4, T8 |
| 3 | Spoofing | Unauthorised transfer on unlocked phone | Someone picks up the phone | Funds lost | Medium | Fresh biometric/PIN **per transfer** (not slide), OTP above threshold, inactivity timeout | — |
| 4 | Spoofing | APP / social-engineering scam | Caller coaches victim through the flow | Funds lost | High | Title shown on review; purpose required; cooling-off on new payees; copy "the bank will never ask you to move money" | T2 |
| 5 | Info disclosure | Over-shared receipt | Receipt with full account numbers forwarded on WhatsApp | PII leak, social-engineering material | High | Receipt masks both parties; only RRN, amount, date, masked accounts | — |
| 6 | Repudiation | User sees "failed" for a debit that went through, sends again | Timeout shown as failure | Duplicate loss | Medium | `UPSTREAM_TIMEOUT`/unknown → show **pending**, never failed; push on final status | — |
| 7 | Tampering | Deep link prefill | `app://transfer?to=…&amount=…` from phishing SMS | Pre-filled scam payment | Medium | Deep links may open the transfer screen but never prefill amount/payee from untrusted links; always full review + auth | T2 |
| 8 | Elevation | Limit bypass via client | Hook to hide limits | Exceed limits | Low | Limits enforced server-side; client shows remaining from `/v1/limits` and `LIMIT_EXCEEDED.meta.remaining` | — |
| 9 | Info disclosure | Overlay / tapjacking on confirm | Overlay hides real amount | Wrong approval | Medium | `filterTouchesWhenObscured`, overlay detection (RASP), `FLAG_SECURE` | T3 |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | Pending transfer `{idempotencyKey, bodyHash, transferId?}` stored in `expo-secure-store` until final status, so a restart reuses the same key; deleted after final status. No receipts stored on disk except the temp image during sharing (deleted after share). |
| CRYPTO | Idempotency-Key = UUIDv7/v4 from a CSPRNG (`expo-crypto.randomUUID`). Device signature over canonical request (method + path + sha256(body) + timestamp + nonce) after biometric or PIN. |
| AUTH | Confirm = biometric prompt that unlocks the signing key, or PIN pad. `428 CHALLENGE_REQUIRED` → OTP screen → retry with **same** key + `X-Challenge-Id`. |
| NETWORK | Pinned. Timeout on `POST /transfers` → do **not** create a new key; poll `GET /transfers/{id}` or re-POST the same key. |
| PLATFORM | `FLAG_SECURE` on review sheet, OTP and receipt. Touch filtering when obscured. Share via `react-native-view-shot` + `expo-sharing` of a masked view. Deep-link allowlist: no prefilled amount/payee. |
| CODE | Amount input: digits + one decimal separator, max 2 decimals, > 0, ≤ max; stored as integer paisa string; never `parseFloat`. Purpose from the server list (SBP codes). Note ≤ 140 chars, no control chars. Submit button disabled while pending (prevents double tap). |
| RESILIENCE | RASP active; on hook detection during the flow, abort and do not sign. |
| PRIVACY | Mask payee account in review except last 4; show full title. Receipt masked. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-TRF-01 | Double tap | Tap confirm 5 times fast | One request, one payment | P0 | TC-TRF-07 |
| TC-SEC-FE-TRF-02 | Network drop on confirm | Toggle airplane mode right after confirm, then retry | Same Idempotency-Key reused; one debit; final status shown | P0 | TC-TRF-15 |
| TC-SEC-FE-TRF-03 | App killed mid-transfer | Force-stop after confirm; relaunch | Pending transfer resumed by key; no new key | P0 | TC-TRF-15 |
| TC-SEC-FE-TRF-04 | Body tamper after signing | Frida modifies amount after signature built | 401 `INVALID_SIGNATURE` | P0 | TC-SEC-03 |
| TC-SEC-FE-TRF-05 | Replay | Resend captured signed request after 61 s / same nonce | Rejected | P0 | TC-SEC-04 |
| TC-SEC-FE-TRF-06 | Key reuse with new body | Hook: same key, different amount | 409 `IDEMPOTENCY_CONFLICT`; app shows "start again" | P0 | TC-TRF-08 |
| TC-SEC-FE-TRF-07 | Biometric bypass on confirm | Frida forces biometric success | No signature; request refused | P0 | TC-SEC-07 |
| TC-SEC-FE-TRF-08 | OTP step-up | Amount above threshold | OTP screen; retry same key; completes | P0 | TC-TRF-10 |
| TC-SEC-FE-TRF-09 | Timeout shown as pending | Mock rail timeout | UI shows pending, not failed; push later | P0 | TC-TRF-04 |
| TC-SEC-FE-TRF-10 | Deep-link prefill | `adb shell am start -d "app://transfer?amount=99999&to=PK..."` | Screen opens empty or ignores params; full review + auth required | P0 | TC-SEC-15 |
| TC-SEC-FE-TRF-11 | Amount input | `1,000.505`, `-5`, `0`, `1e5`, `٣٠٠` (Arabic-Indic digits), paste of text | Rejected or normalised; no float error | P0 | TC-TRF-14 |
| TC-SEC-FE-TRF-12 | Mass assignment | Add `status`, `fee`, `customerId` to body | 400 | P0 | TC-SEC-11 |
| TC-SEC-FE-TRF-13 | Receipt masking | Share receipt; inspect image | Masked accounts; RRN, amount, date only | P0 | TC-TRF-13 |
| TC-SEC-FE-TRF-14 | Receipt temp file | Share then inspect cache | Temp image deleted | P1 | TC-SEC-08 |
| TC-SEC-FE-TRF-15 | Screenshot on review | Screenshot | Blocked | P1 | — |
| TC-SEC-FE-TRF-16 | Overlay on confirm | Overlay app over review sheet | Touches filtered; warning | P1 | — |
| TC-SEC-FE-TRF-17 | Limit display | Exceed daily limit | Message shows remaining from server | P0 | TC-TRF-06 |
| TC-SEC-FE-TRF-18 | IDOR on status/receipt | Hook to another transfer ID | 404 | P0 | TC-SEC-01 |
| TC-SEC-FE-TRF-19 | Rate limit | 31 transfers in an hour (automation) | 429 handled with friendly message | P1 | TC-SEC-12 |
| TC-SEC-FE-TRF-20 | Idempotency key randomness | Inspect 1,000 generated keys | Unique, CSPRNG-generated | P1 | — |
| TC-SEC-FE-TRF-21 | Bypass beneficiary (ad-hoc payee) | Frida/Burp: send `POST /v1/transfers` with `destination` instead of `beneficiaryId` | `400 VALIDATION_FAILED` (unknown field); the app has no code path for unsaved payees, so title fetch + cooling-off can't be skipped | P0 | TC-SEC-11 |

## 5. Design-related security notes

- **DI-15** — "SLIDE TO SEND MONEY" is not authentication (TRF-6 requires PIN or biometric) and a gesture-only control fails WCAG 2.5.1. Use a Confirm button that triggers biometric/PIN, plus the OTP step-up screen for amounts over the threshold.
- **DI-16** — Only a success receipt exists. Add `pending` and `failed` states; never show failed for an unknown outcome. Receipt shows the full Raast ID `03009876543`; mask it. Remove "cryptographically verifiable" wording — the receipt is not signed.
- **DI-14** — Fee "Rs 0.00 (Free SBP Rail)" and limit "Rs 120,000 / Rs 500,000" are hardcoded; both must come from the API, otherwise the UI can promise a fee/limit the server rejects.
- **DI-32** — No hardcoded regulatory limits.
- **DI-35** — Purpose dropdown values must map to SBP purpose codes from the server.

## 6. Release checklist (this feature)

- [ ] Idempotency key persisted until final status; reused on retry
- [ ] Per-transfer biometric/PIN signing; OTP step-up
- [ ] Pending never shown as failed
- [ ] Receipt masked; temp files deleted
- [ ] Deep links cannot prefill money fields
- [ ] Amount handled as integer minor units
