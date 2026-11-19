# Apex Mobile Banking — Phase 2 & Phase 3 Prototype Screen Journey

**Document Type:** Mobile UI Prototype Architecture & Visual Specification  
**Target Platform:** Mobile-First (React Native / Expo iOS & Android)  
**Methodology:** Integrated `@frontend-design` + `@design-mobile-apps` + `@ui-ux-pro-max`  
**Typography Strategy:** 100% Unified **Inter** with OpenType Tabular Figures (`tnum`) + **Noto Nastaliq Urdu** for Urdu localization  
**Scope:** Functional Requirements Phase 2 ("Engage" P1) & Phase 3 ("Grow" P2) — [docs/requirements.md](../requirements.md)  
**Deliverables:**
- 📑 **Phase 2 Prototype PDF (6 Pages, Screens 15–26):** [banking-phase2-screens.pdf](file:///Users/devmac/Documents/banking/docs/design/banking-phase2-screens.pdf)
- 🌐 **Phase 2 Standalone HTML Prototype:** [banking-phase2-screens.html](file:///Users/devmac/Documents/banking/docs/design/banking-phase2-screens.html)
- 📑 **Phase 3 Prototype PDF (6 Pages, Screens 27–38):** [banking-phase3-screens.pdf](file:///Users/devmac/Documents/banking/docs/design/banking-phase3-screens.pdf)
- 🌐 **Phase 3 Standalone HTML Prototype:** [banking-phase3-screens.html](file:///Users/devmac/Documents/banking/docs/design/banking-phase3-screens.html)
- 📑 **Master All-Phases Combined PDF (24 Pages, Screens 01–38 + Sleek Showcase):** [banking-all-phases-master-prototype.pdf](file:///Users/devmac/Documents/banking/docs/design/banking-all-phases-master-prototype.pdf)

---

## 1. Phase 2: "Engage" — Daily Habit & Retention Flow (Screens 15–26)

Phase 2 focuses on daily customer engagement, automated wealth accrual, contactless QR merchant payments, automated recurring bills, digital card virtualization, and proactive dispute resolution.

```
[Flow 1: Wealth & Micro-Savings]
Screen 15: Savings Pots Hub (Emergency, Hajj, Vehicle Goals with Mudarabah Yield)
   ↓
Screen 16: Debit Card Round-Up Rules (Nearest Rs 10/50/100 Spare Change Accrual)
   ↓
[Flow 2: Contactless Payments & Request Money]
Screen 17: Scan Raast QR Code (Camera Scanner with Flashlight & Gallery Import)
   ↓
Screen 18: Dynamic Raast Merchant QR & Split/Bill Request Generator
   ↓
[Flow 3: Recurring Payments & Smart Standing Orders]
Screen 19: Scheduled Standing Orders & Recurring Beneficiary Transfers
   ↓
Screen 20: 1Bill Auto-Debit Rules with Mandatory Safeguard Cap
   ↓
[Flow 4: Instant Virtual Cards & Spend Controls]
Screen 21: Instant Apple Pay / Google Wallet Virtual Debit Card Provisioning
   ↓
Screen 22: Granular Merchant Category Locks (Gambling, Cross-Border FX, Crypto)
   ↓
[Flow 5: High-Risk Security & Video Verification]
Screen 23: Live Video KYC with Compliance Officer (NADRA Verisys Tier Upgrade)
   ↓
Screen 24: In-App Asymmetric Cryptographic Push Signature BottomSheet
   ↓
[Flow 6: Support & Government Payments]
Screen 25: 24/7 Authenticated Support Chat with Human Agent Hand-off
   ↓
Screen 26: FBR PSID / PRA Government Tax Challan Payment Rail
```

### Detailed Feature Breakdown — Phase 2

#### Screen 15: Savings Pots Hub (`ACC-6`, `ACC-7`)
- **Isolated Sub-Accounts:** Up to 10 isolated goals per customer account.
- **Accrual Engine:** Daily profit calculated on closing balances (Islamic Mudarabah or conventional yield), credited monthly.
- **Visual Progress:** Dynamic progress bars with goal targets (e.g., *Hajj 2027 Pilgrimage: Rs 850,000 / Rs 1,500,000 — 56% complete*).
- **Segregation Guardrail:** Pot funds are strictly held outside "Available to Spend" balance to eliminate accidental overdrafts.

#### Screen 16: Automated Card Round-Ups (`INS-5`)
- **Micro-Savings Mechanics:** Every debit card transaction rounded up to the nearest Rs 10, 50, or 100.
- **Visual Calculation:** Real-time demonstration card: `Coffee Rs 730 → Rounded to Rs 800 (+ Rs 70 to Emergency Pot)`.
- **Low Balance Safeguard:** Auto-suspends round-ups if checking balance dips below Rs 500.

#### Screen 17: Scan Raast QR Code (`TRF-8`, `TRF-9`)
- **EMVCo & Raast QR Compliance:** Standard QR scanner with auto-focus viewfinder, torch toggle, and gallery image upload.
- **Dynamic Fee Indicator:** Instant verification that Raast P2M merchant payments incur zero transaction fees.

#### Screen 18: My QR & Payment Request (`TRF-10`)
- **Dynamic Amount Encoding:** Generates instant Raast QR with embedded amount and expiry timer.
- **Share Options:** Direct WhatsApp share, image download, or copy Raast IBAN.

#### Screen 19: Scheduled Standing Orders (`TRF-11`)
- **Automated Cadence:** Weekly, Bi-weekly, or Monthly recurring transfers for house rent, family allowances, and savings.
- **Audit History:** Next execution date displayed with toggle to pause or edit schedule.

#### Screen 20: 1Bill Auto-Pay with Cap (`BIL-5`)
- **Zero-Late-Fee Guarantee:** Auto-queries utility bills (LESCO, SNGPL, PTCL) and debits on due date.
- **Safeguard Cap:** Customer defines absolute maximum limit (e.g., `Max Cap: Rs 30,000`). If summer electricity spike exceeds cap, auto-pay pauses and sends push notification for manual approval.

#### Screen 21: Instant Virtual Debit Card (`CRD-7`, `CRD-8`)
- **Instant Digital Issuance:** Provisioned in sub-3 seconds upon account opening.
- **Tokenization:** 1-tap "Add to Apple Wallet" and "Add to Google Pay" for NFC contactless POS payments.

#### Screen 22: Merchant Category Locks (`CRD-9`)
- **Hardware-Level Authorization Controls:**
  - 🚫 Gambling & Betting Block (SBP mandatory Shariah compliance).
  - 🌐 International Online FX E-commerce toggle.
  - 🏧 Physical ATM Cash Withdrawal toggle.

#### Screen 23: Live Video KYC Verification (`ONB-8`)
- **Tier 2 Account Upgrade:** Increases daily outgoing Raast limit from Rs 500,000 to Rs 5,000,000.
- **Interactive UI:** Split-screen video feed with Apex compliance officer, showing real-time CNIC hologram tilt and facial liveness prompts.

#### Screen 24: In-App Cryptographic Push Approval (`SEC-6`)
- **SIM-Swap Elimination:** Critical operations (new device bind, limit increase, beneficiary addition) trigger an asymmetric hardware-signed bottom sheet modal with biometric consent.

#### Screen 25: 24/7 Authenticated Support Chat (`SUP-1`, `SUP-2`)
- **Zero Context Loss:** Chatbot knows user's tier, recent transactions, and card state. Seamless escalation to human banker with average response time under 2 minutes.

#### Screen 26: FBR Tax Challan (1Bill PSID) (`BIL-6`)
- **Government Revenues:** Direct 17-digit PSID lookup for Federal Board of Revenue (FBR) income tax, provincial sales tax (PRA/SRB), and vehicle token taxes.

---

## 2. Phase 3: "Grow" — Scale & Advanced Product Hub (Screens 27–38)

Phase 3 introduces enterprise multi-user management, multi-currency wallets, cross-border remittances, bilingual AI financial copilot (including Urdu Nastaliq), credit scoring, BNPL financing, and Pakistan Stock Exchange (PSX) investment rails.

```
[Flow 1: Global Multi-Currency & Cross-Border]
Screen 27: Multi-Currency Global Wallets (USD, GBP, EUR, AED with Live FX Lock)
   ↓
Screen 28: Global Outward Remittance (SWIFT / Local Clearing with SBP Purpose Code)
   ↓
[Flow 2: Bilingual AI Financial Copilot]
Screen 29: AI Financial Assistant in English (Natural Language Spending Analytics)
   ↓
Screen 30: AI Financial Assistant in Urdu (اردو — Noto Nastaliq Urdu Script)
   ↓
[Flow 3: Digital Lending & Instant BNPL]
Screen 31: e-CIB Credit Score & Pre-Approved Instant Personal Loan
   ↓
Screen 32: 1-Tap BNPL Instalment Converter on Debit Card Purchases
   ↓
[Flow 4: Corporate Banking & Multi-User Governance]
Screen 33: Corporate Business Workspace Switcher (SME / Commercial Profile)
   ↓
Screen 34: Dual-Control Maker-Checker Batch Payroll Approval Flow
   ↓
[Flow 5: Next-Gen Cards & Family Banking]
Screen 35: Teen Account Parental Controls (Allowance, Category Allowance Rules)
   ↓
Screen 36: Single-Use Disposable Burner Card (Auto-Destructs After 1 Transaction)
   ↓
[Flow 6: Social & Capital Markets]
Screen 37: Social Bill Splitting (Direct Raast Tracking for Group Expenses)
   ↓
Screen 38: Pakistan Stock Exchange (PSX) Equities & Mutual Funds Portfolio
```

### Detailed Feature Breakdown — Phase 3

#### Screen 27: Multi-Currency Global Hub (`ACC-10`)
- **Supported Currencies:** USD ($), GBP (£), EUR (€), AED (د.إ), PKR (Rs).
- **FX Rate Guarantee:** Interbank exchange rate locked for 30 seconds with countdown ticker.

#### Screen 28: Global Outward Remittance (`TRF-13`, `TRF-14`)
- **Direct Global Payouts:** SWIFT, SEPA, and UK Faster Payments integration.
- **SBP Compliance:** Mandatory Purpose Code selection (e.g., `EDU-901: Higher Education Tuition / Living Expenses`).
- **Inward Home Remittance:** Full tracking of SBP PRIS cash incentives credited automatically to non-resident Roshan Digital / home accounts.

#### Screen 29 & 30: Bilingual AI Financial Copilot (`INS-6`, `INS-7`, `SUP-5`)
- **English & Urdu Natural Language Processing:**
  - Screen 29 (English): Answers queries like *"How much did I spend on dining out last month?"* with breakdowns.
  - Screen 30 (Urdu Nastaliq): *"میرا پچھلے مہینے کا بجلی کا بل کتنا تھا؟"* $\rightarrow$ *"اکتوبر کے مہینے میں آپ کا لیسکو کا بجلی کا بل تھا: Rs 18,450.00"*.
- **Guardrails:** AI has strict read-only access to transactional data. Any money movement requires explicit redirect to native confirmation modals.

#### Screen 31: Credit Score & Pre-Approved Lending (`CRD-10`)
- **e-CIB Integration:** Live credit score visualizer (e.g., `785 / 900 — Excellent`).
- **Instant Disbursement:** Pre-approved personal financing up to Rs 500,000 deposited in under 60 seconds into checking account upon biometric confirmation.

#### Screen 32: 1-Tap Debit Card BNPL (`CRD-11`)
- **Post-Purchase Conversion:** Converts any eligible transaction over Rs 10,000 into 3, 6, or 12 equal monthly instalments with transparent 0% markup promotional tiers.

#### Screen 33 & 34: Corporate SME Banking & Maker-Checker (`ACC-11`, `TRF-12`)
- **Workspace Switcher:** Instant toggle between Personal Checking and Corporate Entity (`TechVentures Private Ltd`).
- **Dual-Control Governance:** Meets SBP governance rules where Finance Manager drafts batch payroll ("Maker") and Managing Director authorizes with biometric push signature ("Checker").

#### Screen 35: Teen Banking & Parental Controls (`ACC-12`)
- **Financial Literacy for Minors:** Sub-account for teenagers (ages 13–17) with dedicated card, customizable weekly pocket money, and parental category restrictions (e.g., fast food cap, online gaming block).

#### Screen 36: Single-Use Disposable Burner Card (`CRD-12`)
- **Fraud Immunization:** Creates a virtual card with auto-generated CVV that permanently self-destructs immediately upon successful authorization. Ideal for trial signups and untrusted merchants.

#### Screen 37: Social Group Bill Splitting (`TRF-15`)
- **Effortless Group Dining:** Automatically splits large bills across participating contacts, generating real-time Raast payment tracking links and 1-tap reminders.

#### Screen 38: PSX Stock Market Portfolio (`WLT-3`)
- **Direct Capital Markets Integration:** Real-time KSE-100 ticker, stock holdings (Engro, OGDC, Lucky Cement), and seamless fund transfer between banking ledger and CDC/Brokerage accounts.

---

## 3. Visual & Technical Design Tokens Summary

| Element | Specification | Hex / Value | Standard / Rule |
|---|---|---|---|
| **Primary Font** | Inter (Single Family) | Regular, Medium, SemiBold, Bold | Tabular Figures `tnum` on all monetary numbers |
| **Urdu Font** | Noto Nastaliq Urdu | Regular, SemiBold | Standard RTL typesetting with 1.8 line-height |
| **Hero Gradient** | Apex Midnight Ambient | `#0B132B` $\rightarrow$ `#152238` $\rightarrow$ `#1C2D4F` $\rightarrow$ `#0F172A` | AAA Contrast 16.2:1 with gold specular aura |
| **Pot Emerald** | Growth Green | `#065F46` $\rightarrow$ `#047857` | Accent for savings yields & positive returns |
| **Danger / Lock** | SBP Safeguard Red | `#EF4444` / `#DC2626` | Used for locks, gambling blocks, and fraud alerts |
| **Tab Bar Icons** | 24×24px Vector SVGs | 1.75px–2px stroke, rounded ends | Home, Transfers, Cards, Analytics, Settings |
| **Modal Drag Handle** | Tactile Center Pill | 34×4px, `#CBD5E1`, border-radius: 9999px | Elevated bottom sheet hierarchy with dimmed background |
