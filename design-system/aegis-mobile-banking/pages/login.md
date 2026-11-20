# Screen Design Specification — Institutional Login Screen

**Screen ID:** Screen 01A  
**Route:** `/(auth)/login`  
**Feature Module:** `src/features/auth/screens/login-screen.tsx`  
**Domain:** Access Control, Hardware Authentication & Session Initiation  
**Compliance Standards:** SBP Cybersecurity Regulations, OWASP MASVS-AUTH, WCAG 2.2 AA (Accessible Authentication)

---

## 1. Screen Architecture & Visual Hierarchy

```
+--------------------------------------------------------+
| 9:41                      [Dynamic Island]      5G 98% |
| [← Back]                                [ENCLAVE 256-BIT] |
|                                                        |
|                         [ ▲ ]                          |
|                     Welcome Back                       |
|       Sign in to your Apex Institutional Account       |
|                                                        |
| +----------------------------------------------------+ |
| | [📱 Mobile Number (Active)]    [🪪 NADRA CNIC]      | |
| +----------------------------------------------------+ |
|                                                        |
| +----------------------------------------------------+ |
| | REGISTERED MOBILE NUMBER                            | |
| | [🇵🇰 +92]  300 1234567                               | |
| |                                                    | |
| | 6-DIGIT SECURITY MPIN                     [Show 👁] | |
| | [ ● ] [ ● ] [ ● ] [ ● ] [ | ] [   ]                | |
| |                                                    | |
| | [✓] Remember Mobile                     Forgot PIN? | |
| |                                                    | |
| | 🛡 5 attempts remaining before 30-min lockout        | |
| +----------------------------------------------------+ |
|                                                        |
| [================== LOG IN ==========================] |
|                                                        |
| ------------------- OR FAST SIGN-IN ------------------ |
|                                                        |
| [ [👤] Quick Login with Face ID / Biometrics         ] |
|                                                        |
|          Don't have an account? Open an account        |
|                                                        |
|   Banking services licensed by State Bank of Pakistan  |
| ______________________________________________________ |
|                         [ — ]                          |
+--------------------------------------------------------+
```

---

## 2. Token Overrides & Component Contract

| Element | Token / Value | Interaction / Accessibility |
|---|---|---|
| **Root Canvas** | `#080D1A` with Amber Radial Aura (`#F59E0B`, 30% opacity at top) | Dark-only canvas, OLED power optimized |
| **Enclave Badge** | Background `rgba(245, 158, 11, 0.12)`, Border `rgba(245, 158, 11, 0.25)` | Identifies hardware-backed session |
| **Identifier Toggle** | `Mobile Number` vs `NADRA CNIC` tabs | Allows flexible identification without mental friction |
| **Phone Input** | Flag `🇵🇰`, Prefix `+92`, Format `300 1234567` | Auto-formatted Pakistani MSISDN |
| **MPIN Cells** | 6 cells, height 52dp, Active border `#F59E0B`, Focus glow | Supports paste, password manager autofill, toggleable visibility |
| **Brute-Force Banner** | Amber alert card (`rgba(245, 158, 11, 0.12)`) | Shows `5 attempts remaining before 30-min lockout` (AUTH-1) |
| **Primary CTA** | Amber `#F59E0B`, height 50dp, font 14pt Bold | Disabled until phone (10 digits) & MPIN (6 digits) complete |
| **Biometric CTA** | Frosted glass with `#38BDF8` border & icon | Unlocks private key challenge via `expo-local-authentication` |
| **Account Creation** | Text link to `/(onboarding)/phone` | Seamless navigation for prospective customers |
