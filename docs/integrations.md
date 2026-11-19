# Integrations

**Status:** Draft · **Last updated:** 2026-11-17

All external systems are reached through adapters in `src/apps/api/src/integrations/<name>/`, each behind a
TypeScript interface with:
- a **real** implementation (sandbox/prod),
- a **mock** implementation used in local development and tests,
- timeouts, retries (only for idempotent calls), and a circuit breaker,
- request/response logging with PII masking and the `correlationId`.

Vendors marked **TBD** are not chosen yet; the interface lets us build before the contract is signed.

## 1. Phase 1 integrations

| # | Integration | Purpose | Candidate vendor(s) | Style | Status |
|---|---|---|---|---|---|
| 1 | **Partner bank: core banking** | Account opening, balances, posting, statements | Partner bank (ADR-0006) | REST / ISO 20022 / batch files | **TBD (blocking)** |
| 2 | **Raast** | Instant payments, title fetch, Raast ID | Through partner bank | Partner API | TBD |
| 3 | **1LINK IBFT** | Interbank transfers, title fetch | Through partner bank | Partner API | TBD |
| 4 | **NADRA Verisys / biometric** | CNIC verification, photo match | NADRA directly or approved vendor | REST | TBD |
| 5 | **eKYC / liveness** | ID OCR, liveness, sanctions/PEP | Sumsub, Onfido, Jumio, local vendor | Mobile SDK + REST + webhooks | TBD |
| 6 | **Bill aggregator** | Biller catalogue, inquiry, payment | 1LINK 1Bill, Kuickpay | REST | TBD |
| 7 | **Card processor** | Card status, controls, PIN session | Partner's processor | REST | TBD |
| 8 | **SMS gateway** | OTP, transaction alerts | Local aggregator (fallback: Twilio) | REST | TBD |
| 9 | **Push** | Notifications | FCM (Android), APNs (iOS) via expo-notifications | REST | Free |
| 10 | **Email** | Statements, notices | AWS SES | API | — |
| 11 | **Maps** | ATM/branch locator | Apple Maps (iOS), Google Maps (Android) | SDK | — |
| 12 | **Device integrity** | Root/tamper detection, attestation | Talsec freeRASP → paid; Play Integrity; App Attest | SDK + server verify | — |
| 13 | **Error monitoring** | Crashes, errors | Sentry | SDK | — |

## 2. Adapter contracts (Phase 1)

### 2.1 `PaymentRailAdapter` (Raast, IBFT; later Faster Payments, ACH)

```ts
interface PaymentRailAdapter {
  rail: 'raast' | 'ibft';
  titleFetch(req: { account: string; bankCode?: string }): Promise<{ title: string; maskedAccount: string }>;
  send(req: {
    paymentId: string;              // our idempotency reference, sent as the network's unique ref
    from: string; to: string; bankCode?: string;
    amount: Money; purposeCode: string;
  }): Promise<{ outcome: 'success' | 'failed' | 'unknown'; networkRef?: string; failureCode?: string }>;
  status(paymentId: string): Promise<{ outcome: 'success' | 'failed' | 'unknown'; networkRef?: string }>;
}
```

- `unknown` (timeout, 5xx) → payment stays `pending`. The status-inquiry job retries at 1, 5 and 15 min, then
  the case goes to daily reconciliation.
- `send` is **never** blindly retried. Only `status` is retried.

### 2.2 `KycVerificationAdapter`

`createApplicant`, `getSdkToken`, `getResult`, plus webhook handling → `kyc_checks`.
Results are mapped to our own reason codes (`ID_UNREADABLE`, `LIVENESS_FAILED`, `NADRA_MISMATCH`, `SANCTIONS_HIT`).

### 2.3 `NadraAdapter`

`verifyCitizen({ cnic, name, dob, issueDate, photo? }) → { match: boolean, score?, reasonCode }`.
Downtime → case `pending_external`, retried with backoff for up to 24 h, then manual review.

### 2.4 `CoreBankingAdapter`

`openAccount`, `getBalance`, `postEntry` (if we initiate), `listTransactions(since)`, `getStatementFile(date)`.
Incoming movements arrive by webhook or polling and are posted to our ledger (see [architecture.md §6](architecture.md#6-ledger-mirror-vs-partner-core-banking)).

### 2.5 `BillAggregatorAdapter`

`syncCatalogue`, `inquiry({ billerId, consumerNo })`, `pay({ inquiryRef, amount, paymentId })`, `status(paymentId)`.

### 2.6 `CardProcessorAdapter`

`listCards`, `setStatus`, `setControls`, `createPinSession`, `reportLost`. No PAN ever crosses our API.

### 2.7 `MessagingAdapter`

`sendSms({ to, templateId, params })` with provider failover. OTP SMS have priority over alerts.
Every send is queued in BullMQ with retries and dead-letter handling.

## 3. Phase 2–3 integrations

| Integration | Purpose | Candidates | Phase |
|---|---|---|---|
| Video KYC | Remote face-to-face verification | Agora, Vonage, KYC vendor's module | 2 |
| Asset manager APIs | Mutual funds | Partner's AMC / Al Meezan, UBL Funds, HBL Funds | 2 |
| Support chat | In-app chat and ticketing | Intercom, Zendesk, Freshdesk | 2 |
| Fraud / AML | Screening, transaction monitoring | ComplyAdvantage, Sardine, SEON | 2–3 |
| Card issuing (virtual) | Virtual cards, JIT authorization | Partner processor / Marqeta-class issuer | 2 |
| FX / remittance | International transfers | Wise Platform, Thunes, Currencycloud | 3 |
| Credit bureau | Lending decisions | SBP e-CIB (through partner), private bureaus | 3 |
| LLM | AI assistant (read-only tools) | Anthropic Claude API | 3 |
| Behavioural biometrics | Risk-based auth | BioCatch, Sardine | 3 |
| Event streaming / warehouse | Analytics, regulatory reporting | Kafka (MSK / Confluent), BigQuery / Snowflake / Redshift | 3 |

### 3.1 Phase 2 adapter contracts

**`CardAuthorizationHandler`** (inbound webhook, latency-critical)

```ts
// Called by the processor for each card authorisation; must answer within the processor's timeout (< 1 s).
handle(req: {
  processorRef: string; cardToken: string; amount: Money; mcc: string;
  merchant: { id?: string; name: string; country: string }; channel: 'pos' | 'ecom' | 'atm' | 'contactless';
}): Promise<{ decision: 'approve' | 'decline'; reasonCode?: string; holdId?: string }>;
```
Reads controls and the balance snapshot from Redis, places a ledger hold, and is idempotent on `processorRef`.
Clearing and settlement files reconcile holds into final postings daily.

**`VideoKycAdapter`**: `createRoom(caseId) → { roomId, customerToken, agentToken }`, `getRecording(roomId)`, plus webhook events.

**`AssetManagerAdapter`** (funds): `listFunds`, `navHistory(fundId)`, `placeOrder({ orderId, fundId, side, amount|units })`,
`orderStatus(orderId)`; confirmations arrive by webhook or an end-of-day file.

**`DepositProductProvider`** (partner core banking): `bookDeposit`, `breakDeposit`, `maturityInstruction`. If the partner
books deposits itself, our ledger mirrors them like any other movement.

**`ChatProvider`**: `issueUserToken(customerId)`, plus agent-side context through a secure lookup API, so the vendor never gets bulk customer data.

**`PushApprovalChannel`**: reuses FCM / APNs with high-priority, time-sensitive notifications that carry only the `challengeId`.
Approval details are fetched over the authenticated API, never put in the push payload.

### 3.2 Phase 3 adapter contracts

**`FxRateProvider` / `RemittanceAdapter`**

```ts
interface RemittanceAdapter {
  quote(req: { from: Money; toCurrency: string; country: string; payoutMethod: 'bank' | 'wallet' })
    : Promise<{ quoteId: string; rate: string; fee: Money; receive: Money; expiresAt: string }>;
  send(req: { remittanceId: string; quoteId: string; recipient: Recipient; purposeCode: string })
    : Promise<{ outcome: 'accepted' | 'rejected' | 'unknown'; partnerRef?: string }>;
  status(remittanceId: string): Promise<{ state: 'sent' | 'in_transit' | 'delivered' | 'failed' | 'returned' }>;
}
```

**`CreditBureauAdapter`**: `fetchReport({ cnic, consentId }) → { score, reportRef, rawS3Key }`. It only runs with a stored consent, and each pull is audited.

**`KybRegistryAdapter`**: `lookupCompany(registrationNo)` (SECP), `directors(registrationNo)`.

**`BrokerAdapter`** (PSX): `linkAccount(customer)` hand-off (KYC sharing with consent), `portfolio(customerRef)`. Orders run in the broker's own flow.

**`RiskScoringClient`** (our Python service): `score({ subject, features }) → { score, decision, reasons, modelVersion }`, with a 150 ms timeout.
If the call fails, the rules decide on their own.

**`BehaviouralBiometricsAdapter`**: session ID from the mobile SDK → `getSessionRisk(sessionId)`.

**`LlmClient`** (assistant): `respond({ system, messages, tools }) → stream`. PII is masked before the call. Tools are read-only.
The prompt and response are logged (masked). The model and provider can be changed in config. Budget and rate limits apply per customer.

**`EventBus`**: `publish(topic, key, event)`, `subscribe(topic, group, handler)`. The in-process implementation is used in Phases 1–2 and Kafka in Phase 3,
behind the same interface, so modules do not change when Kafka is added.

## 4. Cross-cutting rules

- **Secrets:** API keys and certificates live in AWS Secrets Manager and are rotated. They are never put in `.env` files that get committed, or in the mobile app.
- **Mobile SDKs** (KYC, maps, push) receive only short-lived tokens issued by our API.
- **Inbound webhooks:** verify the signature / mTLS, save the event (`UNIQUE (source, event_id)`), reply `200`,
  then process asynchronously.
- **Contract tests** for each adapter in `tests/contract/` run against the vendor sandbox nightly.
- **Data sharing:** send vendors only the minimum PII they need. A DPA (data processing agreement) is required before production use.
- **Vendor outage:** each adapter defines its degraded mode (e.g. disable bill payments with an in-app
  banner, rather than failing silently).

Cost model for each service (free vs. paid): [research §7](research/banking-apps-research.md#7-third-party-services).
