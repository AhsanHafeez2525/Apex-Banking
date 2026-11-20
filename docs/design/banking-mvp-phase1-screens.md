# Apex Mobile Banking — MVP Phase 1 Prototype Screen Journey

**Document Type:** Mobile UI Prototype Architecture & Visual Specification  
**Target Platform:** Mobile-First (React Native / Expo iOS & Android)  
**Methodology:** Integrated `@design-mobile-apps` + `@ui-ux-pro-max` + `@frontend-design`  
**Typography Strategy:** 100% Unified **Inter** with OpenType Tabular Figures (`tnum`)  
**Scope:** Functional Requirements Phase 1 (P0) — [docs/requirements.md](../requirements.md)  
**Deliverables:**
- 📑 **High-Fidelity Prototype PDF (9 Pages, 18 Screens in Linear Sequence):** [banking-mvp-phase1-screens.pdf](banking-mvp-phase1-screens.pdf)
- 🌐 **Interactive Standalone HTML Prototype:** [banking-mvp-phase1-screens.html](banking-mvp-phase1-screens.html)

---

## 1. Prototype Sequence & End-to-End User Journey (18 Screens)

The prototype screens are strictly ordered in a continuous, realistic user journey:

```
[Phase 1: App Launch & Brand Onboarding]
Screen 01: Splash Screen / Welcome (Brand Identity, Partner Bank SBP License, Value Props)
   ↓
[Phase 1A: Authentication, Login & Recovery Suite]
Screen 01A: Institutional Login & Biometric Access (Mobile/CNIC Toggle, 6-Digit MPIN, Face ID, 5-Attempt Lockout)
   ↓
Screen 01B: Forgot Password / Identity Recovery (NADRA CNIC + Mobile Validation, SMS OTP Verification, Countdown)
   ↓
Screen 01C: Change Security MPIN Lifecycle (Current PIN Verification, Anti-Pattern Rules, Real-Time Validation)
   ↓
Screen 01D: Credential Reset & Security Audit State (Enclave Sync, Instant Push/SMS Dispatch NOT-3, Emergency Freeze)
   ↓
[Phase 1B: New User Onboarding]
Screen 02: Step 1 of 5 — Enter Mobile Number (+92 Format, Device Registration, Unbundled Consent, Full Keypad)
   ↓
[Phase 2: OTP & Identity Verification]
Screen 03: Step 2 of 5 — Verify Mobile (6-Digit OTP, SMS Retriever Autofill, 3 Attempts Countdown)
   ↓
Screen 04: Step 3 of 5 — Smart CNIC Dual-Scan (Front/Back Capture, Editable OCR Review, Blur Quality Check)
   ↓
Screen 05: Step 4 & 5 of 5 — Liveness & PIN Setup (Async KYC Status, PIN Confirm, Weak PIN Block, Valid 24-char IBAN)
   ↓
Screen 06: Biometric Authentication Lock (Hardware-Neutral Face ID/Fingerprint, Device Integrity Check, Lockout Timer)
   ↓
[Phase 3: Core Banking Dashboard & Ledger]
Screen 07: Core Home Dashboard (Balance Masking Toggle, Unread Notification Dot, Quick Actions, Distinct Account/Card)
   ↓
Screen 08: All Transactions & Search (Category Chips, Transaction Status Tags, Month Picker e-Statements)
   ↓
[Phase 4: Money Transfer Rails & Biometric Auth]
Screen 09: Send Money (Rail Selector: Raast/Intra/IBFT, Title Fetch, Dynamic Limits, Cooling-Off Notice, SBP Purpose Code)
   ↓
Screen 10: Transfer Confirmation Bottom Sheet (Single-Tap Biometric Auth, 428 OTP Step-Up Indicator, WCAG 2.5.1)
   ↓
Screen 11: Multi-State Transfer Digital Receipt (Completed/Pending/Failed States, Masked Recipient Phone)
   ↓
[Phase 5: 1Bill Utilities & Bill Payments]
Screen 12: Pay Bills & Top-Up (500+ Biller Search, Saved Nicknames, Telco Top-Up, Duplicate Bill Protection)
   ↓
[Phase 6: Card Security & Detail Bottom Sheet]
Screen 13: Titanium Card Controls (ATM/POS/Online Spending Limits, Sub-5s Freeze, Lost Report Flow, Screenshot Block)
   ↓
Screen 14: Transaction Detail Bottom Sheet (3-Stage Status Timeline, Merchant Re-Categorization, Reconciled Ref & Date)
```

---

## 2. Key Screen Additions & Technical Implementations (Hardened for DI-01 to DI-35)

### 2.1 Screen 01: Splash Screen / Brand Onboarding
- **Obsidian Dark Theme:** Deep slate midnight with subtle specular amber aura.
- **Value Propositions (Phase 1 Scope per DI-09, Lucide SVGs per DI-28):**
  - *Instant Raast P2P Rails:* Free instant transfers to any Pakistani bank.
  - *NADRA Biometric Onboarding:* Paperless account opening in under 10 minutes.
  - *Debit Card Controls:* Freeze, limits, and real-time transaction alerts in one tap (DI-09).
- **Conversion CTAs & Regulatory Copy:**
  - Primary: *"OPEN A NEW ACCOUNT"* (Amber-to-Gold gradient).
  - Secondary: *"I already have an account · Log in"* (Routes directly to Screen 01A).
  - Regulatory Footnote (DI-33): *"Banking services provided by [Partner Bank Ltd], licensed by the State Bank of Pakistan."*

---

### 2.2 Screen 01A: Institutional Login & Biometrics
- **Dual Identifier Input:** Supports registered Pakistani mobile number (`+92 300 1234567`) or 13-digit NADRA CNIC (`42101-1234567-1`).
- **6-Digit MPIN Cells with Visibility Toggle:** Masked bullet dots with smooth focus styling, eye toggle for unmasking, preventing transcription errors while preserving privacy in transit.
- **Hardware-Neutral Biometric Sign-in (AUTH-2):** Dynamic trigger for Face ID (iOS) / Fingerprint (Android). Biometric unlock accesses the hardware keystore private key to sign a nonce challenge without exposing credentials.
- **Brute-Force Rate Limiting (AUTH-1):** Strict 5-attempt countdown before triggering an automatic 30-minute lockout.
- **Accessible Authentication (WCAG 2.2 AA):** Password managers supported, paste enabled, no cognitive memory puzzle barriers.

---

### 2.3 Screen 01B: Forgot Password / Identity Recovery
- **Multi-Factor Identity Challenge:** Binds the customer's bound phone number and 13-digit NADRA CNIC against core banking records.
- **Asynchronous OTP Step-Up:** Dispatches a 6-digit OTP to the registered SIM with an active countdown timer (`01:58`) and rate-limited resend.
- **Argon2id Standards:** Outlines cryptographic compliance and prevents credential exposure.

---

### 2.4 Screen 01C: Change Security MPIN Lifecycle
- **Existing Credential Verification:** Verifies the current 6-digit MPIN with a 5-attempt tracker before allowing modification.
- **Real-Time Anti-Pattern Validator (AUTH-1):**
  - Rejects sequential numbers (e.g. `123456`, `654321`).
  - Rejects repeating digits (e.g. `111111`, `999999`).
  - Enforces distinctness from current PIN and confirmation matching.
- **Immediate Security Notification Disclosure (NOT-3):** Explicit notice that an immediate push and SMS alert will be dispatched to all bound devices.

---

### 2.5 Screen 01D: Credential Reset & Security Audit State
- **Cryptographic Enclave Confirmation:** Confirms Argon2id hash update in hardware keystore (ONB-7).
- **Cooling-Off Period (AUTH-5, SEC-1):** Activates a 24-hour reduced limit (PKR 25,000) on external outbound transfers to mitigate fraud following PIN reset.
- **Emergency Action Link:** Instant one-tap "Didn't make this change? Freeze Account Instantly" action.

---

### 2.6 Screen 02: Mobile Phone Number Entry (Step 1 of 5)
- **Standardized 5-Step Model (DI-01):** Progress indicator standardized to *Step 1 of 5 · Enter Mobile*.
- **Country Selector:** Pre-selected `🇵🇰 +92` dropdown pill formatted for Pakistani mobile prefixes (`300 1234567`).
- **Device Security Notice (DI-05):** Discloses cryptographic hardware enclave registration: *"We'll register this phone as your secure device. Your account will only work on this phone."*
- **Unbundled Consent Checkboxes (DI-04):** Two separate, unticked checkboxes:
  1. `[ ] I agree to the Terms of Service & Privacy Notice.`
  2. `[ ] I authorise [Partner Bank Ltd] to verify my identity with NADRA and screen against sanctions lists.`
  - CTA remains disabled until both are actively checked.
- **Dedicated System Number Pad (DI-03):** Standard 0–9 numeric layout with backspace key.

---

### 2.7 Screen 03: OTP Verification (Step 2 of 5)
- **6-Digit Input Cells (DI-02, ONB-1):** 6 explicit OTP cells with focus states.
- **Native Autofill:** iOS `oneTimeCode` and Android SMS Retriever API support.
- **Rate-Limiting & Lockout (DI-02):** "3 attempts remaining" indicator and 15-minute brute-force lockout rule.

---

### 2.8 Screen 04: Smart CNIC Dual-Scan (Step 3 of 5)
- **Dual-Sided Capture (DI-06):** Front & Back selector (`[ Front Captured ✓ ]  [ Back of CNIC 📷 ]`).
- **Editable OCR Fields (DI-06, ONB-2):** Pre-filled, user-editable confirmation card for Legal Name, CNIC, DOB, and Expiry.
- **Quality Guidance (DI-06):** On-device computer vision rejects blurry images and reflections before upload.

---

### 2.9 Screen 05: Liveness & PIN Setup (Step 4 & 5 of 5)
- **Asynchronous KYC Lifecycle (DI-07):** Status badge shows *Checks Running with NADRA (2-5 mins)*; clarifies approval occurs asynchronously with push/SMS notifications.
- **PIN Setup & Confirmation (DI-07, AUTH-1):** One unified 6-digit PIN with confirmation step and weak PIN blocklist (`123456`, `111111` blocked).
- **Valid 24-Character Pakistani IBAN (DI-11):** Formatted as `PK36 SCBL 0000 0011 2345 6702`.

---

### 2.10 Screen 06: Biometric Authentication Lock
- **Hardware-Neutral Biometrics (DI-34):** Dynamic OS detection for Face ID, Touch ID, or Fingerprint.
- **Security Guardrails (DI-08):** Device integrity block check (`AUTH-6`), 14:59 lockout countdown timer, and OS app-switcher privacy blur shield (`AUTH-4`).

---

### 2.11 Screen 07 & 08: Core Dashboard & Ledger History
- **Balance Masking (DI-10, ACC-1):** Eye toggle hides amounts (`Rs ••••••`).
- **Unread Notification Dot (DI-10, NOT-2):** Header bell badge indicates unread transactional notices.
- **Phase 1 Quick Actions (DI-09):** `Send Money`, `Pay Bills`, `Top-Up`, `Beneficiaries`.
- **Distinct Account Mask (DI-11):** Account (`• 6702`) distinct from debit card (`•••• 4829`).
- **Standardized Currency (DI-12):** Uniform `Rs 1,849,250.00` tabular figures (`tnum`).
- **Transaction Statuses & Warning Token (DI-13, DI-26):** Row status pills (Completed, Pending `#FBBF24`, Failed). Month picker for async e-statements (`ACC-5`).

---

### 2.12 Screen 09 & 10: Multi-Rail Transfer & Confirmation Bottom Sheet
- **Rail Selector (DI-14):** Raast P2P, Intra-Bank, and IBFT / 1LINK choices with dynamic fee calculation.
- **Cooling-Off Threshold (DI-14, TRF-7):** Notice for new payees (Rs 25,000 maximum for first hour).
- **Dynamic Limits (DI-14, DI-32):** Real-time remaining quota from `GET /v1/limits`.
- **SBP Purpose Codes (DI-35):** Enforces SBP codes (e.g. `0350 - Family Support`).
- **Single-Tap Biometric Auth (DI-15, WCAG 2.5.1):** Replaced "slide-to-send" with single-tap `CONFIRM & SEND` button triggering hardware biometric signature.
- **OTP Step-Up Challenge (DI-15, TRF-6):** Displays `428 CHALLENGE_REQUIRED` indicator for transfers > Rs 100,000 or cooling-off payees.

---

### 2.13 Screen 11 & 12: Receipts & 1Bill Utility Payment
- **Masked Recipient Phone (DI-16, TRF-8):** `0300 •••• 543` masking.
- **Multi-State Receipts (DI-16, TRF-3):** Demonstrates Completed, Pending, and Failed terminal states.
- **1Bill Utilities (DI-17):** Biller catalog search (BIL-1), saved biller nicknames (BIL-4), mobile network top-ups, and duplicate payment check (TC-BIL-02).
- **Reconciled Data (DI-17, DI-19):** Reconciles LESCO reference (`09 28104 819400 U`) and settled date (12 Nov 2026).

---

### 2.14 Screen 13 & 14: Card Security & Detail Bottom Sheet
- **POS Spending Limit (DI-18, CRD-4):** Dedicated in-store daily spending limit editor alongside ATM and e-commerce thresholds.
- **Card Lifecycle (DI-18):** Confirmation dialog on freeze, biometric challenge on unfreeze (`TC-CRD-02`), and permanent loss termination (`CRD-5`).
- **Transaction Lifecycle Timeline (DI-19, ACC-4):** Exact timestamped progression (Initiated → Aggregator Processed → Utility Settled).
- **Merchant Re-Categorization (DI-19, INS-1):** 1-tap category override applied automatically across all future merchant transactions.
