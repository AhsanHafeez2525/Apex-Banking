# Screen Design Specification — Forgot Password / MPIN Recovery

**Screen ID:** Screen 01B  
**Route:** `/(auth)/forgot-password`  
**Feature Module:** `src/features/auth/screens/forgot-password-screen.tsx`  
**Domain:** Identity Verification, Multi-Factor Recovery & Credential Re-issuance  
**Compliance Standards:** SBP Regulatory Framework, NADRA Verisys Integration, Argon2id Hashing (AUTH-1)

---

## 1. Multi-Step Recovery Architecture

```
Step 1: Identity Challenge -> Step 2: SMS OTP Verification -> Step 3: Set New 6-Digit MPIN -> Step 4: Success & Audit
```

### Visual Layout Wireframe

```
+--------------------------------------------------------+
| 9:41                      [Dynamic Island]      5G 98% |
| [← Back]                                [STEP 1 OF 3] |
|                                                        |
|                         [ 🔑 ]                         |
|                  Forgot Security MPIN?                 |
|       Verify your phone & NADRA CNIC to safely reset   |
|                                                        |
| +----------------------------------------------------+ |
| | REGISTERED MOBILE NUMBER                            | |
| | [🇵🇰 +92]  300 1234567                               | |
| |                                                    | |
| | 13-DIGIT NADRA CNIC NUMBER                          | |
| | [ 42101-1234567-1                                ] | |
| |                                                    | |
| | 🛡 We verify your identity with NADRA Verisys and   | |
| |    dispatch a one-time SMS verification code.      | |
| +----------------------------------------------------+ |
|                                                        |
| [============= CONTINUE TO VERIFY ===================] |
|                                                        |
|       Argon2id cryptographic verification · SBP Notice |
| ______________________________________________________ |
|                         [ — ]                          |
+--------------------------------------------------------+
```

---

## 2. Token Overrides & Technical Rules

| Component | Token / Behavior | Acceptance & Regulatory Criteria |
|---|---|---|
| **Step Indicator** | Pill badge: `STEP 1 OF 3 · IDENTITY` | Cyan badge `rgba(56, 189, 248, 0.12)` with clear progress |
| **CNIC Formatting** | Pattern `XXXXX-XXXXXXX-X` (13 numeric digits) | Formatted dynamically on keystroke via `formatCNIC` |
| **OTP Step** | 6 cells, native SMS Retriever / `oneTimeCode` | 60-second cooldown timer via `CountdownText`, 3-attempt limit |
| **New MPIN Step** | Dual PIN inputs (New PIN + Confirm PIN) | Validated against `PasswordRulesChecklist` |
| **Anti-Pattern Guard** | `isSequential` & `isRepetitive` checks | Blocks `123456`, `654321`, `111111`, etc. (AUTH-1) |
| **Audit Dispatch** | `NOT-3` immediate push + SMS notice | Informs user of credential reset across all active devices |
| **Cooling-Off Rule** | 24-hour limit cap: PKR 25,000 | Reduces fraud window on newly reset credentials (AUTH-5, SEC-1) |
