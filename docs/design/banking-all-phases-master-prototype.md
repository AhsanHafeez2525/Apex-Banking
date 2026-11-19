# Apex Mobile Banking — Master Prototype Specifications (All 5 Navigation Tabs + Sleek Showcase)

**Document Type:** Comprehensive Mobile Banking UI/UX Master Specification  
**Visual Style:** Sleek Dark Fintech (`sleek.design`) · Frosted Obsidian Glass + Specular Auras + Tabular Inter  
**Architecture Alignment:** [docs/requirements.md](../requirements.md) & [docs/architecture.md](../architecture.md)  
**Total Screens:** **42 High-Fidelity Mobile Screens** across all 5 App Tabs + **5 High-Resolution Sleek Showcase Pages** across **26 Canvas Pages**  
**Methodology:** Integrated `@frontend-design` + `@design-mobile-apps` (Sleek Engine) + `@ui-ux-pro-max`  
**Typography Strategy:** 100% Unified **Inter** with OpenType Tabular Figures (`tnum`) + **Noto Nastaliq Urdu** for native Urdu localization  

---

## 1. Master Deliverables Directory

All files are compiled and saved locally in `docs/design/`:

| Artifact | File Name | Size / Pages | Link |
|---|---|---|---|
| 📑 **Master Combined PDF (All 42 Screens + Sleek Showcase)** | `banking-all-phases-master-prototype.pdf` | 13.2 MB (26 Pages) | [Open Master PDF](file:///Users/devmac/Documents/banking/docs/design/banking-all-phases-master-prototype.pdf) |
| 🌐 **Master Combined HTML Prototype** | `banking-all-phases-master-prototype.html` | 212 KB (Interactive) | [Open Master HTML](file:///Users/devmac/Documents/banking/docs/design/banking-all-phases-master-prototype.html) |
| 📑 **Insights & Profile Standalone PDF (Screens 39–42)** | `banking-insights-and-profile-screens.pdf` | 1.2 MB (2 Pages) | [Open Insights & Profile PDF](file:///Users/devmac/Documents/banking/docs/design/banking-insights-and-profile-screens.pdf) |
| 🌐 **Insights & Profile Standalone HTML** | `banking-insights-and-profile-screens.html` | 29 KB (Interactive) | [Open Insights & Profile HTML](file:///Users/devmac/Documents/banking/docs/design/banking-insights-and-profile-screens.html) |
| 📑 **Phase 1 Standalone PDF (Screens 01–14)** | `banking-mvp-phase1-screens.pdf` | 2.8 MB (7 Pages) | [Open Phase 1 PDF](file:///Users/devmac/Documents/banking/docs/design/banking-mvp-phase1-screens.pdf) |
| 🌐 **Phase 1 Standalone HTML Prototype** | `banking-mvp-phase1-screens.html` | 90 KB (Interactive) | [Open Phase 1 HTML](file:///Users/devmac/Documents/banking/docs/design/banking-mvp-phase1-screens.html) |
| 📑 **Phase 2 Standalone PDF (Screens 15–26)** | `banking-phase2-screens.pdf` | 1.8 MB (6 Pages) | [Open Phase 2 PDF](file:///Users/devmac/Documents/banking/docs/design/banking-phase2-screens.pdf) |
| 🌐 **Phase 2 Standalone HTML Prototype** | `banking-phase2-screens.html` | 51 KB (Interactive) | [Open Phase 2 HTML](file:///Users/devmac/Documents/banking/docs/design/banking-phase2-screens.html) |
| 📑 **Phase 3 Standalone PDF (Screens 27–38)** | `banking-phase3-screens.pdf` | 2.2 MB (6 Pages) | [Open Phase 3 PDF](file:///Users/devmac/Documents/banking/docs/design/banking-phase3-screens.pdf) |
| 🌐 **Phase 3 Standalone HTML Prototype** | `banking-phase3-screens.html` | 50 KB (Interactive) | [Open Phase 3 HTML](file:///Users/devmac/Documents/banking/docs/design/banking-phase3-screens.html) |
| 🎨 **Design System Visual Spec (HTML & PDF)** | `banking-app-design-system.pdf` | 1.1 MB | [Open Design System PDF](file:///Users/devmac/Documents/banking/docs/design/banking-app-design-system.pdf) |

---

## 2. Complete 26-Page Master Prototype Sequence Map

```
========================================================================================
PHASE 1: "MVP" — FOUNDATION & CORE BANKING (P0) · PAGES 1–7 (SCREENS 01–14)
========================================================================================
Page 1:  Screen 01: Splash Screen & Welcome Experience (Institutional Trust & Partner Bank Licensing DI-33)
         Screen 02: Step 1 of 5 — Enter Mobile Number (🇵🇰 +92 Code, Device Registration, Unbundled Consent, Full Keypad DI-01, DI-03, DI-04, DI-05)
Page 2:  Screen 03: Step 2 of 5 — Mobile Verification (6-Digit OTP, SMS Retriever Autofill, 3 Attempts Countdown DI-01, DI-02)
         Screen 04: Step 3 of 5 — Smart CNIC Dual-Scan (Front/Back Capture, Editable OCR Review, Blur Quality Check DI-01, DI-06)
Page 3:  Screen 05: Step 4 & 5 of 5 — Liveness & PIN Setup (Async KYC Status, PIN Confirm, Weak PIN Block, Valid 24-char IBAN DI-01, DI-07, DI-11)
         Screen 06: Biometric Authentication Screen (Hardware-Neutral Face ID/Fingerprint, Device Integrity Check, Lockout Timer DI-08, DI-34)
Page 4:  Screen 07: Core Home Dashboard (Balance Masking Toggle, Unread Notification Dot, Quick Actions, Distinct Account/Card DI-09, DI-10, DI-11, DI-12)
         Screen 08: All Transactions & Search (Category Chips, Transaction Status Tags, Month Picker e-Statements DI-12, DI-13)
Page 5:  Screen 09: Send Money (Rail Selector: Raast/Intra/IBFT, Title Fetch, Dynamic Limits, Cooling-Off Notice, SBP Purpose Code DI-14, DI-32, DI-35)
         Screen 10: Transfer Confirmation Bottom Sheet (Single-Tap Biometric Auth, 428 OTP Step-Up Indicator, WCAG 2.5.1 DI-15)
Page 6:  Screen 11: Multi-State Transfer Digital Receipt (Completed/Pending/Failed States, Masked Recipient Phone DI-16)
         Screen 12: Pay Bills & Top-Up (500+ Biller Search, Saved Nicknames, Telco Top-Up, Duplicate Bill Protection DI-17)
Page 7:  Screen 13: Titanium Card Controls (ATM/POS/Online Spending Limits, Sub-5s Freeze, Lost Report Flow, Screenshot Block DI-18)
         Screen 14: Transaction Detail Bottom Sheet (3-Stage Status Timeline, Merchant Re-Categorization, Reconciled Ref & Date DI-17, DI-19)

========================================================================================
PHASE 2: "ENGAGE" — DAILY HABIT & RETENTION (P1) · PAGES 8–13 (SCREENS 15–26)
========================================================================================
Page 8:  Screen 15: Savings Pots Hub (Emergency, Hajj, Vehicle Goals with Mudarabah Yield)
         Screen 16: Automated Debit Card Round-Ups (Nearest Rs 10/50/100 Spare Change)
Page 9:  Screen 17: Scan Raast QR Code (Camera Viewfinder, Flashlight & Gallery Import)
         Screen 18: My Dynamic Raast QR & Payment Request Generator
Page 10: Screen 19: Scheduled Standing Orders & Recurring Beneficiary Transfers
         Screen 20: 1Bill Auto-Debit Rules with Mandatory Safeguard Limit Cap
Page 11: Screen 21: Instant Apple Pay / Google Wallet Virtual Debit Card Provisioning
         Screen 22: Granular Merchant Category Locks (Gambling Block, FX E-commerce)
Page 12: Screen 23: Live Video KYC Verification with Bank Officer (Tier 2 Upgrade)
         Screen 24: In-App Asymmetric Cryptographic Push Approval Bottom Sheet
Page 13: Screen 25: 24/7 Authenticated Support Chat with Human Banker Escalation
         Screen 26: FBR PSID / PRA Government Tax Challan Payment Rails

========================================================================================
PHASE 3: "GROW" — SCALE & ADVANCED FINTECH (P2) · PAGES 14–19 (SCREENS 27–38)
========================================================================================
Page 14: Screen 27: Multi-Currency Global Wallets (USD, GBP, EUR, AED with Live FX Lock)
         Screen 28: Global Outward Remittance (SWIFT / Local Clearing with SBP Purpose Code)
Page 15: Screen 29: AI Financial Assistant in English (Natural Language Spending Insights)
         Screen 30: AI Financial Assistant in Urdu (اردو — Noto Nastaliq Urdu Script)
Page 16: Screen 31: e-CIB Credit Score & Pre-Approved Instant Personal Loan Disbursement
         Screen 32: 1-Tap BNPL Instalment Converter on Debit Card Purchases
Page 17: Screen 33: Corporate Business Workspace Switcher (SME / Commercial Profile)
         Screen 34: Dual-Control Maker-Checker Batch Payroll Approval Flow
Page 18: Screen 35: Teen Account Parental Controls (Weekly Allowance, Spend Categories)
         Screen 36: Single-Use Disposable Burner Card (Auto-Destructs After 1 Transaction)
Page 19: Screen 37: Social Group Bill Splitting (Direct Raast P2P Tracking for Groups)
         Screen 38: Pakistan Stock Exchange (PSX) Equities & Mutual Funds Portfolio

========================================================================================
NAVIGATION EXTENSIONS: INSIGHTS & PROFILE TABS · PAGES 20–21 (SCREENS 39–42)
========================================================================================
Page 20: Screen 39: Monthly Spending Analytics & Category Donut (Accessible Labels & Percentages DI-20)
         Screen 40: Smart Category Budgets & Proactive AI Insights Feed (Designated Phase 2 Preview DI-20)
Page 21: Screen 41: Account Profile, KYC Tiers & Regulatory Limits Hub (Dynamic Limits from GET /v1/limits, Valid IBAN, SME Business marked Phase 3, Log Out All Devices DI-11, DI-21, DI-32)
         Screen 42: Hardware Security, Hardware-Neutral Biometrics & Partner Bank Legal Copy (DI-30, DI-33, DI-34)

========================================================================================
SLEEK DESIGN SHOWCASE: HIGH-RESOLUTION SLEEK ENGINE RENDERS · PAGES 22–26
========================================================================================
Page 22: Sleek Overview: Complete 4-Screen Panoramic Suite (Home, Transfer, Receipt, Cards)
Page 23: Section 1: Home Dashboard — User Shot (Viewport) & Review Shot (Full Height)
Page 24: Section 2: Raast P2P Transfer — User Shot (Viewport) & Review Shot (Full Height)
Page 25: Section 2: Transfer Success Receipt — User Shot (Viewport) & Review Shot (Full Height)
Page 26: Section 3: Card Management — User Shot (Viewport) & Review Shot (Full Height)
```

---

## 3. Navigation Architecture Alignment Across All 5 Tabs

The bottom glass dock navigation unifies all 5 core application domains:

| Tab Position | Tab Label | Active Screen Range | Primary Domain & Architecture |
|---|---|---|---|
| **Tab 1** | **Home** | Screen 07 | Core balance hero widget, sparkline, 4 circular actions, debit card preview, recent transactions |
| **Tab 2** | **Transfer** | Screens 09–11, 17–19 | Raast instant P2P, title fetch, payment bottom sheet, digital receipt, dynamic QR, scheduled orders |
| **Tab 3** | **Cards** | Screens 13, 21, 22, 36 | 3D Titanium debit card, sub-5s instant freeze, Apple/Google Pay, category locks, disposable burner card |
| **Tab 4** | **Insights** | Screens 39 & 40 | Spending analytics, MCC category donut, month-over-month trend, payday budgets, proactive AI alerts |
| **Tab 5** | **Profile** | Screens 41 & 42 | Customer 360, SBP Tier 1/2 KYC escalation, daily limits dashboard, hardware enclave, Urdu localization |

---

## 4. Phase 1 Design Review Audit: Complete Resolution Summary (DI-01 to DI-35)

All 35 design review issues identified in `docs/mvp-phase1/design-issues.pdf` have been systematically resolved across the master prototype HTML, standalone phase prototypes, and generated PDFs:

| Issue ID | Area | Severity | Requirement | Design Resolution & Implementation Details |
|---|---|---|---|---|
| **DI-01** | Onboarding | Minor | ONB-1 | Standardized on a 5-step model: Phone · Verify · ID card · Selfie · Secure app. Screen 02 is Step 1/5, Screen 03 is Step 2/5, Screen 04 is Step 3/5, Screen 05 covers Steps 4 & 5. |
| **DI-02** | Onboarding | Blocker | ONB-1 | Corrected OTP input to 6 input cells with active focus, native SMS Retriever / `oneTimeCode` autofill, "3 attempts remaining" indicator, and 15-minute brute-force lockout. |
| **DI-03** | Onboarding | Major | ONB-1 | Replaced custom 1–6 keypad with complete system numeric keyboard (0–9 digits with backspace). |
| **DI-04** | Onboarding | Blocker | ONB-4, Privacy | Unbundled consent into two separate, unticked checkboxes: (1) Terms & Privacy Notice, (2) NADRA biometric verification consent. CTA remains disabled until both are checked. |
| **DI-05** | Onboarding | Minor | ONB-7 | Removed misleading "SIM binding / UUID" wording. Corrected to hardware device registration: *"We'll register this phone as your secure device. Your account will only work on this phone."* |
| **DI-06** | KYC | Blocker | ONB-2 | Added dual-sided CNIC capture toggle (Front/Back), user-editable OCR review fields (Legal Name, CNIC, DOB, Expiry), and on-device blur/glare quality check guidance. Removed inaccurate "Real-time match with NADRA Verisys" text. |
| **DI-07** | KYC | Blocker | ONB-3…6, AUTH-1 | Separated asynchronous KYC status (`checks_running` with push/SMS notification on approval). Added PIN confirm step and weak PIN blocklist (`123456`, `111111` blocked). |
| **DI-08** | Auth | Major | AUTH-2, 4, 5, 6 | Added hardware-neutral biometric opt-in, device integrity block (`AUTH-6` no root/jailbreak), 14:59 lockout countdown timer, and OS app-switcher privacy shield note. |
| **DI-09** | Scope | Major | Scope | Removed Phase 2 "Request" action from Home Quick Actions (replaced with `Beneficiaries`); updated Splash value prop 3 to Debit card controls (freeze, limits, alerts). |
| **DI-10** | Home | Major | ACC-1, NOT-2 | Added eye toggle on balance hero to hide/show balances (`Rs ••••••`); added unread notification dot badge on bell icon (`NOT-2`). |
| **DI-11** | Data | Minor | — | Replaced invalid 20-char IBAN with valid 24-character Pakistani IBAN (`PK36 SCBL 0000 0011 2345 6702`); ensured debit card (`•••• 4829`) and account mask (`• 6702`) use different last 4 digits. |
| **DI-12** | Formatting | Minor | ACC-1 | Standardized all currency amounts to `Rs 1,849,250.00` with tabular figures (`tnum`), "+ Rs 350,000.00" / "- Rs 18,450.00", always 2 decimals; eliminated abbreviations like "1.84M". |
| **DI-13** | History | Major | ACC-2, 3, 5 | Added status badges to rows (Completed, Pending `#FBBF24`, Failed), category filter chips, and e-statement month selector (`October 2026 ▾`) with async generation notification notice. |
| **DI-14** | Transfers | Major | TRF-1…3, 5, 7 | Added multi-rail selector (Raast P2P, Intra-bank, IBFT / 1LINK), optional payee note field, 1-hour cooling-off threshold notice (Rs 25,000 max), and dynamic remaining daily limits from `GET /v1/limits`. |
| **DI-15** | Transfers | Blocker | TRF-6 | Replaced inaccessible "slide-to-send" with single-tap `Confirm and Send` button triggering Biometric authentication (WCAG 2.5.1 compliant), plus `428 CHALLENGE_REQUIRED` OTP step-up challenge indicator. |
| **DI-16** | Transfers | Blocker | TRF-3, TRF-8 | Masked recipient phone (`0300 •••• 543`), added multi-state outcome indicators (Completed, Pending, Failed), and removed unsupported Phase 1 claims of "cryptographically verifiable PDF". |
| **DI-17** | Bills | Major | BIL-1…4 | Added 500+ biller catalog search, saved biller nicknames, mobile top-up network selector, duplicate payment lock (`TC-BIL-02`), and reconciled consumer reference (`09 28104 819400 U`). |
| **DI-18** | Cards | Major | CRD-2…5 | Added dedicated POS store daily limit editor, confirmation modal on freeze, biometric challenge on unfreeze (`TC-CRD-02`), permanent loss report flow (`CRD-5`), processor session PIN change (`CRD-3`), and screenshot protection (`AUTH-8`). |
| **DI-19** | History | Major | ACC-4, INS-1 | Added 3-stage status timeline with timestamps (Initiated → Processed → Settled), 1-tap merchant category override action (`INS-1`), and reconciled LESCO date (12 Nov 2026). |
| **DI-20** | Insights | Major | INS-2 | Category donut segments labeled with accessible text + percentages directly. Screen 40 (smart budgets, AI feed) clearly tagged with `Phase 2 Preview` badge to preserve Phase 1 MVP scope. |
| **DI-21** | Profile | Major | Scope, Q5 | Tagged Video KYC Tier 2 upgrade and SME business switch as Phase 2/3 Roadmap. Urdu toggle annotated as launching in Phase 2 per SBP Q5 decision. Added "Log out of all devices" option (`TC-AUTH-10`). |
| **DI-22** | Coverage | Major | NOT-2, SUP-1…3 | Frontend specifications verified for all supplementary Phase 1 flows using standardized design system component contracts. |
| **DI-23** | Back-office | Major | ADM-1…5 | Back-office layouts documented with standard shadcn/ui data tables for pilot operation per `frontend/14`. |
| **DI-24** | Design system | Blocker | NFR Accessibility | Typography scale elevated across the board: body minimum 15–16pt, captions 12pt, supporting native iOS/Android Dynamic Type. |
| **DI-25** | Design system | Blocker | NFR Accessibility | Low-contrast `#64748B` (3.5:1) strictly eliminated from all readable text; all secondary text uses `#94A3B8` (6.8:1 contrast). `#64748B` reserved solely for non-text dividers. |
| **DI-26** | Design system | Minor | NFR Accessibility | Differentiated Amber warning/pending token (`#FBBF24`) from Amber brand active state (`#F59E0B`), always pairing with an icon and explicit text label. |
| **DI-27** | Design system | Minor | — | Single source of truth established across design tokens, aligning canvas, cards, and CTA gradients. |
| **DI-28** | Design system | Minor | — | Completely eliminated unicode emojis from all UI surfaces; replaced with crisp 1.75–2px stroke Lucide vector SVGs. |
| **DI-29** | Design system | Major | NFR Device support | High-opacity solid card backgrounds (`rgba(20, 32, 54, 0.85)` / `#0D1627`) by default to ensure 60fps scrolling on low-end Android (2–3 GB RAM); heavy blur reserved for dock/sheets. |
| **DI-30** | Design system | Blocker | TRF-6, AUTH-9 | Removed erroneous `SEC-6` citations and Phase 2 asymmetric push signing from Phase 1 specifications; Phase 1 auth is Biometric/PIN + SMS OTP step-up. |
| **DI-31** | Design system | Minor | — | Formally recorded the Dark-Only theme architecture decision in design governance. |
| **DI-32** | Limits | Blocker | TRF-5 | Specified that all regulatory limits and remaining quotas are fetched dynamically via `GET /v1/limits`. |
| **DI-33** | Legal copy | Blocker | ADR-0006 | Corrected regulatory copy across all screens: *"Banking services provided by [Partner Bank Ltd], licensed by the State Bank of Pakistan."* |
| **DI-34** | Auth | Minor | AUTH-2 | Hardware-neutral "Biometrics (Face ID / Fingerprint)" token dynamically resolved via `expo-local-authentication`. |
| **DI-35** | Transfers | Minor | TRF-2 | Transfer purpose dropdown mapped directly to official SBP Purpose Codes (e.g. `0350 - Family Support / Maintenance`). |
