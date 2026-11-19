# Product

**Status:** Draft · **Last updated:** 2026-11-17

## Problem statement

Pakistani retail customers increasingly bank on their phones, but most bank apps still feel like branch
forms moved onto a screen. Onboarding is slow, insights into spending are thin, and security often depends
on SMS OTP, which is vulnerable to SIM-swap fraud. UK neobanks (Monzo, Starling, Revolut) and US leaders
(Chase, Bank of America, Capital One) show what a mobile-first experience looks like: account opening in
minutes, real-time notifications, card controls, budgeting, and in-app support. No Pakistani app combines
all of this with local rails (Raast, 1LINK, NADRA) and a modern user experience.

Evidence and the competitor breakdown: [research/banking-apps-research.md](research/banking-apps-research.md).

## Target users

| Persona | Description | Main needs |
|---|---|---|
| **Salaried urban professional** (primary) | 22–40, smartphone-first, uses Raast and bill payments weekly | Fast transfers, bills, card control, spending visibility |
| **Freelancer / gig worker** | Receives irregular income, often from abroad | Quick onboarding, remittance in, savings pots |
| **Overseas Pakistani** (Phase 2) | Sends money home, needs a Roshan Digital-style account | Remote onboarding, FX, family payments |
| **Underbanked / first-time account holder** (Phase 3) | Low-KYC, low balances | Simple tiered account, Urdu UI, low limits |
| **Bank operations / compliance staff** | Internal users of the back-office | Customer lookup, monitoring alerts, audit trail |

## Goals

| # | Goal | Type | Measure |
|---|---|---|---|
| G1 | Open an account fully in-app | User | Median onboarding time < 10 min; ≥ 70% completion of started sign-ups |
| G2 | Make everyday payments effortless | User | ≥ 60% of monthly active users make ≥ 1 transfer or bill payment per month |
| G3 | Be safer than SMS-only banking | User/Business | Account-takeover fraud rate below the partner bank's existing app; 100% of risky actions device-signed by Phase 2 |
| G4 | Earn a top-rated app | Business | ≥ 4.5 rating on both app stores 6 months after launch |
| G5 | Pass regulatory and partner-bank review first time | Business | Zero critical findings in the pre-launch penetration test and partner audit |

Targets are proposals and should be confirmed with stakeholders.

## Non-goals (for Phase 1)

- **Our own banking licence.** We launch through a partner bank (ADR-0006). A licence is a separate business track.
- **Lending, investments, multi-currency.** These need extra licences and partners. Planned for Phase 2–3.
- **UK / US launch.** The architecture allows it (rail adapters), but compliance and partners differ completely.
- **Web banking for customers.** Mobile only. The only web app is the internal back-office.
- **Crypto.** Not permitted for regulated banks in Pakistan; out of scope.

## Phases

| Phase | Theme | Scope (summary) |
|---|---|---|
| **1 – MVP** | Bank in your pocket | OTP sign-up, CNIC + selfie + NADRA KYC, device binding, PIN/biometric login, balance and history, e-statements, Raast/IBFT/intra-bank transfers, beneficiaries, receipts, bills and top-up, debit card controls, spend categories, push + SMS alerts, FAQ/complaints/ATM locator, back-office basics |
| **2 – Engage** | Daily habit | In-app approvals, trusted devices, video KYC, overseas onboarding, pots, scheduled payments, request money, QR payments, bill auto-pay, virtual cards, budgets and round-ups, term deposits and mutual funds, in-app chat, fraud case management |
| **3 – Grow** | Full financial hub | Tiered low-KYC, business accounts, behavioural biometrics, joint/teen/multi-currency accounts, remittance, split bills, subscriptions, merchant controls, AI assistant, loans/BNPL, rules engine, regulatory reporting |

Detailed requirements: [requirements.md](requirements.md).

## Success metrics

**Leading indicators (first 4 weeks after launch)**
- Sign-up → account opened conversion ≥ 70%
- Day-7 retention ≥ 50% of funded accounts
- Transfer success rate ≥ 99.5% (excluding user cancels)
- Crash-free sessions ≥ 99.8%

**Lagging indicators (quarterly)**
- Monthly active users / funded accounts ≥ 65%
- Average transactions per active user per month ≥ 8
- Support tickets per 1,000 MAU, trending down quarter-on-quarter
- App store rating ≥ 4.5

Tracked through product analytics events (tool TBD) plus backend metrics.

### Phase 2 ("Engage") goals and metrics

| Goal | Metric (proposed target) |
|---|---|
| Stronger security than SMS | 100% of risky actions approved in-app; SMS OTP used in < 5% of step-ups (fallback only) |
| Daily habit | DAU/MAU at least 35%; at least 30% of active users have at least one pot or savings goal |
| Hands-off payments | At least 20% of active users have a scheduled payment or bill auto-pay |
| Cards online | At least 25% of active users issue a virtual card within 3 months |
| First revenue beyond float | Deposit and fund balances reach the business-case target (to be set by finance) |
| Fraud handled well | Median time from fraud alert to case decision under 4 h; APP-scam losses per 1,000 users trending down |

### Phase 3 ("Grow") goals and metrics

| Goal | Metric (proposed target) |
|---|---|
| Financial inclusion | Tier 0 accounts opened per month; at least 30% upgrade to Tier 1 within 6 months |
| Small businesses | Number of active business accounts and their monthly payment volume |
| Credit | Loan approval rate and default rate (DPD 90+) within risk appetite |
| Self-service | At least 50% of chat questions resolved by the AI assistant without a human, with CSAT at least 4/5 and zero unsafe actions |
| Friction | Fewer than 2% of legitimate payments get a step-up challenge (risk-based authentication) |

## Open questions

| # | Question | Owner | Blocking? |
|---|---|---|---|
| Q1 | Which partner bank, and what does it expose (Raast, 1LINK, core banking API, card processor)? | Business | **Yes** |
| Q2 | Conventional, Islamic, or both? It changes product names, profit vs. interest, and the Shariah review. | Business / Legal | **Yes** |
| Q3 | Does the app sit under the partner's brand or our own (white-label vs. co-brand)? | Business | Yes |
| Q4 | Hosting: SBP cloud-outsourcing approval for AWS/Azure, or a local data centre? | Legal / Engineering | Yes |
| Q5 | Urdu UI at launch or Phase 2? | Design | No |
| Q6 | Which eKYC / liveness vendor (local NADRA-integrated vs. international)? | Engineering / Compliance | No (adapter) |
| Q7 | Team size and launch target date? | Stakeholders | No |

## Timeline considerations

- Partner-bank contract and SBP approvals are the critical path, and they usually take longer than the build.
- Phase 1 engineering can start against sandbox/mocks behind adapters (see [integrations.md](integrations.md)).
- A pre-launch penetration test and partner-bank security review need about 4–6 weeks; plan it before the pilot.
- Suggested rollout: internal staff pilot → closed beta (invite list, low limits) → public launch.
