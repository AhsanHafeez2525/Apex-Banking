# Design System Master File — Apex Mobile Banking (Sleek Dark Fintech Edition)

> **LOGIC:** When building a specific screen or component, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** Apex Mobile Banking (Aegis Core Architecture)  
**Visual Language:** Sleek Dark Fintech (`sleek.design`) · Swiss Precision + Frosted Obsidian Glass  
**Typography Strategy:** 100% Unified **Inter** with OpenType Tabular Figures (`tnum`) + **Noto Nastaliq Urdu** for regional localization  
**Target Platform:** Mobile-First (React Native / Expo iOS & Android)  
**Generated / Updated:** 2026-11-19 (Sleek High-End Redesign)

---

## 1. Global Color System (Sleek Dark Fintech)

The visual design is grounded in an ultra-premium midnight obsidian palette, calibrated for OLED efficiency, optical hierarchy, and strict WCAG AAA financial legibility (16:1+ contrast on critical financial numbers).

### 1.1 Core Palette

| Role | Token / Hex | CSS Variable | Description & Application |
|---|---|---|---|
| **Root Canvas** | `#080D1A` | `--color-background` | Deep midnight obsidian screen background |
| **Canvas Gradient Top** | `#0D1627` | `--color-canvas-top` | Gradient start with subtle ambient navy mesh |
| **Canvas Gradient Bottom**| `#060913` | `--color-canvas-bottom` | Deepest void base |
| **Card Glass (Base)** | `rgba(20, 32, 54, 0.70)` | `--color-card` | Frosted dark glass container with blur(16px) |
| **Card Glass (Elevated)** | `rgba(28, 44, 74, 0.85)` | `--color-card-elevated`| Interactive cards, modals, dropdown sheets |
| **Card Border (Subtle)** | `rgba(255, 255, 255, 0.08)`| `--color-border` | Hairline glass container edge (1px) |
| **Primary Text (White)**| `#FFFFFF` / `#F8FAFC` | `--color-foreground` | Balances, screen titles, primary values (18:1 AAA) |
| **Secondary Text** | `#94A3B8` | `--color-muted-foreground`| Subtitles, timestamps, IBANs, labels (6.5:1 AA) |
| **Tertiary / Inactive** | `#64748B` | `--color-subtle` | Footnotes, inactive bottom tab icons |
| **Accent / CTA Gold** | `#F59E0B` | `--color-accent` | Primary action gradient, active tab, chips |
| **Accent Electric Cyan** | `#38BDF8` | `--color-accent-cyan` | Secondary CTA gradient stop, 1LINK pills, quick icons |
| **Success / Credit** | `#10B981` | `--color-success` | Received transfers, title fetched pill, active switches |
| **Danger / Debit** | `#EF4444` | `--color-destructive` | Outgoing expenses, report lost, critical security locks |
| **Warning / Limit** | `#F59E0B` | `--color-warning` | Daily limit warnings, pending holds, OTP timers |

---

## 2. Signature Gradients & Glassmorphism Tokens

### 2.1 The Sleek Banking Gradients

```css
/* 1. Primary CTA Gradient (Amber to Electric Cyan) */
--gradient-cta-primary: linear-gradient(90deg, #F59E0B 0%, #38BDF8 100%);

/* 2. Secondary Button / Accent Gold */
--gradient-cta-gold: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);

/* 3. Sleek Balance Hero Card (Ambient Specular Aura + Dot Matrix) */
--gradient-balance-hero: 
  radial-gradient(circle at 85% 15%, rgba(245, 158, 11, 0.15) 0%, transparent 45%),
  radial-gradient(circle at 15% 85%, rgba(56, 189, 248, 0.12) 0%, transparent 50%),
  radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px),
  linear-gradient(135deg, rgba(20, 32, 54, 0.85) 0%, rgba(12, 19, 34, 0.95) 100%);

/* 4. Titanium Debit Card (Physical Card Mesh) */
--gradient-titanium-card: 
  radial-gradient(circle at 80% 20%, rgba(245, 158, 11, 0.18) 0%, transparent 45%),
  linear-gradient(135deg, #131D31 0%, #1A2A46 50%, #0D1526 100%);

/* 5. Floating Glass Dock Navigation */
--glass-dock-bg: rgba(11, 18, 32, 0.88);
--glass-dock-border: 1px solid rgba(255, 255, 255, 0.08);
```

---

## 3. Typography (Unified Inter Standard)

- **Single Family:** **Inter** for 100% of Latin script UI (headings, numbers, labels, body, buttons).
- **Tabular Numerics (`tnum`):** Mandatory for all account balances, PKR currencies, IBANs, percentages, and timestamps.
- **Urdu Localization:** **Noto Nastaliq Urdu** for Urdu NLP assistance and regional flows.

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap');

/* High-Precision Tabular Numbers */
.tnum {
  font-feature-settings: "tnum" 1;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}
```

---

## 4. Sleek Component Specifications

### 4.1 Buttons & CTAs

```css
/* Sleek Primary CTA Button (Review & Transfer / Proceed) */
.btn-sleek-primary {
  background: linear-gradient(90deg, #F59E0B 0%, #38BDF8 100%);
  color: #090E17;
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.5px;
  border-radius: 14px;
  padding: 14px 20px;
  text-align: center;
  border: none;
  cursor: pointer;
  box-shadow: 0 8px 24px -4px rgba(56, 189, 248, 0.35);
  transition: transform 150ms ease, box-shadow 150ms ease;
}

.btn-sleek-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 28px -4px rgba(56, 189, 248, 0.45);
}

/* Secondary Dark Glass Button (Share Receipt / Change PIN) */
.btn-sleek-secondary {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #FFFFFF;
  font-weight: 700;
  font-size: 14px;
  border-radius: 14px;
  padding: 14px 20px;
  text-align: center;
  cursor: pointer;
  transition: all 150ms ease;
}

/* Danger Button (Report Lost / Freeze) */
.btn-sleek-danger {
  background: rgba(220, 38, 38, 0.16);
  border: 1px solid rgba(220, 38, 38, 0.35);
  color: #FCA5A5;
  font-weight: 700;
  border-radius: 14px;
  padding: 14px 20px;
}
```

### 4.2 Quick Action Circular Buttons

```css
.action-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.action-btn-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.action-icon-circle {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #111A2E;
  border: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #38BDF8;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);
  transition: transform 150ms ease;
}

.action-icon-circle:hover {
  transform: translateY(-2px);
  border-color: rgba(56, 189, 248, 0.3);
}

.action-label {
  font-size: 11px;
  font-weight: 500;
  color: #CBD5E1;
}
```

### 4.3 Sleek Form Inputs & Selects

```css
.sleek-input {
  background: rgba(13, 22, 38, 0.65);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 14px;
  padding: 12px 16px;
  color: #FFFFFF;
  backdrop-filter: blur(8px);
  transition: border-color 150ms ease;
}

.sleek-input:focus {
  border-color: #38BDF8;
  outline: none;
  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2);
}
```

### 4.4 Modern iOS / Sleek Toggle Switches

```css
.switch-indicator {
  width: 44px;
  height: 24px;
  background: #10B981;
  border-radius: 9999px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 2px;
  box-shadow: 0 0 10px rgba(16, 185, 129, 0.4);
  transition: all 200ms ease;
}

.switch-indicator.off {
  background: #334155;
  justify-content: flex-start;
  box-shadow: none;
}

.switch-knob {
  width: 20px;
  height: 20px;
  background: #FFFFFF;
  border-radius: 50%;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.25);
}
```

### 4.5 Floating Glass Dock Navigation (5-Tab)

```css
.sleek-dock-nav {
  height: 60px;
  background: rgba(11, 18, 32, 0.88);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 28px;
  display: flex;
  justify-content: space-around;
  align-items: center;
  padding: 0 16px;
  margin: 0 16px 12px 16px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
}

.dock-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  color: #64748B;
  font-size: 10px;
  font-weight: 500;
  transition: color 150ms ease;
}

.dock-item.active {
  color: #F59E0B;
  font-weight: 700;
}
```

---

## 5. Architectural Alignment, Governance & Safety Rules

1. **State Bank of Pakistan (SBP) Compliance & Licensing (DI-33, DI-35):**
   - **Regulatory Disclosure:** Under ADR-0006, the partner bank holds the banking licence: *"Banking services provided by [Partner Bank Ltd], licensed by the State Bank of Pakistan."*
   - **Dynamic Limits (DI-32, TRF-5):** All transaction caps and remaining daily quotas are retrieved dynamically from `GET /v1/limits` (per tier/product/channel) rather than hardcoded UI strings.
   - **SBP Purpose Codes (DI-35, TRF-2):** Outward transfers enforce official SBP purpose codes (e.g. `0350 - Family Support / Maintenance`) submitted as `purposeCode`.
   - **Real-Time Title Fetch:** Verified synchronously via 1LINK/Raast directory before transfer review (`✓ TITLE FETCHED`).

2. **Authentication, Step-Up & Hardware Security (DI-08, DI-15, DI-30):**
   - **Phase 1 Payment Auth (TRF-6):** Every transfer requires explicit biometric authentication (Face ID or Fingerprint) or 6-digit security PIN via single-tap button (WCAG 2.5.1 compliant; no "slide-to-send").
   - **Step-Up Challenge (`428 CHALLENGE_REQUIRED`):** High-value transfers exceeding tier thresholds or cooling-off new payees (TRF-7) trigger an SMS OTP step-up modal sheet, retried idempotently. In-app asymmetric push signing is strictly Phase 2 (`AUTH-9`). Erroneous `SEC-6` references removed.
   - **Hardware Device Registration (ONB-7):** Cryptographic hardware key pair generated in device Secure Enclave / Android KeyStore to bind the hardware device to the customer account.
   - **Hardware-Neutral Biometrics (DI-34):** Dynamically inspects device biometrics via `expo-local-authentication` (`supportedAuthenticationTypesAsync`) displaying "Face ID", "Touch ID", or "Fingerprint".

3. **Accessibility, Contrast & Device Performance (DI-24, DI-25, DI-26, DI-29):**
   - **Typography Scale (DI-24):** Body text minimum 15–16pt, titles 20–24pt, display 34pt, captions 12pt, supporting native iOS/Android Dynamic Type.
   - **Text Contrast (DI-25):** Pure white `#FFFFFF` (17.5:1) for primary text; `#94A3B8` (6.8:1) for secondary text. Low-contrast `#64748B` (3.5:1) is strictly forbidden for readable text and reserved for non-text lines/dividers.
   - **Distinct Warning Token (DI-26):** Amber brand accent (`#F59E0B`) is differentiated from pending/warning states (`#FBBF24` / `#EF4444`) paired with an explicit icon and text label.
   - **Low-End Android Glass Performance (DI-29):** High-opacity solid cards (`rgba(20, 32, 54, 0.85)` / `#0D1627`) by default. Heavy blur is restricted to the dock and bottom sheets, and disabled on Android API < 31 or when "Reduce Transparency" is enabled.
   - **No Emojis (DI-28):** All iconography uses 1.75–2px stroke Lucide vector SVGs (`lucide-react-native`).

4. **Dark-Only Theme Architecture Decision (DI-31):**
   - Confirmed as an intentional design decision for high-focus fintech trust and battery efficiency on OLED displays. System dialogs, status bar, and splash are locked to dark mode.

5. **Authentication & Credential Lifecycle Governance (AUTH-1, AUTH-2, AUTH-5, NOT-3):**
   - **Login Flow:** Dual-identifier authentication accepting registered mobile (+92 prefix) or 13-digit CNIC, with hardware-neutral biometric quick sign-in.
   - **6-Digit MPIN Security (AUTH-1):** All PINs hashed using Argon2id. Sequential (`123456`, `654321`) and repeating digits (`111111`) are rejected at both client and server layers.
   - **Brute-Force Rate Limiting (AUTH-1):** 5 consecutive failed attempts lock authentication for 30 minutes.
   - **Credential Recovery & Audit (AUTH-5, NOT-3):** Forgot Password requires dual validation (Mobile + CNIC + OTP). Any PIN change triggers immediate SMS and push notifications (NOT-3) and activates a 24-hour cooling-off limit (PKR 25,000) for outward transfers.
