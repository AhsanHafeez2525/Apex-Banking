# Screen Design Specification — Change Password / Security MPIN

**Screen ID:** Screen 01C & Screen 01D  
**Route:** `/(auth)/change-password`  
**Feature Module:** `src/features/auth/screens/change-password-screen.tsx`  
**Domain:** In-App Credential Lifecycle & Security Settings  
**Compliance Standards:** SBP Cybersecurity Regulations, Argon2id HSM Storage (AUTH-1, AUTH-9, NOT-3)

---

## 1. Visual Layout Wireframe

```
+--------------------------------------------------------+
| 9:41                      [Dynamic Island]      5G 98% |
| [← Back]                                 [HSM ENCLAVE] |
|                                                        |
|                         [ 🔒 ]                         |
|                  Change Security MPIN                  |
|    Update your 6-digit credential for login & auth     |
|                                                        |
| +----------------------------------------------------+ |
| | CURRENT 6-DIGIT MPIN                  5 attempts left| |
| | [ ● ] [ ● ] [ ● ] [ ● ] [ ● ] [ ● ]                | |
| | -------------------------------------------------- | |
| | NEW 6-DIGIT MPIN                                   | |
| | [ ● ] [ ● ] [ ● ] [ ● ] [ ● ] [ ● ]                | |
| |                                                    | |
| | CONFIRM NEW 6-DIGIT MPIN                           | |
| | [ ● ] [ ● ] [ ● ] [ ● ] [ ● ] [ ● ]                | |
| |                                                    | |
| | +------------------------------------------------+ | |
| | | INSTITUTIONAL PIN RULES (AUTH-1)               | | |
| | | [✓] Exactly 6 numeric digits                   | | |
| | | [✓] No sequential digits (e.g. 123456, 654321) | | |
| | | [✓] No repeating digits (e.g. 111111)          | | |
| | | [✓] Must be different from your current PIN    | | |
| | | [✓] New PIN and Confirm PIN match              | | |
| | +------------------------------------------------+ | |
| |                                                    | |
| | ⚠️ Immediate SMS & push notification will be sent   | |
| |    upon updating this credential (NOT-3).          | |
| +----------------------------------------------------+ |
|                                                        |
| [============= UPDATE SECURITY MPIN =================] |
| ______________________________________________________ |
|                         [ — ]                          |
+--------------------------------------------------------+
```

---

## 2. Token Overrides & Acceptance Rules

| Element | Specification / Token | Verification Rule |
|---|---|---|
| **Current MPIN Check** | Validated against backend Argon2 hash | 5 wrong attempts lock PIN change for 30 minutes (AUTH-1) |
| **New MPIN Checklist** | `PasswordRulesChecklist` real-time state | All 5 checks must pass before the primary button activates |
| **Sequential Rejection** | Tested via `isSequential` regex/loop | Rejects ascending and descending series |
| **Repeating Rejection** | Tested via `isRepetitive` check | Rejects 6 identical digits (`000000` through `999999`) |
| **Audit Alert** | Immediate notification dispatched | SMS + Push alert sent to bound phone number within 10s (NOT-3) |
| **Confirmation State** | Screen 01D Success View | Checkmark shield, device trust confirmation, instant freeze CTA |
