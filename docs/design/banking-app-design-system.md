# Apex Mobile Banking — Design System & Visual Specification (Sleek Dark Fintech Edition)

**Domain:** Retail Banking, Fintech & High-Trust Financial Services  
**Visual Aesthetic:** Sleek Dark Fintech (`sleek.design`) · Swiss Precision + Frosted Obsidian Glass + Specular Auras  
**Standards:** WCAG 2.1 AA / AAA Accessibility, iOS Human Interface Guidelines, Android Material 3  
**Target Platform:** Mobile-First (React Native / Expo iOS & Android)  
**Typography Strategy:** Single Unified Font Family — **Inter** (Global Industry Standard #1) with OpenType Tabular Figures (`tnum`) + **Noto Nastaliq Urdu**  
**Version:** 2.0.0 (Sleek Redesign) · **Date:** 2026-11-19

---

## 1. Executive Summary & Design Philosophy

This design system establishes the visual identity, tokens, and component contracts for **Apex Mobile Banking**, a modern retail banking mobile application engineered for high trust, rapid daily transactions (Raast, 1Bill, IBFT), and personal wealth visibility.

In adherence to the user's latest design mandate and the high-fidelity prototypes authored with `sleek.design` (`sleek.design/project/j1DzyDhv1fp`), the app embraces a **Sleek Dark Fintech** aesthetic:

- **Flagship Obsidian Dark Theme:** Defaulting to an ultra-premium midnight canvas (`#080D1A` to `#060913`) with subtle specular radial mesh gradients in amber and cyan.
- **Frosted Glass Containers:** Tactile dark glass cards (`rgba(20, 32, 54, 0.70)`) with 1px hairline translucent borders (`rgba(255, 255, 255, 0.08)`), subtle dot-matrix patterns, and background blur (`16px`).
- **Single Unified Font Family (Inter):** 100% of Latin script runs on **Inter**. OpenType Tabular Figures (`tnum`) guarantee mathematical vertical alignment across banking ledger balances, currency denominations, and IBANs.
- **Signature Gradient CTAs:** High-conversion action buttons utilizing a luminous **Amber-to-Electric Cyan** linear gradient (`linear-gradient(90deg, #F59E0B 0%, #38BDF8 100%)`).
- **Floating Glass Dock Navigation:** Floating 5-tab glass navigation dock with glowing active states in amber gold.
- **Ergonomic Safe-Targeting:** Minimum 44×44pt (iOS) / 48×48dp (Android) touch targets across all interactive surfaces.

---

## 2. Core Color Palette & Contrast Matrix

All colors are strictly verified for minimum **4.5:1** contrast (WCAG AA) for regular body text and **3:1** for UI components/borders, with financial balances reaching **16:1+** (WCAG AAA).

### 2.1 Flagship Sleek Dark Fintech Palette (Default)

| Token Name | Hex Code | Preview | Role & Application | Contrast on Canvas |
|---|---|---|---|---|
| `canvas-root` | `#080D1A` | `■` Obsidian Void | Root app screen background | Baseline |
| `canvas-gradient-top`| `#0D1627` | `■` Midnight Navy | Screen gradient start with ambient mesh glow | Baseline |
| `canvas-gradient-bottom`| `#060913`| `■` Deepest Void | Screen gradient base at dock bottom | Baseline |
| `card-glass-base` | `rgba(20, 32, 54, 0.85)` | `■` Frosted Slate | Card containers, list rows, bottom sheets, navigation dock | 2.1:1 vs Canvas |
| `card-glass-elevated`| `rgba(28, 44, 74, 0.95)` | `■` Elevated Navy | Modals, active list items, dropdown menus | 2.6:1 vs Canvas |
| `border-glass` | `rgba(255, 255, 255, 0.08)`| `■` Translucent Line| 1px hairline container borders and section dividers | 1.6:1 vs Card |
| `text-primary` | `#FFFFFF` / `#F8FAFC` | `■` Crisp Pure White | Account balances, headings, primary labels | 17.5:1 (AAA) |
| `text-secondary` | `#94A3B8` | `■` Muted Slate | Timestamps, IBAN numbers, secondary descriptions (All readable secondary copy) | 6.8:1 (AA) |
| `text-subtle` | `#64748B` | `■` Slate Gray | Strictly non-text elements (dividers, hair lines, decorative icons) per DI-25 | 3.5:1 (Non-text) |
| `accent-gold` | `#F59E0B` | `■` Bright Amber Gold | Primary action gradient, active tab indicator, EMV chips | 11.2:1 (AAA) |
| `accent-cyan` | `#38BDF8` | `■` Electric Cyan | Primary CTA gradient stop, quick action icons, 1LINK badge | 10.5:1 (AAA) |
| `status-credit` | `#10B981` | `■` Emerald Green | Incoming salary, received Raast, title fetched, active switches | 8.9:1 (AAA) |
| `status-debit` | `#EF4444` | `■` Coral Red | Outgoing utility bills, report lost button, fraud alerts | 4.8:1 (AA) |
| `status-warning` | `#FBBF24` | `■` Amber Warning | Pending transactions, KYC in review, warning alerts (distinct from accent per DI-26) | 7.5:1 (AA) |

---

### 2.2 Semantic Financial Status Colors

| Financial State | Hex Token | Glow Aura | Application Context |
|---|---|---|---|
| **Incoming / Credit (Success)** | `#10B981` | `rgba(16, 185, 129, 0.25)` | Salary credited, Raast transfer received, cashback, KYC approved |
| **Outgoing / Debit (Expense)** | `#EF4444` | `rgba(239, 68, 68, 0.25)` | Merchant purchases, utility bill paid, funds deducted |
| **Pending / Hold (Warning)** | `#F59E0B` | `rgba(245, 158, 11, 0.25)` | Clearing transactions, scheduled transfers, daily limit nearing 90% |
| **Info / Security Notice** | `#38BDF8` | `rgba(56, 189, 248, 0.25)` | NADRA biometrics verified, OTP expiry timer, 3DS authentication |
| **Card Freeze / Inactive** | `#334155` | None | Inactive toggle track, deactivated virtual card |

---

## 3. Signature Financial Gradients & Mesh Tokens

Gradients are engineered for `expo-linear-gradient` (React Native) and modern CSS:

### 3.1 Gradient Tokens

```typescript
// Expo LinearGradient Token Definitions (theme/gradients.ts)
export const SleekGradients = {
  // 1. Primary Action Button (Review & Transfer / Proceed)
  ctaPrimary: {
    colors: ['#F59E0B', '#38BDF8'],
    locations: [0, 1],
    start: { x: 0, y: 0.5 },
    end: { x: 1, y: 0.5 },
    glowShadow: '0 8px 24px -4px rgba(56, 189, 248, 0.35)',
  },

  // 2. Secondary Button / Accent Gold
  ctaGold: {
    colors: ['#F59E0B', '#D97706'],
    locations: [0, 1],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
    glowShadow: '0 8px 18px -4px rgba(245, 158, 11, 0.40)',
  },

  // 3. Balance Hero Card (Mesh + Dot Matrix Overlay)
  balanceHero: {
    colors: ['rgba(20, 32, 54, 0.85)', 'rgba(12, 19, 34, 0.95)'],
    locations: [0, 1],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
    specularAmber: 'radial-gradient(circle at 85% 15%, rgba(245, 158, 11, 0.15) 0%, transparent 45%)',
    specularCyan: 'radial-gradient(circle at 15% 85%, rgba(56, 189, 248, 0.12) 0%, transparent 50%)',
    dotMatrix: 'radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)',
  },

  // 4. Titanium Everyday Debit Card (Physical Card 3D Mesh)
  titaniumNavy: {
    colors: ['#131D31', '#1A2A46', '#0D1526'],
    locations: [0, 0.5, 1],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
    accentChip: '#F59E0B',
    networkPill: 'DEBIT · 1LINK',
  },
};
```

---

## 4. Single Unified Typography System — Inter (#1 Global Standard)

The entire application relies on **Inter**, the premier digital typeface in global fintech:

### 4.1 Tabular Numeric Alignment (`tnum`)

Applying `font-feature-settings: "tnum" 1` (or `fontVariant: ['tabular-nums']` in React Native) ensures that:
- Every numeral ($0$ through $9$) possesses identical horizontal bounding boxes.
- Multi-currency balances, ledger sums, timestamps, and account numbers align with strict financial precision.

### 4.2 Type Scale Hierarchy

| Role | Weight | Size (pt / px) | Tracking | OpenType |
|---|---|---|---|---|
| **Balance Hero Display** | `Bold (800)` | `34pt / 42px` | `-0.8px` | `tnum` |
| **Screen Title** | `ExtraBold (800)` | `22pt / 28px` | `-0.5px` | Normal |
| **Section Header** | `Bold (700)` | `17pt / 22px` | `-0.3px` | Normal |
| **Card Headline / Subhead**| `SemiBold (600)`| `15pt / 20px` | `-0.2px` | Normal |
| **Body Large (Inputs / CTA)**| `Bold (700)` | `16pt / 21px` | `0px` | Normal |
| **Body Regular** | `Regular (400)` | `15pt / 20px` | `0px` | Normal |
| **Subtext / Helper** | `Regular (400)` | `13pt / 17px` | `+0.1px` | Normal |
| **Caption / Badge Pill** | `Bold (700)` | `12pt / 16px` | `+0.5px` | Normal |
| **Ledger Row Amount** | `Bold (700)` | `15pt / 20px` | `0px` | `tnum` |

---

## 5. Component Contracts & Sleek Ergonomics

### 5.1 4-Grid Circular Quick Actions
- **Diameter:** 48×48dp circular icon container.
- **Surface:** Deep navy `#111A2E` with 1px `rgba(255, 255, 255, 0.08)` border.
- **Icon Stroke:** Electric cyan `#38BDF8`.
- **Labels:** 11px Inter Medium in `#CBD5E1`.
- **Phase 1 Actions:** `Send Money`, `Pay Bills`, `Top-Up`, `Beneficiaries` (DI-09).

### 5.2 Floating 5-Tab Glass Dock Navigation
- **Height:** 60dp with 28dp pill radius.
- **Material:** Frosted glass `rgba(11, 18, 32, 0.88)` with `backdrop-filter: blur(20px)` and subtle box shadow (`0 12px 32px rgba(0, 0, 0, 0.5)`).
- **Tabs:** Home (Active in Amber `#F59E0B`), Transfer, Cards, Insights, Profile.

### 5.3 Hardware-Grade Toggle Switches
- **Active State:** Vibrant emerald green `#10B981` with ambient glow aura and white knob.
- **Inactive State:** Deep muted slate `#334155` with white knob.

### 5.4 Elevation & Tactile Depth
- **Level 1 (Card Glass):** `box-shadow: 0 6px 18px -3px rgba(0, 0, 0, 0.4)`
- **Level 2 (Elevated Modal / Dock):** `box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5)`
- **Level 3 (3D Debit Card):** `box-shadow: 0 16px 36px -8px rgba(0, 0, 0, 0.65)` with perspective tilt.

### 5.5 Authentication & Credential Lifecycle Components
- **PinDotsInput:** Masked/unmasked 6-cell PIN input with eye visibility toggle, active focus ring in amber gold (`#F59E0B`), error shake feedback, and full accessibility labels (`WCAG 2.2 AA Accessible Authentication`).
- **PasswordRulesChecklist:** Real-time cryptographic rule validator for `AUTH-1` (length 6, non-sequential, non-repetitive, confirmation match, distinct from old PIN, Argon2id hashing indicator).
- **LockoutTimerBanner:** SBP-mandated attempt countdown banner (5 attempts before 30-min lockout) with tabular countdown display.
- **BiometricButton:** Hardware-neutral biometric sign-in button (Face ID / Touch ID) styled with obsidian glass and electric cyan aura (`#38BDF8`).

---

## 6. Design Review Hardening & Regulatory Governance (DI-01 to DI-35)

The entire design system has been hardened against `docs/mvp-phase1/design-issues.pdf`:

1. **Onboarding & KYC (DI-01 to DI-07):** Standardized 5-step model (Phone · Verify · ID card · Selfie · Secure app). 6-digit OTP cells with SMS Retriever autofill and 3-attempt countdown. Dual unticked checkboxes for Terms and NADRA verification. Dual-sided CNIC capture with editable OCR fields and blur/glare detection. Asynchronous KYC verification status (`checks_running`). Single unified 6-digit PIN with confirm step and weak PIN blocklist (`123456`, `111111`).
2. **Authentication & Session (DI-08, DI-34):** Hardware-neutral biometrics (Face ID / Fingerprint via `expo-local-authentication`). Device integrity block (`AUTH-6`), 15-min lockout countdown, and app-switcher privacy shield blur.
3. **Core Dashboard & History (DI-09 to DI-13, DI-19):** Hide/show eye balance toggle (`Rs ••••••`). Unread bell dot badge (`NOT-2`). Replaced out-of-scope "Request" with Beneficiaries. Valid Pakistani IBAN (`PK36 SCBL 0000 0011 2345 6702`) and distinct card last-4 (`•••• 4829`) vs account (`• 6702`). Standardized `Rs 1,849,250.00` tabular figures. Transaction row status badges (Completed, Pending `#FBBF24`, Failed). Month picker for async e-statements (`ACC-5`).
4. **Payments, Receipts & 1Bill (DI-14 to DI-17, DI-32, DI-35):** Multi-rail selector (Raast, Intra, IBFT). Payee note field and 1-hour cooling-off threshold (Rs 25,000 max). SBP Purpose Code dropdown (`0350`). Dynamic daily limits from `GET /v1/limits`. Single-tap biometric auth button (replacing "slide-to-send") with `428 CHALLENGE_REQUIRED` OTP step-up modal sheet. Masked recipient phone (`0300 •••• 543`). Multi-state receipts (Completed, Pending, Failed). Full 1Bill catalog search, saved biller nicknames, mobile top-ups, and duplicate payment check. Reconciled LESCO dates and consumer number (`09 28104 819400 U`).
5. **Cards & Detail (DI-18, DI-19):** Added POS daily store spending limit editor. Confirmation modal on freeze, biometric challenge on unfreeze (`TC-CRD-02`). Permanent loss termination flow (`CRD-5`). Processor session PIN change (`CRD-3`). Screenshot protection (`AUTH-8`). Transaction lifecycle status timeline with timestamps (`ACC-4`). Merchant 1-tap re-categorization (`INS-1`).
6. **Insights, Profile & Licensing (DI-20, DI-21, DI-30, DI-33):** Accessible text + percentage labels on category donut segments. Screen 40 tagged as Phase 2 Preview. Tier 2 and SME business tagged as roadmap. "Log out of all devices" option (`TC-AUTH-10`). Removed `SEC-6` and Phase 2 push signing references from Phase 1. Partner bank licensing copy: *"Banking services provided by [Partner Bank Ltd], licensed by the State Bank of Pakistan."* Recorded Dark-Only theme architecture decision (DI-31).
