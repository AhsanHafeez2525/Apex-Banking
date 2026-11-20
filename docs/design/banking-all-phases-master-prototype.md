# Apex Mobile Banking — Master Prototype Specifications (All 5 Navigation Tabs + Sleek Showcase)

**Document Type:** Comprehensive Mobile Banking UI/UX Master Specification  
**Visual Style:** Sleek Dark Fintech (`sleek.design`) · Frosted Obsidian Glass + Specular Auras + Tabular Inter  
**Architecture Alignment:** [docs/requirements.md](../requirements.md) & [docs/architecture.md](../architecture.md)  
**Total Screens:** **46 High-Fidelity Mobile Screens** across all App Flows + **5 High-Resolution Sleek Showcase Pages** across **28 Canvas Pages**  
**Methodology:** Integrated `@frontend-design` + `@design-mobile-apps` (Sleek Engine) + `@ui-ux-pro-max`  
**Typography Strategy:** 100% Unified **Inter** with OpenType Tabular Figures (`tnum`) + **Noto Nastaliq Urdu** for native Urdu localization  

---

## 1. Master Deliverables Directory

All files are compiled and saved locally in `docs/design/`:

| Artifact | File Name | Size / Pages | Link |
|---|---|---|---|
| 📑 **Master Combined PDF (All 46 Screens + Sleek Showcase)** | `banking-all-phases-master-prototype.pdf` | 19.0 MB (28 Pages) | [Open Master PDF](file:///Users/devmac/Documents/banking/docs/design/banking-all-phases-master-prototype.pdf) |
| 🌐 **Master Combined HTML Prototype** | `banking-all-phases-master-prototype.html` | 288 KB (Interactive) | [Open Master HTML](file:///Users/devmac/Documents/banking/docs/design/banking-all-phases-master-prototype.html) |
| 📑 **Phase 1 Standalone PDF (Screens 01–14 + Auth Suite)** | `banking-mvp-phase1-screens.pdf` | 2.9 MB (9 Pages) | [Open Phase 1 PDF](file:///Users/devmac/Documents/banking/docs/design/banking-mvp-phase1-screens.pdf) |
| 🌐 **Phase 1 Standalone HTML Prototype** | `banking-mvp-phase1-screens.html` | 145 KB (Interactive) | [Open Phase 1 HTML](file:///Users/devmac/Documents/banking/docs/design/banking-mvp-phase1-screens.html) |
| 📑 **Insights & Profile Standalone PDF (Screens 39–42)** | `banking-insights-and-profile-screens.pdf` | 1.2 MB (2 Pages) | [Open Insights & Profile PDF](file:///Users/devmac/Documents/banking/docs/design/banking-insights-and-profile-screens.pdf) |
| 🌐 **Insights & Profile Standalone HTML** | `banking-insights-and-profile-screens.html` | 29 KB (Interactive) | [Open Insights & Profile HTML](file:///Users/devmac/Documents/banking/docs/design/banking-insights-and-profile-screens.html) |
| 📑 **Phase 2 Standalone PDF (Screens 15–26)** | `banking-phase2-screens.pdf` | 1.8 MB (6 Pages) | [Open Phase 2 PDF](file:///Users/devmac/Documents/banking/docs/design/banking-phase2-screens.pdf) |
| 🌐 **Phase 2 Standalone HTML Prototype** | `banking-phase2-screens.html` | 51 KB (Interactive) | [Open Phase 2 HTML](file:///Users/devmac/Documents/banking/docs/design/banking-phase2-screens.html) |
| 📑 **Phase 3 Standalone PDF (Screens 27–38)** | `banking-phase3-screens.pdf` | 2.2 MB (6 Pages) | [Open Phase 3 PDF](file:///Users/devmac/Documents/banking/docs/design/banking-phase3-screens.pdf) |
| 🌐 **Phase 3 Standalone HTML Prototype** | `banking-phase3-screens.html` | 50 KB (Interactive) | [Open Phase 3 HTML](file:///Users/devmac/Documents/banking/docs/design/banking-phase3-screens.html) |
| 🎨 **Design System Visual Spec (HTML & PDF)** | `banking-app-design-system.pdf` | 1.1 MB | [Open Design System PDF](file:///Users/devmac/Documents/banking/docs/design/banking-app-design-system.pdf) |

---

## 2. Complete 28-Page Master Prototype Sequence Map

```
========================================================================================
PHASE 1: "MVP" — FOUNDATION, AUTHENTICATION & CORE BANKING (P0) · PAGES 1–9 (SCREENS 01–14 + AUTH)
========================================================================================
Page 1:  Screen 01: Splash Screen & Welcome Experience (Institutional Trust & Partner Bank Licensing DI-33)
         Screen 02: Step 1 of 5 — Enter Mobile Number (🇵🇰 +92 Code, Device Registration, Unbundled Consent, Full Keypad DI-01, DI-03, DI-04, DI-05)
Page 2:  Screen 01A: Institutional Login & Biometric Access (Mobile/CNIC Dual-Input, 6-Digit MPIN, Face ID, 5-Attempt Lockout AUTH-1, AUTH-2)
         Screen 01B: Forgot Password / Identity Recovery (NADRA CNIC + Mobile Validation, SMS OTP Verification, Countdown)
Page 3:  Screen 01C: Change Security MPIN Lifecycle (Current PIN Verification, Anti-Pattern Rules, Real-Time Validation AUTH-1)
         Screen 01D: Credential Reset & Security Audit State (Enclave Sync, Instant Push/SMS Dispatch NOT-3, Emergency Freeze)
Page 4:  Screen 03: Step 2 of 5 — Mobile Verification (6-Digit OTP, SMS Retriever Autofill, 3 Attempts Countdown DI-01, DI-02)
         Screen 04: Step 3 of 5 — Smart CNIC Dual-Scan (Front/Back Capture, Editable OCR Review, Blur Quality Check DI-01, DI-06)
Page 5:  Screen 05: Step 4 & 5 of 5 — Liveness & PIN Setup (Async KYC Status, PIN Confirm, Weak PIN Block, Valid 24-char IBAN DI-01, DI-07, DI-11)
         Screen 06: Biometric Authentication Screen (Hardware-Neutral Face ID/Fingerprint, Device Integrity Check, Lockout Timer DI-08, DI-34)
Page 6:  Screen 07: Core Home Dashboard (Balance Masking Toggle, Unread Notification Dot, Quick Actions, Distinct Account/Card DI-09, DI-10, DI-11, DI-12)
         Screen 08: All Transactions & Search (Category Chips, Transaction Status Tags, Month Picker e-Statements DI-12, DI-13)
Page 7:  Screen 09: Send Money (Rail Selector: Raast/Intra/IBFT, Title Fetch, Dynamic Limits, Cooling-Off Notice, SBP Purpose Code DI-14, DI-32, DI-35)
         Screen 10: Transfer Confirmation Bottom Sheet (Single-Tap Biometric Auth, 428 OTP Step-Up Indicator, WCAG 2.5.1 DI-15)
Page 8:  Screen 11: Multi-State Transfer Digital Receipt (Completed/Pending/Failed States, Masked Recipient Phone DI-16)
         Screen 12: Pay Bills & Top-Up (500+ Biller Search, Saved Nicknames, Telco Top-Up, Duplicate Bill Protection DI-17)
Page 9:  Screen 13: Titanium Card Controls (ATM/POS/Online Spending Limits, Sub-5s Freeze, Lost Report Flow, Screenshot Block DI-18)
         Screen 14: Transaction Detail Bottom Sheet (3-Stage Status Timeline, Merchant Re-Categorization, Reconciled Ref & Date DI-17, DI-19)

========================================================================================
PHASE 2: "ENGAGE" — DAILY HABIT & RETENTION (P1) · PAGES 10–15 (SCREENS 15–26)
========================================================================================
Page 10: Screen 15: Savings Pots Hub (Emergency, Hajj, Vehicle Goals with Mudarabah Yield)
         Screen 16: Automated Debit Card Round-Ups (Nearest Rs 10/50/100 Spare Change)
Page 11: Screen 17: Scan Raast QR Code (Camera Viewfinder, Flashlight & Gallery Import)
         Screen 18: My Dynamic Raast QR & Payment Request Generator
Page 12: Screen 19: Scheduled Standing Orders & Recurring Beneficiary Transfers
         Screen 20: 1Bill Auto-Debit Rules with Mandatory Safeguard Limit Cap
Page 13: Screen 21: Instant Apple Pay / Google Wallet Virtual Debit Card Provisioning
         Screen 22: Granular Merchant Category Locks (Gambling Block, FX E-commerce)
Page 14: Screen 23: Live Video KYC Verification with Bank Officer (Tier 2 Upgrade)
         Screen 24: In-App Asymmetric Cryptographic Push Approval Bottom Sheet
Page 15: Screen 25: 24/7 Authenticated Support Chat with Human Banker Escalation
         Screen 26: FBR PSID / PRA Government Tax Challan Payment Rails

========================================================================================
PHASE 3: "GROW" — SCALE & ADVANCED FINTECH (P2) · PAGES 16–21 (SCREENS 27–38)
========================================================================================
Page 16: Screen 27: Multi-Currency Global Wallets (USD, GBP, EUR, AED with Live FX Lock)
         Screen 28: Global Outward Remittance (SWIFT / Local Clearing with SBP Purpose Code)
Page 17: Screen 29: AI Financial Assistant in English (Natural Language Spending Insights)
         Screen 30: AI Financial Assistant in Urdu (اردو — Noto Nastaliq Urdu Script)
Page 18: Screen 31: e-CIB Credit Score & Pre-Approved Instant Personal Loan Disbursement
         Screen 32: 1-Tap BNPL Instalment Converter on Debit Card Purchases
Page 19: Screen 33: Corporate Business Workspace Switcher (SME / Commercial Profile)
         Screen 34: Dual-Control Maker-Checker Batch Payroll Approval Flow
Page 20: Screen 35: Teen Account Parental Controls (Weekly Allowance, Spend Categories)
         Screen 36: Single-Use Disposable Burner Card (Auto-Destructs After 1 Transaction)
Page 21: Screen 37: Social Group Bill Splitting (Direct Raast P2P Tracking for Groups)
         Screen 38: Pakistan Stock Exchange (PSX) Equities & Mutual Funds Portfolio

========================================================================================
NAVIGATION EXTENSIONS: INSIGHTS & PROFILE TABS · PAGES 22–23 (SCREENS 39–42)
========================================================================================
Page 22: Screen 39: Monthly Spending Analytics & Category Donut (Accessible Labels & Percentages DI-20)
         Screen 40: Smart Category Budgets & Proactive AI Insights Feed (Designated Phase 2 Preview DI-20)
Page 23: Screen 41: Account Profile, KYC Tiers & Regulatory Limits Hub (Dynamic Limits from GET /v1/limits, Valid IBAN, SME Business marked Phase 3, Log Out All Devices DI-11, DI-21, DI-32)
         Screen 42: Hardware Security, Hardware-Neutral Biometrics & Partner Bank Legal Copy (DI-30, DI-33, DI-34)

========================================================================================
SLEEK DESIGN SHOWCASE: HIGH-RESOLUTION SLEEK ENGINE RENDERS · PAGES 24–28
========================================================================================
Page 24: Sleek Overview: Complete 4-Screen Panoramic Suite (Home, Transfer, Receipt, Cards)
Page 25: Section 1: Home Dashboard — User Shot (Viewport) & Review Shot (Full Height)
Page 26: Section 2: Raast P2P Transfer — User Shot (Viewport) & Review Shot (Full Height)
Page 27: Section 2: Transfer Success Receipt — User Shot (Viewport) & Review Shot (Full Height)
Page 28: Section 3: Card Management — User Shot (Viewport) & Review Shot (Full Height)
```

---

## 3. Systematic Verification & Implementation Summary

All 35 design review issues identified in `docs/mvp-phase1/design-issues.pdf` along with the complete Authentication Suite (Login, Forgot Password, and Change Password) have been systematically resolved across the master prototype HTML, standalone phase prototypes, and generated PDFs:

| Component / Area | Screens | Key Architecture & Regulatory Implementations |
|---|---|---|
| **Institutional Login** | Screen 01A | Dual-input (Mobile `+92` & CNIC), toggleable 6-digit MPIN, hardware-neutral Face ID/Fingerprint, 5-attempt brute-force protection (AUTH-1, AUTH-2). |
| **Forgot Password Recovery** | Screen 01B | Multi-factor verification (Registered Phone + 13-digit CNIC), 6-digit OTP verification, Argon2id security compliance (ONB-1, AUTH-1). |
| **Change Security MPIN** | Screen 01C, 01D | Current MPIN verification, real-time sequential/repetitive anti-pattern rules, immediate push/SMS audit alert (NOT-3), 24h cooling-off limit. |
| **Splash & Onboarding** | Screen 01, 02–05 | Standardized 5-step model, unbundled consent checkboxes, system numeric pad, dual-sided CNIC capture with OCR review. |
| **Core Home & Ledger** | Screen 07, 08 | Balance masking toggle, unread notification dot, distinct account & card masks, tabular figures (`tnum`). |
| **Transfers & Confirmation** | Screen 09, 10 | Raast/Intra/IBFT rails, SBP purpose codes, single-tap biometric authorization, `428 CHALLENGE_REQUIRED` step-up. |
| **Cards & Utilities** | Screen 11–14 | 500+ biller catalog, sub-5s freeze with biometric challenge, transaction lifecycle timeline, merchant re-categorization. |
