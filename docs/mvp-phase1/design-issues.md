# Phase 1 Design Review: Issues and Required Fixes

**Status:** Open · **Date:** 2026-11-19 · **Reviewed against:** [requirements.md](../requirements.md) §1 (P0), [api.md](../api.md), [security.md](../security.md), [architecture.md](../architecture.md)
**Designs reviewed:** [banking-mvp-phase1-screens.md](../design/banking-mvp-phase1-screens.md) / `.html` / `.pdf` (Screens 01–14),
[banking-insights-and-profile-screens.html](../design/banking-insights-and-profile-screens.html) (Screens 39–42),
[banking-app-design-system.md](../design/banking-app-design-system.md), [design-system/aegis-mobile-banking/MASTER.md](../../design-system/aegis-mobile-banking/MASTER.md)
**PDF version:** [design-issues.pdf](design-issues.pdf)

The frontend and backend specs in this folder follow the design. Where the design contradicts a requirement or a
security rule, or leaves a screen out, the specs follow the **corrected behaviour below** and cite the issue ID (for example
"see DI-15"). Design should update the prototype so that design and specs match again.

## Severity

| Severity | Meaning | Count |
|---|---|---|
| **Blocker** | Contradicts a P0 requirement, a security rule or a regulation. Must be fixed before build. | 11 |
| **Major** | A required Phase 1 screen or state is missing, or the design shows out-of-scope features. | 14 |
| **Minor** | Visual or consistency problem. Fix during build. | 10 |

## Summary table

| ID | Area | Screen(s) | Issue (short) | Severity | Requirement |
|---|---|---|---|---|---|
| DI-01 | Onboarding | 02, 03, 04, 05 | Step indicator wrong ("Step 1 of 3" shown twice) | Minor | ONB-1 |
| DI-02 | Onboarding | 03 | OTP input shows 4 boxes; OTP is 6 digits | Blocker | ONB-1 |
| DI-03 | Onboarding | 02 | Keypad shows only digits 1–6 | Major | ONB-1 |
| DI-04 | Onboarding | 02 | Consent checkbox pre-ticked and bundles ToS + NADRA consent | Blocker | ONB-4, privacy |
| DI-05 | Onboarding | 02, 03 | "SIM binding" wording is technically wrong | Minor | ONB-7 |
| DI-06 | KYC | 04 | No CNIC back capture, no OCR review/edit, no blur/glare rejection state | Blocker | ONB-2 |
| DI-07 | KYC | 05 | Liveness, NADRA result, PIN and account number on one screen; KYC shown as instant | Blocker | ONB-3…6, AUTH-1 |
| DI-08 | Auth | 06 | Missing biometric opt-in, integrity block, new-device, lockout, re-auth, privacy overlay | Major | AUTH-2, 4, 5, 6 |
| DI-09 | Scope | 01, 07 | Phase 2 items in Phase 1 ("Request" action, "Smart Vaults") | Major | Scope |
| DI-10 | Home | 07 | No hide/show balance toggle; no notifications entry | Major | ACC-1, NOT-2 |
| DI-11 | Data | 05, 07, 13, 41 | Invalid sample IBAN; account and card share the same last 4 | Minor | — |
| DI-12 | Formatting | all | Currency shown as "Rs", "₨" and "1.84M" | Minor | ACC-1 |
| DI-13 | History | 08 | Rows lack status/category; filters incomplete; no states; statement button incomplete | Major | ACC-2, 3, 5 |
| DI-14 | Transfers | 09 | Raast only; no rail choice, new payee entry, note; hardcoded fee and limits | Major | TRF-1…3, 5, 7 |
| DI-15 | Transfers | 10 | "Slide to send" is not authentication and fails WCAG 2.5.1; no OTP step-up | Blocker | TRF-6 |
| DI-16 | Transfers | 11 | Receipt has only a success state; recipient not masked; unsupported claim | Blocker | TRF-3, TRF-8 |
| DI-17 | Bills | 12 | Catalogue, consumer number entry, saved billers, top-up, already-paid, confirm missing | Major | BIL-1…4 |
| DI-18 | Cards | 13 | POS limit missing; no confirm/biometric on freeze/unfreeze; no report-lost/change-PIN flows | Major | CRD-2…5 |
| DI-19 | History | 14 | Transaction detail has no status timeline or re-categorise; dates disagree | Major | ACC-4, INS-1 |
| DI-20 | Insights | 39, 40 | Screen 40 (budgets, AI feed) is Phase 2/3; donut relies on colour | Major | INS-2 |
| DI-21 | Profile | 41, 42 | Phase 3 items; open Urdu decision; unverified legal claims | Major | Scope, Q5 |
| DI-22 | Coverage | — | Many Phase 1 screens have no design at all | Major | NOT-2, SUP-1…3, TRF-7, ACC-5 |
| DI-23 | Back-office | — | No back-office design | Major | ADM-1…5 |
| DI-24 | Design system | all | Type scale too small (body 10pt, caption 7.5pt); no Dynamic Type | Blocker | NFR Accessibility |
| DI-25 | Design system | all | `text-subtle #64748B` (3.5:1) used for text | Blocker | NFR Accessibility |
| DI-26 | Design system | all | Same amber for accent, active tab, pending and warning | Minor | NFR Accessibility |
| DI-27 | Design system | all | Colour and brand values disagree between documents | Minor | — |
| DI-28 | Design system | 01, 04, 12 | Emoji used as icons | Minor | — |
| DI-29 | Design system | all | Heavy blur glass on every surface; slow on low-end Android | Major | NFR Device support |
| DI-30 | Design system | MASTER §5 | Claims push signing for high-value payments (Phase 2); cites a requirement that does not exist (SEC-6) | Blocker | TRF-6, AUTH-9 |
| DI-31 | Design system | all | Dark-only theme with no recorded decision | Minor | — |
| DI-32 | Limits | 09, 41 | Regulatory limits hardcoded in the UI | Blocker | TRF-5 |
| DI-33 | Legal copy | 01, 42 | "Regulated by the State Bank of Pakistan" refers to the wrong entity | Blocker | ADR-0006 |
| DI-34 | Auth | 06, 42 | "Face ID" label only; Android uses other biometrics | Minor | AUTH-2 |
| DI-35 | Transfers | 09 | Purpose dropdown not tied to SBP purpose codes | Minor | TRF-2, api.md |

---

## Detailed issues

### DI-01 · Step indicator is wrong · Minor
**Where:** Screen 02 says "STEP 1 OF 3", and so does Screen 03. Screen 04 says "Step 2 of 3" and Screen 05 "Step 3 of 3", but the real flow has more steps (phone → OTP → CNIC front/back → review → selfie → status → device + PIN).
**Fix:** Use one progress model for the whole onboarding: **Phone · Verify · ID card · Selfie · Secure app**, 5 steps. OTP belongs to step 1–2, CNIC capture and review to step 3, liveness to step 4, device binding + PIN + biometrics to step 5. The KYC status screen sits between steps 4 and 5 and has no step number.
**Specs:** [frontend/01](frontend/01-onboarding-otp.md), [frontend/02](frontend/02-kyc-identity-verification.md), [frontend/03](frontend/03-device-binding-pin-setup.md).

### DI-02 · OTP input shows 4 boxes · Blocker
**Where:** Screen 03 shows 4 digits (5 8 2 9). ONB-1 says the OTP is **6 digits**.
**Fix:** 6 input cells, `textContentType="oneTimeCode"` (iOS) and SMS Retriever autofill (Android), and paste support. Show attempts left after a wrong code ("2 attempts left") and a lockout state after 3 failures (15 min countdown).

### DI-03 · Phone keypad incomplete · Major
**Where:** Screen 02 keypad shows only 1–6.
**Fix:** Use the system `number-pad` keyboard (better accessibility and autofill) instead of a custom keypad. Validate `3XX XXXXXXX` (10 digits after +92) with zod, and strip a leading 0.

### DI-04 · Consent pre-ticked and bundled · Blocker
**Where:** Screen 02 shows a ticked checkbox: "I agree to Terms of Service & authorize NADRA biometric verification".
**Problem:** Pre-ticked consent is not valid consent, and NADRA/biometric processing needs its own explicit consent. There is also no link to the privacy notice.
**Fix:** Two separate, **unticked** checkboxes: (1) Terms & Privacy notice (links), (2) "I authorise [partner bank] to verify my identity with NADRA and screen me against sanctions lists." The CTA stays disabled until both are ticked. The consent version and timestamp are sent to the backend and stored with the KYC case.

### DI-05 · "SIM binding" wording · Minor
**Where:** Screens 02/03: "Ensure this SIM is active... binds the SIM + phone UUID".
**Problem:** We bind a **hardware key on the device**, not the SIM (ONB-7). The text promises protection we do not give and confuses users who change SIM.
**Fix:** "We'll register this phone as your secure device. Your account will only work on this phone." Remove any mention of SIM or phone UUID.

### DI-06 · CNIC capture incomplete · Blocker
**Where:** Screen 04 shows only the front of the CNIC.
**Missing:** Back of the CNIC; an **OCR review screen** where the user checks and edits name, CNIC number, date of birth, issue/expiry date (ONB-2 says "pre-filled and editable"); and the on-device rejection state for blur or glare with guidance. "Real-time match with NADRA Verisys" on this screen is wrong: NADRA is called by the backend later.
**Fix:** Screens: CNIC front → CNIC back → Review details (editable) → upload progress. Rejection overlay: "Photo is blurry. Hold steady and avoid glare." Images go straight to S3 through pre-signed URLs.

### DI-07 · KYC shown as instant · Blocker
**Where:** Screen 05 combines liveness, "NADRA BIOMETRIC MATCHED 100%", PIN creation, the new IBAN and Raast ID, and "Activate account".
**Problems:**
1. KYC is **asynchronous** (architecture §5.2): `checks_running → approved | rejected | manual_review | pending_external`. The design has no status screen for any outcome except success.
2. The account number cannot exist before approval (ONB-6).
3. The order is wrong: device binding happens **before** PIN setup.
4. The PIN needs a confirm step and an error for weak PINs (AUTH-1: 123456, 111111).
5. "Transaction PIN" vs. login PIN: Phase 1 has **one** 6-digit PIN for both.
**Fix:** Selfie (vendor SDK) → **KYC status screen** (in progress / under review / action needed / rejected with reason and next step / approved) → push + SMS on decision → Device binding → Create PIN → Confirm PIN → Enable biometrics (optional) → Account ready (shows the IBAN and Raast ID returned by the API).

### DI-08 · Missing authentication screens · Major
**Missing:** Biometric opt-in after PIN setup; device-integrity block ("This device can't run the app safely" for root/jailbreak/emulator, AUTH-6); new-device login (OTP + selfie re-check + notice about 24 h reduced limits, AUTH-5); login lockout after 5 wrong PINs (30 min) and OTP lockout (15 min); re-authentication after 5 min idle (AUTH-4); app-switcher privacy overlay; logout.
**Fix:** Designed as standard screens in [frontend/03](frontend/03-device-binding-pin-setup.md) and [frontend/04](frontend/04-login-session.md).

### DI-09 · Phase 2 features in Phase 1 · Major
**Where:** Home quick action "Request" (request money is TRF-10, Phase 2); splash "Titanium Debit & Smart Vaults ... automated savings" (pots and round-ups are Phase 2).
**Fix:** Quick actions in Phase 1: **Send money · Pay bills · Top-up · Beneficiaries**. Splash value prop 3: "Debit card controls: freeze, limits and alerts in one tap."

### DI-10 · Home missing balance toggle and notifications · Major
**Fix:** An eye icon on the balance hero hides/shows amounts (state remembered on the device, ACC-1; balances masked as "Rs ••••••"). A bell icon with an unread badge in the header opens the notifications inbox (NOT-2).

### DI-11 · Invalid sample data · Minor
**Where:** IBAN "PK72 APEX 0092 1048 2910" has 20 characters. A Pakistani IBAN has **24**: `PK` + 2 check digits + 4-letter bank code + 16 digits. The account mask "•• 4829" and the card "•••• 4829" are identical, which suggests account and card numbers are the same.
**Fix:** Use valid-format sample data (`PK36 SCBL 0000 0011 2345 6702`) and different last-4 values for account and card.

### DI-12 · Currency format inconsistent · Minor
**Where:** "Rs 1,849,250.00", "₨ 50,000.00", "₨ 1.84M", "+Rs 350,000" all appear.
**Fix:** One formatter (`src/lib/money.ts`): `Rs 1,849,250.00` with tabular figures, sign before the symbol for credits/debits ("+ Rs 350,000.00"), always 2 decimals in money contexts, never abbreviated in balances or confirmations. Amounts come from the API as strings.

### DI-13 · Transaction history incomplete · Major
**Where:** Screen 08.
**Missing:** status on each row (pending/failed/reversed, ACC-2) and category; filters for date range, amount range and type (ACC-3; the chips "Utilities" mix category with type); pull-to-refresh, skeleton loading, empty and error states; infinite scroll. "Download e-statement" needs a month picker (last 24 months) and an async "Preparing... we'll notify you" state (ACC-5).
**Fix:** As specified in [frontend/05](frontend/05-accounts-balance-history.md) and [frontend/06](frontend/06-e-statements.md).

### DI-14 · Transfer screen covers Raast only · Major
**Where:** Screen 09.
**Missing:** choice of transfer type (own account, intra-bank, Raast by ID/IBAN, IBFT); entering a new payee (account/IBAN + bank picker → title fetch); beneficiary list and search; optional note; a cooling-off notice for new beneficiaries ("New payee: up to Rs X until 16:40", TRF-7).
**Wrong:** "Transaction fee: Rs 0.00 (Free SBP rail)" is hardcoded; the fee must come from the API. "Daily Raast limit Rs 120,000 / Rs 500,000" is ambiguous (used or remaining?) and hardcoded (see DI-32).
**Fix:** "You can send up to Rs 380,000.00 more today" from `GET /v1/limits`, with a progress bar labelled "used".

### DI-15 · Slide to confirm is not authentication · Blocker
**Where:** Screen 10, "SLIDE TO SEND MONEY".
**Problems:** TRF-6 requires **PIN or biometric** after the review screen; a slide gesture authenticates nothing. A slide-only control also fails WCAG 2.5.1 (pointer gestures need a single-tap alternative) and is hard with screen readers. There is no design for the OTP step-up above the threshold (`428 CHALLENGE_REQUIRED`).
**Fix:** The review sheet has a **"Confirm and send"** button → system biometric prompt (or PIN pad) → request signed by the device key → if the API returns 428, an OTP sheet opens and the request is retried with the same Idempotency-Key. The button is disabled while a request is in flight, which prevents double taps.

### DI-16 · Receipt incomplete and not masked · Blocker
**Where:** Screen 11.
**Problems:** Only "Transfer complete!" is designed. TRF-3 requires a **pending** state ("Processing: we'll notify you", never "failed" for an unknown outcome) and a failed state (funds returned). The recipient's Raast ID/phone "03009876543" is shown in full, but TRF-8 requires **masked parties** (`0300 •••• 543`). "Cryptographically verifiable image/PDF" is not something we build in Phase 1.
**Fix:** Three result states (completed, pending, failed). The share image masks account numbers and shows amount, date/time, reference (RRN/STAN), and sender and receiver names.

### DI-17 · Bills flow incomplete · Major
**Where:** Screen 12 shows only the inquiry result.
**Missing:** biller catalogue by category with search (BIL-1); consumer number entry with biller-specific format hint; saved billers with nicknames and one-tap inquiry (BIL-4); mobile top-up (operator, number, amount); "already paid" state (TC-BIL-02); confirmation with PIN/biometric (same as DI-15); pending and failed receipts.
**Inconsistent:** the consumer reference is "09 28104 819400 U" on Screen 12 and "09281048194" on Screen 14.

### DI-18 · Card controls incomplete · Major
**Where:** Screen 13.
**Missing:** POS limit (CRD-4 needs ATM, POS and e-commerce limits); limit editor showing the bank maximum and rejecting higher values (TC-CRD-04); confirmation for freeze and **biometric for unfreeze** (TC-CRD-02); report-lost flow (warning that it is permanent → confirm → replacement request, CRD-5); change-PIN flow through the processor's secure session (CRD-3); a "processing" state while the processor confirms (up to 5 s). The card details screen must block screenshots (AUTH-8).

### DI-19 · Transaction detail incomplete · Major
**Where:** Screen 14.
**Missing:** status timeline (ACC-4: initiated → pending → completed / failed / reversed, with times); category with a "Change category" action that applies to the merchant (INS-1); share receipt.
**Inconsistent:** the same LESCO payment is dated 12 Nov on Screen 07 and settled 18 Nov on Screen 14.

### DI-20 · Insights screens mix phases · Major
**Where:** Screens 39–40 are labelled "INS-1 to INS-7 (P1/P2)".
**Phase 1 scope:** only INS-1 (categorisation) and INS-2 (donut by category + month-over-month). Screen 40 (budgets, AI insights, auto-allocation to a pot) is Phase 2/3 and must not ship. Donut segments must be identified by label and percentage, not by colour alone.

### DI-21 · Profile screens mix phases and contain unverified claims · Major
**Where:** Screens 41–42.
**Out of scope:** "Upgrade Tier 2" (video KYC, Phase 2/3), "Switch to SME Business" (Phase 3), "Tax certificate" (not a requirement).
**Open decision:** the Urdu toggle depends on Q5 (Urdu at launch or Phase 2). Phase 1 externalises all strings but ships English only unless Q5 decides otherwise.
**Unverified claims:** "DPC insured up to Rs 500,000" and "SBP Regulated" need legal and partner confirmation (see DI-33).
**Missing:** "Log out of all devices" (TC-AUTH-10), the notification settings page showing that security alerts cannot be turned off (NOT-3), and the limits view.

### DI-22 · Phase 1 screens with no design · Major
No design exists for: notifications inbox (NOT-2); FAQ (SUP-1); complaints form, list and status (SUP-2); branch/ATM locator (map + list + city picker without location permission, SUP-3); beneficiary list/add/edit/delete (TRF-7); statements list (ACC-5); limits screen; settings; force-update screen; global offline banner; error, empty and loading states.
**Fix:** The frontend specs describe these screens using the existing design-system components. Design should add them to the prototype.

### DI-23 · No back-office design · Major
ADM-1…5 (SSO login, customer 360 with masked PII and reveal-with-reason, maker-checker queue, audit log search, monitoring alert queue, KYC manual review, complaints, FAQ CMS) have no design.
**Fix:** [frontend/14](frontend/14-back-office.md) defines the screens with stock shadcn/ui layouts (light theme, data tables), which is good enough for internal staff until design delivers.

### DI-24 · Type scale too small · Blocker
**Where:** design-system §4.2: Body 10pt, Subtext 9pt, Caption 7.5pt, Inputs/CTA 12pt.
**Problem:** These sizes are below every platform minimum (iOS body 17pt, Android body 14–16sp) and the accessibility NFR (dynamic type, text scaling to 200%).
**Fix:** Inter ramp: Display 34, Title 22, Headline 17 semibold, Body 17 (minimum 15), Subhead 15, Footnote 13, Caption 12 (minimum). Balance hero 34–40 tabular. Every text uses `allowFontScaling`; rows grow with text (no fixed heights).

### DI-25 · `text-subtle` fails contrast for text · Blocker
**Where:** `#64748B` on `#080D1A` is about 3.5:1, and it is used for footnotes and disclosures (including the regulatory footnote).
**Fix:** Use `#64748B` only for non-text elements (inactive icons with a label, dividers). All text uses at least `text-secondary #94A3B8` (6.8:1).

### DI-26 · Amber means both "active" and "warning" · Minor
`#F59E0B` is the CTA, the active tab, the EMV chip **and** the pending/warning state. A pending transaction then looks like a highlighted item.
**Fix:** Pending/warning states always include an icon and a text label ("Pending"); consider a distinct warning token (e.g. `#FBBF24` on a tinted background) to separate state from brand.

### DI-27 · Colour and brand values disagree · Minor
- Primary CTA: gold `#B45309` (Phase 1 screens doc) vs. amber→cyan gradient (design system) vs. `ctaGold #F59E0B→#D97706`.
- Splash gradient `#070B14 → #172554` vs. canvas `#080D1A`; balance hero gradient in the Phase 1 doc (`#0B132B…#1C2D4F`) differs from `balanceHero` in the design system.
- Brand "Apex" in every design vs. folder `design-system/aegis-mobile-banking`; final brand depends on Q3 (white-label vs. co-brand).
**Fix:** The design-system file is the single source of truth (`src/apps/mobile/src/theme/`). Brand name goes in config, not hardcoded.

### DI-28 · Emoji icons · Minor
The splash value props (⚡ 🛡️ 💳), CNIC placeholder (👤), success sheets and the profile rows use emoji, although the design system says "no emojis". Emoji render differently per OS and have no stable accessibility label.
**Fix:** Lucide icons (`lucide-react-native`), 1.75–2 px stroke, with `accessibilityLabel` or `accessibilityElementsHidden` when decorative.

### DI-29 · Blur glass on every surface · Major
Every card, the dock and every sheet uses `backdrop-filter: blur(16–20px)`. React Native needs `expo-blur` for this, which is expensive on the low-end Android phones in our device matrix (2–3 GB RAM, cold start < 3 s, smooth list scroll).
**Fix:** Use solid `card-glass-base` colours by default. Use real blur only on the tab dock and sheets on capable devices. Respect "Reduce transparency" (iOS) and turn blur off on Android API < 31.

### DI-30 · Design system describes Phase 2 security as Phase 1 · Blocker
**Where:** MASTER.md §5: "High-value transactions trigger biometric / asymmetric push signing rather than SMS OTP" and "SEC-6" (no such requirement; SEC-1…4 are Phase 2).
**Fix:** Phase 1 = biometric/PIN on every payment + **SMS OTP step-up above the threshold** (TRF-6). In-app push approval is AUTH-9, Phase 2. Remove the SEC-6 references.

### DI-31 · Dark-only theme not recorded · Minor
The app is dark-only. That is a valid brand choice, but it is not recorded anywhere.
**Fix:** Write an ADR. Set the status bar, splash and system UI colours for dark mode, and check that OS-level light mode does not produce unreadable system dialogs.

### DI-32 · Limits hardcoded in the UI · Blocker
**Where:** Screen 09 ("Rs 120,000 / Rs 500,000"), Screen 41 ("Raast outward cap", "Daily ATM withdrawal", "Tier 1 Rs 500,000/day").
**Problem:** Limits are data-driven (`limit_rules`, by tier/product/channel) and change through maker-checker. Hardcoded values will be wrong the day they change.
**Fix:** All limit numbers come from `GET /v1/limits` (remaining and maximum per channel). Card maximums come from `GET /v1/cards`.

### DI-33 · "Regulated by the State Bank of Pakistan" · Blocker
**Where:** Screen 01 footer, Screen 42.
**Problem:** Under ADR-0006 the **partner bank** holds the licence; we are not regulated by SBP as a bank. The current text could mislead customers and regulators.
**Fix:** "Banking services provided by [Partner Bank Ltd], licensed by the State Bank of Pakistan." Final wording from Legal once Q1 and Q3 are decided. Same for the deposit-protection text.

### DI-34 · "Face ID" label only · Minor
**Where:** Screen 06 ("Face ID verification required"), Screen 42.
**Fix:** Read the available hardware with `expo-local-authentication` (`supportedAuthenticationTypesAsync`) and show "Face ID", "Touch ID", "Fingerprint" or "Biometrics" to match.

### DI-35 · Purpose dropdown not tied to purpose codes · Minor
**Where:** Screen 09 "Family Support / Personal".
**Fix:** The list comes from the API (or a shared constant in `packages/shared`) with SBP purpose codes (e.g. `0350`), shown as a native picker/sheet. The selected code is sent as `purposeCode`.

---

## What design should deliver next

1. Update Screens 02–06 for DI-01 … DI-08 (onboarding order, KYC status, PIN confirm, biometric opt-in, error screens).
2. Replace slide-to-send (DI-15) and add the OTP step-up sheet and the pending/failed receipts (DI-16).
3. Add the missing Phase 1 screens in DI-13, DI-14, DI-17, DI-18, DI-19, DI-22.
4. Fix the design-system type scale and contrast (DI-24, DI-25) and record the dark-only decision (DI-31).
5. Remove the Phase 2/3 items (DI-09, DI-20, DI-21) from the Phase 1 prototype.
6. Get Legal to approve the regulatory wording (DI-33).
7. Back-office screens (DI-23) can stay on stock shadcn/ui for the pilot.
