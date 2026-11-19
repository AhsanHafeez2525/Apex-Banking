# MVP Phase 1: Build Specs

**Status:** Draft · **Last updated:** 2026-11-19 · **Scope:** Phase 1 (P0) in [requirements.md §1](../requirements.md)

Build specs for every Phase 1 feature, split by audience. Each feature uses the same number and slug in every folder,
so `08-transfers` is the transfer feature in all of them.

```
docs/mvp-phase1/
  README.md               this index
  design-issues.md/.pdf   problems found in the Phase 1 design and the fix the specs follow (DI-01 … DI-35)
  frontend/               mobile app (React Native + Expo) and admin web (Next.js): what, use cases, life cycle, UI, API
  backend/                NestJS modules: what, use cases, life cycle, UI contract, API, data model, internals
  testing/frontend/       test cases for the mobile app and admin web (Jest, RNTL, Maestro, Playwright)
  testing/backend/        test cases for the API (Jest, Testcontainers, supertest, contract, k6)
  security/frontend/      threats, client controls (MASVS) and security tests per feature
  security/backend/       threats, server controls (ASVS / OWASP API Top 10) and security tests per feature
```

## Feature map

| # | Feature | Requirements | Frontend | Backend | Testing FE / BE | Security FE / BE |
|---|---|---|---|---|---|---|
| 01 | Onboarding: mobile number + OTP | ONB-1 | [spec](frontend/01-onboarding-otp.md) | [spec](backend/01-onboarding-otp.md) | [FE](testing/frontend/01-onboarding-otp.md) · [BE](testing/backend/01-onboarding-otp.md) | [FE](security/frontend/01-onboarding-otp.md) · [BE](security/backend/01-onboarding-otp.md) |
| 02 | KYC: CNIC, selfie, NADRA, sanctions, account opening | ONB-2…6 | [spec](frontend/02-kyc-identity-verification.md) | [spec](backend/02-kyc-identity-verification.md) | [FE](testing/frontend/02-kyc-identity-verification.md) · [BE](testing/backend/02-kyc-identity-verification.md) | [FE](security/frontend/02-kyc-identity-verification.md) · [BE](security/backend/02-kyc-identity-verification.md) |
| 03 | Device binding + PIN setup + biometric enrolment | ONB-7, AUTH-1, AUTH-2 | [spec](frontend/03-device-binding-pin-setup.md) | [spec](backend/03-device-binding-pin-setup.md) | [FE](testing/frontend/03-device-binding-pin-setup.md) · [BE](testing/backend/03-device-binding-pin-setup.md) | [FE](security/frontend/03-device-binding-pin-setup.md) · [BE](security/backend/03-device-binding-pin-setup.md) |
| 04 | Login, session, new device, device integrity | AUTH-1…8 | [spec](frontend/04-login-session.md) | [spec](backend/04-login-session.md) | [FE](testing/frontend/04-login-session.md) · [BE](testing/backend/04-login-session.md) | [FE](security/frontend/04-login-session.md) · [BE](security/backend/04-login-session.md) |
| 05 | Accounts: balance, history, search, detail | ACC-1…4 | [spec](frontend/05-accounts-balance-history.md) | [spec](backend/05-accounts-balance-history.md) | [FE](testing/frontend/05-accounts-balance-history.md) · [BE](testing/backend/05-accounts-balance-history.md) | [FE](security/frontend/05-accounts-balance-history.md) · [BE](security/backend/05-accounts-balance-history.md) |
| 06 | e-Statements | ACC-5 | [spec](frontend/06-e-statements.md) | [spec](backend/06-e-statements.md) | [FE](testing/frontend/06-e-statements.md) · [BE](testing/backend/06-e-statements.md) | [FE](security/frontend/06-e-statements.md) · [BE](security/backend/06-e-statements.md) |
| 07 | Beneficiaries + title fetch | TRF-7 | [spec](frontend/07-beneficiaries.md) | [spec](backend/07-beneficiaries.md) | [FE](testing/frontend/07-beneficiaries.md) · [BE](testing/backend/07-beneficiaries.md) | [FE](security/frontend/07-beneficiaries.md) · [BE](security/backend/07-beneficiaries.md) |
| 08 | Transfers (own, intra-bank, Raast, IBFT) + receipts | TRF-1…6, TRF-8 | [spec](frontend/08-transfers.md) | [spec](backend/08-transfers.md) | [FE](testing/frontend/08-transfers.md) · [BE](testing/backend/08-transfers.md) | [FE](security/frontend/08-transfers.md) · [BE](security/backend/08-transfers.md) |
| 09 | Bills + mobile top-up | BIL-1…4 | [spec](frontend/09-bills-topup.md) | [spec](backend/09-bills-topup.md) | [FE](testing/frontend/09-bills-topup.md) · [BE](testing/backend/09-bills-topup.md) | [FE](security/frontend/09-bills-topup.md) · [BE](security/backend/09-bills-topup.md) |
| 10 | Debit card controls | CRD-1…5 | [spec](frontend/10-cards.md) | [spec](backend/10-cards.md) | [FE](testing/frontend/10-cards.md) · [BE](testing/backend/10-cards.md) | [FE](security/frontend/10-cards.md) · [BE](security/backend/10-cards.md) |
| 11 | Insights: categories + monthly summary | INS-1, INS-2 | [spec](frontend/11-insights.md) | [spec](backend/11-insights.md) | [FE](testing/frontend/11-insights.md) · [BE](testing/backend/11-insights.md) | [FE](security/frontend/11-insights.md) · [BE](security/backend/11-insights.md) |
| 12 | Notifications: push, SMS, inbox, security alerts | NOT-1…3 | [spec](frontend/12-notifications.md) | [spec](backend/12-notifications.md) | [FE](testing/frontend/12-notifications.md) · [BE](testing/backend/12-notifications.md) | [FE](security/frontend/12-notifications.md) · [BE](security/backend/12-notifications.md) |
| 13 | Support: FAQ, complaints, branch/ATM locator | SUP-1…3 | [spec](frontend/13-support.md) | [spec](backend/13-support.md) | [FE](testing/frontend/13-support.md) · [BE](testing/backend/13-support.md) | [FE](security/frontend/13-support.md) · [BE](security/backend/13-support.md) |
| 14 | Back-office (admin web) | ADM-1…5 | [spec](frontend/14-back-office.md) | [spec](backend/14-back-office.md) | [FE](testing/frontend/14-back-office.md) · [BE](testing/backend/14-back-office.md) | [FE](security/frontend/14-back-office.md) · [BE](security/backend/14-back-office.md) |
| 15 | Ledger and money core: ledger, limits, idempotency, outbox, step-up | Rules 1–5, TRF-4, TRF-5 | (no UI) | [spec](backend/15-ledger-and-money-core.md) | [BE](testing/backend/15-ledger-and-money-core.md) | [BE](security/backend/15-ledger-and-money-core.md) |

## How to read a spec

- **Frontend specs:** What · Use cases · Life cycle · UI (per screen, with the design screen number) · API integration · Code structure · Edge cases · Acceptance + TC IDs · Open questions.
- **Backend specs:** What · Use cases · Life cycle (state machine + sequence) · UI contract · API · Data model · Module internals · Failure handling · Observability & audit · Acceptance + TC IDs · Open questions.
- **Test IDs:** `TC-FE-<AREA>-NN` and `TC-BE-<AREA>-NN` in testing; `TC-SEC-FE-…` / `TC-SEC-BE-…` in security. Each one links back to the master cases in [testing.md](../testing.md) (`TC-ONB-01`, `TC-SEC-03`, …).

## Design alignment

The specs follow the Phase 1 design ([screens](../design/banking-mvp-phase1-screens.md), [design system](../design/banking-app-design-system.md)).
Where the design breaks a requirement or a security rule, or leaves a screen out, the spec follows the corrected
behaviour in [design-issues.md](design-issues.md) ([PDF](design-issues.pdf)) and cites the issue (for example "see DI-15").
11 issues are **blockers** and should be fixed in the prototype before build starts.

## Suggested build order

1. **15** ledger and money core + platform plumbing (auth guards, idempotency, outbox, problem+json, adapters with mocks)
2. **01 → 04** onboarding, KYC, device + PIN, login (nothing else works without a session)
3. **05, 06** accounts, history, statements
4. **07, 08** beneficiaries, transfers (the riskiest money path; most tests)
5. **09, 10** bills, cards
6. **12** notifications (consumes events from everything above)
7. **11, 13** insights, support
8. **14** back-office (in parallel from step 2, since KYC manual review and alerts are needed for the pilot)
