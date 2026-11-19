# Requirements

**Status:** Draft · **Last updated:** 2026-11-17 · **Scope:** Phases 1, 2 and 3

Priorities: **P0** = Phase 1 must-have · **P1** = Phase 2 · **P2** = Phase 3 (design for it now, build later).
Phase 2 and 3 acceptance criteria are drafts; they will be refined in planning before each phase starts.
Implementation notes for each feature: [research/banking-apps-research.md §6](research/banking-apps-research.md).

---

## 1. Functional requirements: Phase 1 (P0)

### 1.1 Onboarding & KYC

**User stories**
- As a new customer, I want to open an account from my phone so that I never have to visit a branch.
- As a new customer, I want to know why verification failed and what to do next, so that I am not stuck.
- As a compliance officer, I want every account to have a complete KYC record so that we pass audits.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| ONB-1 | Sign-up with mobile number + OTP | OTP is 6 digits, valid for 120 s, max 3 attempts, then 15-min lockout. Resend is allowed after 60 s, max 3 per hour. Only the OTP hash is stored. |
| ONB-2 | CNIC capture (front/back) with OCR | Fields are pre-filled from OCR and editable. Blurry or glare images are rejected on the device with guidance. Images are uploaded via pre-signed URL and never pass through the API. |
| ONB-3 | Selfie liveness | Liveness passes through the vendor SDK. After 3 failures the case goes to manual review, not to rejection. |
| ONB-4 | NADRA Verisys / biometric match | CNIC number, name and photo are matched. On a mismatch the case is rejected with a reason code. NADRA being down puts the case in `pending_external`, retried automatically. |
| ONB-5 | Sanctions / PEP screening | Every applicant is screened. A potential match goes to manual review in the back-office. |
| ONB-6 | Account opening | On approval, the partner core banking account is created, and the ledger account is mirrored. The user is notified by push + SMS. |
| ONB-7 | Device binding at first login | A hardware-backed key pair is generated and the public key registered. Only one active device at a time (Phase 1). |

### 1.2 Authentication & security

| ID | Requirement | Acceptance criteria |
|---|---|---|
| AUTH-1 | 6-digit PIN | Stored as an argon2 hash on the server. 5 wrong attempts lock login for 30 min. Sequential and repeated PINs (123456, 111111) are rejected. |
| AUTH-2 | Biometric login | Optional. Unlocks a Keychain-protected key that signs a server challenge. Falls back to PIN. |
| AUTH-3 | Tokens | Access JWT valid for 10 min. Refresh token rotates on every use; reuse of an old token revokes the whole session. |
| AUTH-4 | Session timeout | 5 min inactivity → re-auth. App content is hidden in the app switcher. |
| AUTH-5 | New-device login | Requires OTP + selfie re-check. Old device is revoked. 24 h cooling-off: transfers limited to PKR 25,000 (configurable). |
| AUTH-6 | Device integrity | Rooted/jailbroken/emulator/hooked devices are blocked with an explanation. Play Integrity / App Attest are verified on the server at login. |
| AUTH-7 | TLS pinning | All API calls pin the public key, with at least one backup pin. |
| AUTH-8 | Screenshots | Blocked on screens showing card details, OTP, or full account numbers. |

### 1.3 Accounts

| ID | Requirement | Acceptance criteria |
|---|---|---|
| ACC-1 | Balance | Shows available and ledger balance. Hide/show toggle is remembered on the device. |
| ACC-2 | Transaction history | Cursor-paginated, 30 per page, newest first. Pull-to-refresh. Each item shows amount, counterparty, category, status. |
| ACC-3 | Search & filter | By text (counterparty/merchant), amount range, date range, type. p95 under 500 ms for 2 years of data. |
| ACC-4 | Transaction detail | Includes network reference (RRN/STAN), status timeline, and a share-receipt button. |
| ACC-5 | e-Statement | Any of the last 24 months. Generated async; push notification when ready; PDF via signed URL valid for 5 min. |

### 1.4 Transfers

**User stories**
- As a customer, I want to send money to any Pakistani bank account instantly so that I can pay people without cash.
- As a customer, I want to confirm the receiver's name before sending so that I don't pay the wrong person.
- As a customer, if my network drops mid-transfer, I want certainty that I wasn't charged twice.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| TRF-1 | Own-account and intra-bank transfer | Ledger-only, final in < 2 s. |
| TRF-2 | Raast transfer (by Raast ID / IBAN) | Title fetch shown before confirm. Final status shown, or `pending` with a push update later. |
| TRF-3 | IBFT via 1LINK | Same flow as Raast. Network timeout → `pending` + reconciliation; the user is never shown "failed" for a debit that might have gone through. |
| TRF-4 | Idempotency | Same `Idempotency-Key` within 24 h returns the original result, never a second debit. Tested with concurrent duplicate requests. |
| TRF-5 | Limits | Per-transaction, daily and monthly limits per channel, checked before the hold. The error tells the user the remaining limit. |
| TRF-6 | Confirmation | Review screen, then PIN or biometric. Amounts above a threshold require an OTP (Phase 1) or in-app approval (Phase 2). |
| TRF-7 | Beneficiaries | Add/edit/delete with title fetch. A new beneficiary has a cooling-off period (configurable, default 6 h) with a reduced limit. |
| TRF-8 | Receipt | Shareable image/PDF with amount, parties (masked), date/time, reference. |

### 1.5 Bills & top-up

| ID | Requirement | Acceptance criteria |
|---|---|---|
| BIL-1 | Biller catalogue | Grouped by category with search. Catalogue synced daily from the aggregator. |
| BIL-2 | Bill inquiry | Consumer number → amount, due date and status from the aggregator. |
| BIL-3 | Pay bill / top-up | Uses the same payment state machine and idempotency rules as transfers. |
| BIL-4 | Saved billers | Save with a nickname; one-tap inquiry. |

### 1.6 Cards (debit)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| CRD-1 | View card | Shows last 4 digits, expiry and status. Full PAN never stored by us. |
| CRD-2 | Freeze / unfreeze | Takes effect on the processor within 5 s. Confirmed by push. |
| CRD-3 | Change / generate PIN | Through the processor's secure channel; the PIN never touches our servers in clear text. |
| CRD-4 | Limits & toggles | ATM, POS and e-commerce limits within bank maximums. International usage toggle. |
| CRD-5 | Report lost | Permanently blocks the card and starts the replacement request. |

### 1.7 Insights

| ID | Requirement | Acceptance criteria |
|---|---|---|
| INS-1 | Auto categorization | Uses MCC + merchant rules. The user can re-categorize, and the choice is remembered per merchant. |
| INS-2 | Monthly summary | Donut by category and month-over-month comparison. Loads in < 1 s. |

### 1.8 Notifications

| ID | Requirement | Acceptance criteria |
|---|---|---|
| NOT-1 | Transaction alerts | Push for every debit/credit within 10 s of posting, plus SMS per SBP rules. |
| NOT-2 | Inbox | Last 90 days of notifications in the app. |
| NOT-3 | Security alerts | New device, PIN change and limit change always notified; the user cannot disable these. |

### 1.9 Support

| ID | Requirement | Acceptance criteria |
|---|---|---|
| SUP-1 | FAQ | Content managed from the back-office without an app release. |
| SUP-2 | Complaints | The user gets a ticket number. Status is visible in the app. SLA due date tracked per SBP complaint rules. |
| SUP-3 | Branch / ATM locator | Map + list, sorted by distance. Works without location permission (by city). |

### 1.10 Back-office

| ID | Requirement | Acceptance criteria |
|---|---|---|
| ADM-1 | SSO login + roles | Roles: support, operations, compliance, admin. IP allowlist. |
| ADM-2 | Customer 360 | Profile, KYC status, accounts, devices, transactions, complaints. PII masked by default; revealing it is logged. |
| ADM-3 | Maker-checker | Limit changes, account blocks and KYC overrides need a second approver. |
| ADM-4 | Audit log | Every staff and customer action, append-only, searchable by user/date/action. |
| ADM-5 | Monitoring alerts | Rule-based alerts (e.g. velocity, large amount, new beneficiary + large transfer) shown in a queue. |

---

## 2. Functional requirements: Phase 2 (P1), "Engage"

Goal: turn the app into a daily habit and replace SMS OTP with stronger device-based security.

**User stories**
- As a customer, I want to approve risky actions in the app so that a SIM-swap fraudster cannot use my OTPs.
- As a customer, I want to put money aside in pots so that I don't spend my rent by mistake.
- As a customer, I want my bills and rent to pay themselves on time so that I never get a late fee.
- As a customer, I want a virtual card right away so that I can shop online before my plastic card arrives.
- As a customer, I want to earn profit on savings without visiting a branch.
- As a fraud analyst, I want alerts grouped into cases so that I can investigate and file reports.

### 2.1 Onboarding & security

| ID | Requirement | Acceptance criteria |
|---|---|---|
| ONB-8 | Video KYC | Available when automated KYC fails, or for higher tiers. The user books or joins a call. The agent sees live video plus the ID, takes snapshots and records the decision. The recording is stored in S3 for the retention period. A call that drops can be resumed within 24 h. |
| ONB-9 | Overseas onboarding (Roshan Digital-style) | NICOP / passport scan, foreign address proof, source-of-funds questions, foreign-number OTP. Opens a PKR and/or foreign-currency account under the partner's RDA product. |
| AUTH-9 | In-app approval of risky actions | Triggered for: new beneficiary, transfer above threshold, limit increase, new-device login, PIN change. Push to the bound device → details shown → biometric → device signs `challengeId + payload hash`. Expires in 5 min. Rejecting it can freeze the account if the user taps "this wasn't me". SMS OTP remains only as a fallback when the bound device is lost (plus a selfie check). |
| AUTH-10 | Trusted devices list | Shows model, OS, last seen and location (city). The user can revoke any device except the current one; revoking kills its tokens within 1 min. |
| SEC-1 | Scam warnings | When a risk rule fires (new payee + large amount, unusual time, first payment after a new device), the app shows an interstitial with purpose questions ("Has someone asked you to move money?"). High-risk payments are held for up to 4 h with a cancel option. |
| SEC-2 | "Is the bank calling me?" status | Home shows a verified banner only while a support agent is on an active call with the user (set from the back-office). Otherwise the banner says the bank is not calling. |
| SEC-3 | Fraud alert reply | Suspicious card transaction → push "Was this you?" Yes / No. "No" freezes the card, opens a case and offers to block the merchant. |
| SEC-4 | Gambling block | Card control that declines gambling merchant codes. Turning it off takes effect after a 48 h delay. |

### 2.2 Accounts & money management

| ID | Requirement | Acceptance criteria |
|---|---|---|
| ACC-6 | Pots / sub-accounts | Up to 10 pots per account, each with a name, emoji and optional goal amount/date. Moving money in or out is instant (ledger-only). Pot balances are excluded from the "available to spend" figure. Closing a pot returns its balance to the main account. |
| ACC-7 | Profit on pots (Islamic or conventional per Q2) | When a pot is linked to a savings product, profit is accrued daily and paid monthly, shown per pot. |
| INS-3 | Budgets | A monthly budget per category. Alerts at 80% and 100%. Budget period follows the payday the user sets. |
| INS-4 | Savings goals | Goal amount + date. Progress and "on track / behind" status. Suggested weekly amount. |
| INS-5 | Round-ups | On each card payment, round up to the next PKR 10 / 50 / 100 (user's choice) into a chosen pot. Batched every hour. Skipped if the available balance would drop below PKR 500. |
| NOT-4 | Configurable alerts | Low balance, large debit, salary received, bill due. Each has its own threshold and on/off switch. Security alerts stay mandatory. |

### 2.3 Payments

| ID | Requirement | Acceptance criteria |
|---|---|---|
| TRF-9 | Scheduled and recurring payments | One-off future date, or weekly / monthly / custom. Runs at 09:00 local time. If funds are insufficient, it retries once at 18:00, then fails and notifies the user. Paying twice for the same occurrence is impossible (idempotency key = schedule id + date). The user can skip or cancel the next occurrence. |
| TRF-10 | Request money | Create a request with amount and note. Share it as a link or QR. The payer sees it pre-filled. The request expires after 7 days. Status shows paid or unpaid. |
| TRF-11 | Raast / merchant QR payments | Scan a static or dynamic QR (EMVCo / Raast format) and parse the merchant and amount. An invalid or tampered QR (bad CRC) is rejected. Goes through the normal payment flow and limits. |
| TRF-12 | Show my QR | The customer's own Raast QR, for receiving money. |
| BIL-5 | Bill reminders and auto-pay | For saved billers, the bill is fetched automatically each month and a reminder sent 3 days before the due date. Auto-pay is optional, with a maximum amount: if the bill is above it, the app asks the user instead of paying. |
| BIL-6 | Government / tax payments (PSID) | Enter a PSID → fetch details → pay. The receipt includes the PSID and the payment reference required by FBR. |

### 2.4 Cards

| ID | Requirement | Acceptance criteria |
|---|---|---|
| CRD-6 | Virtual debit card | Issued instantly. The PAN is shown only inside the issuer's secure view after biometric authentication, never through our API. Can be added to Apple / Google Pay where the partner supports it. Can be frozen or deleted. |
| CRD-7 | Real-time card controls | Online, international, contactless and ATM toggles, plus a per-merchant-category block list. Enforced in the authorisation path (issuer rules or our JIT webhook), and decided in under 1 s. |

### 2.5 Wealth

| ID | Requirement | Acceptance criteria |
|---|---|---|
| WLT-1 | Term deposits | Choose a product, tenor and amount, and see the expected profit. Funds move to a locked deposit account. Profit accrues daily. Breaking the deposit early shows the penalty first. At maturity: auto-renew or pay out, as chosen. |
| WLT-2 | Mutual funds | Fund list with risk profile and NAV history. A risk-profiling questionnaire must be done before the first investment. Orders are placed with the asset manager's API, and units are confirmed at end of day. Redemption requests are shown with the expected settlement date. |

### 2.6 Support & back-office

| ID | Requirement | Acceptance criteria |
|---|---|---|
| SUP-4 | In-app chat | Authenticated chat (the agent sees customer context). Attachments allowed (images only, malware-scanned). Business hours shown; outside hours the chat becomes a ticket. Conversation history kept for 1 year. |
| ADM-6 | Fraud / AML case management | Alerts are grouped into cases. A case is assigned, has a status (open → investigating → closed: legitimate / fraud / reported) and notes. Actions available from the case: freeze, unfreeze, block a beneficiary, request documents. Suspicious transaction reports (STRs) are exported in the format FMU requires. |
| ADM-7 | Remote config and kill switches | Feature flags per rail or feature, and a minimum app version. Changes need maker-checker and are audited. |

---

## 3. Functional requirements: Phase 3 (P2), "Grow"

Goal: a full financial hub. Most items need extra partners or licences. Confirm feasibility before committing.

**User stories**
- As an unbanked person, I want to open a basic account with only my CNIC so that I can receive payments.
- As a small business owner, I want a business account where my accountant can prepare payments and I approve them.
- As a parent, I want to give my teenager a card with limits that I control.
- As a customer, I want to ask "how much did I spend on food last month?" and get a correct answer.
- As a customer, I want a small loan in the app, with a clear total cost before I accept.

### 3.1 Onboarding & identity

| ID | Requirement | Acceptance criteria |
|---|---|---|
| ONB-10 | Tiered KYC (Asaan-style) | Tier 0 (CNIC + NADRA only, low limits) → Tier 1 (full KYC) → Tier 2 (video KYC + source of funds). Limits come from `kyc_tiers` and are enforced by the limits engine. Upgrading is in-app, keeps the same account and history, and offers an upgrade when a limit blocks a payment. |
| ONB-11 | Business accounts (KYB) | SECP / registration lookup, directors' and beneficial owners' KYC, business documents. Roles: owner, admin, preparer, viewer. Payments above a threshold need approval by a second person. Shown in a separate business space in the same app. |
| AUTH-11 | Risk-based authentication | Every login and payment gets a risk score (device, behaviour, location, network, history). The policy decides allow / step-up / block. Each decision is stored with its reasons. Target: fewer than 2% of legitimate payments get a step-up. |

### 3.2 Accounts

| ID | Requirement | Acceptance criteria |
|---|---|---|
| ACC-8 | Joint accounts | Two holders, both fully KYC'd. Each has their own login, device and card. Permissions: either-or-survivor by default. Both see all transactions. Closing the account needs both holders' consent. |
| ACC-9 | Teen accounts (13–17) | Opened by a guardian with B-Form verification. The guardian sets the spending limits and merchant blocks and sees the transactions. The teen cannot use loans or international payments. At 18 the account converts to a normal one after the teen completes their own KYC. |
| ACC-10 | Multi-currency accounts | USD / GBP / EUR / AED wallets (as the partner allows). The FX quote is locked for 30 s and shows the rate and fees. Conversion is a single ledger entry with the rate stored. SBP FX rules (purpose codes, limits) are enforced. |

### 3.3 Payments

| ID | Requirement | Acceptance criteria |
|---|---|---|
| TRF-13 | International remittance (outward) | Recipient by IBAN/SWIFT or wallet, where the partner allows it. Quote shows fees, rate, amount received and delivery time. Sanctions screening of the recipient. Status tracking (sent → in transit → delivered). Purpose code and documents per SBP rules. |
| TRF-14 | Home remittance (inward) | Incoming remittances credited automatically and tagged; PRI incentives shown where applicable. |
| TRF-15 | Split bills | Pick a past transaction and select contacts. Split equally or by custom amounts. Payment requests are sent, and the split shows who has paid. |
| BIL-7 | Subscription manager | Detects recurring card merchants (3+ similar charges at regular intervals). Shows the monthly total. One tap blocks the merchant on the card. |

### 3.4 Cards

| ID | Requirement | Acceptance criteria |
|---|---|---|
| CRD-8 | Merchant-level controls | Block or allow a specific merchant. A card can be locked to one merchant. Enforced in the authorisation webhook. |
| CRD-9 | Disposable virtual cards | A single-use card is re-issued automatically after one successful payment. The old PAN is declined afterwards. |
| CRD-10 | Location-based security (opt-in) | Card-present transactions far from the phone's last known location are declined or need confirmation. Location is only used with consent. |

### 3.5 Intelligence

| ID | Requirement | Acceptance criteria |
|---|---|---|
| INS-6 | AI assistant | Answers spending, balance and FAQ questions in English and Urdu, using read-only tools only. Numbers always come from tool results, never from the model. Every money-moving request is handed to the normal UI flow with confirmation. Personal data is minimised and masked before it is sent to the LLM. Answers it cannot ground in data say "I don't know" and offer a human agent. Conversation logs are retained and audited. |
| INS-7 | Proactive insights | Daily cards such as "rent due and balance low", "subscription price went up" or "unusual spend". At most 1 push per day. Every insight can be dismissed and gives feedback. |
| SUP-5 | 24/7 AI support with hand-off | AI answers from the knowledge base (RAG). If it is not confident, or the user asks, the chat goes to a human with the full context. Complaints raised in chat create a ticket with an SLA. |

### 3.6 Lending & wealth

| ID | Requirement | Acceptance criteria |
|---|---|---|
| LND-1 | Personal loans | Eligibility pre-check without a bureau hit. Full application → e-CIB / bureau check → risk score → offer showing APR / profit rate, total cost and schedule → e-sign → payout to the account. Repayments are auto-debited; a missed payment triggers reminders and a grace period, following SBP fair-treatment rules. |
| LND-2 | BNPL / instalments on card purchases | Eligible card transactions above PKR 10,000 can be converted into 3 / 6 / 12 instalments, with the fee shown before accepting. |
| LND-3 | Credit score view | Shows the bureau score and its factors with the user's consent, refreshed monthly. |
| WLT-3 | Stocks (PSX) | Through a licensed broker partner: KYC handed to the broker, portfolio view, buy and sell orders. Clear disclosure that the broker, not the bank, provides the service. |

### 3.7 Back-office & data

| ID | Requirement | Acceptance criteria |
|---|---|---|
| ADM-8 | Rules engine | Compliance can create, test (dry-run on historical data) and publish fraud and monitoring rules without a deploy. Every rule change goes through maker-checker. |
| ADM-9 | Regulatory reporting | SBP / FMU reports produced from the warehouse on schedule, with reconciliation totals checked against the ledger before submission. |
| ADM-10 | Event streaming | All outbox events published to Kafka with at-least-once delivery; consumers are idempotent. |

**Architectural implications to respect now**
- `accounts` must support multiple holders and a currency per account (joint, multi-currency).
- Limits must be driven by data (KYC tier, product) and not hardcoded (tiered accounts).
- Every money event goes through the outbox, so Kafka / a warehouse can be added later without touching the payment code.
- A `customer_type` / organisation model must not assume one person = one customer (business).

---

## 4. Non-functional requirements

| Area | Requirement (proposed target) |
|---|---|
| Availability | 99.9% monthly for API (excluding partner downtime); multi-AZ database |
| Latency | p95 < 300 ms for reads, < 2 s end-to-end for intra-bank transfers |
| Throughput | Design for 50 TPS sustained / 200 TPS peak at launch, horizontal scaling to 10× |
| Data integrity | Ledger is always balanced (checked by a nightly job); RPO ≤ 5 min, RTO ≤ 1 h |
| Security | OWASP MASVS L2 + R (mobile), OWASP ASVS L2 (API), encryption in transit (TLS 1.2+) and at rest (KMS) |
| Privacy | PII encrypted at column level (CNIC, account numbers); data kept only for the regulatory period |
| Compliance | SBP digital banking, AML/CFT, complaint handling, IT governance and cloud-outsourcing rules; PCI-DSS scope minimized |
| Observability | Structured logs with correlation ID, traces across API → worker → adapter, alerting on payment failure rate |
| Accessibility | WCAG 2.1 AA equivalents: dynamic type, screen-reader labels, 44 pt touch targets, colour contrast |
| Localization | English at launch; all strings externalized for Urdu (RTL-ready layout) |
| Device support | iOS 16+, Android 9+ (API 28) |
| App size | < 60 MB download |

## 5. Open questions

See [product.md § Open questions](product.md#open-questions). Engineering-specific:

| # | Question | Owner | Blocking? |
|---|---|---|---|
| E1 | Does the partner bank expose real-time core banking APIs, or only batch files? It changes how the ledger is mirrored. | Engineering + Partner | **Yes** |
| E2 | Who issues debit cards (partner's processor or an external issuer)? | Partner | Yes for cards |
| E3 | SMS alert obligation: does the partner send them, or do we? | Partner / Compliance | No |
