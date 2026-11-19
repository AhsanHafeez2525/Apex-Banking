# Security

**Status:** Draft · **Last updated:** 2026-11-17

How the app, API, data and operations are secured. Related: [architecture.md §7](architecture.md#7-security-architecture),
[api.md](api.md) (auth headers, idempotency), [testing.md](testing.md) (security test cases).

## 1. Goals and standards

| Standard | Target | Applies to |
|---|---|---|
| OWASP MASVS | L2 + R (resilience) | Mobile app |
| OWASP ASVS | Level 2 (Level 3 for auth and payments) | API, admin web |
| OWASP API Security Top 10 | All items covered | API |
| PCI-DSS | Keep scope minimal: no PAN or CVV stored or processed by us | Cards |
| SBP regulations | Enterprise Technology Governance & Risk Management Framework, cloud outsourcing, digital banking, AML/CFT | Whole system (confirm the current versions with compliance) |
| ISO 27001 / SOC 2 | Target within 12–18 months of launch | Organisation |

**Principles:** defence in depth · least privilege · secure by default · never trust the client · every
money-moving action is authenticated, authorised, limited, idempotent and audited.

## 2. Threat model

| # | Threat | Example | Main controls |
|---|---|---|---|
| T1 | Account takeover via SIM swap | Fraudster ports the victim's number and receives OTPs | Device binding, device-signed login, in-app approvals instead of SMS OTP, new-device cooling-off, SIM-change signal from telco (if available) |
| T2 | Phishing / social engineering (authorised push payment scams) | "Bank officer" asks the user to send money to a "safe account" | Scam warnings on new beneficiary + large amount, cooling-off, title fetch shown, in-app "is the bank really calling you?" status, delayed first payment to new payees |
| T3 | Android malware / overlay / accessibility abuse | Banking trojan reads the screen or taps buttons | RASP (overlay and accessibility-service detection), FLAG_SECURE, block screen sharing on sensitive screens, Play Integrity |
| T4 | Rooted / jailbroken device, runtime hooking | Frida hooks bypass PIN or pinning | freeRASP / Guardsquare, server-side attestation, obfuscation, critical checks done on the server |
| T5 | Man-in-the-middle | Rogue Wi-Fi, user-installed CA | TLS 1.2+, public-key pinning with backup pins, HSTS on web |
| T6 | API abuse | Credential stuffing, OTP brute force, account enumeration, title-fetch scraping | Rate limits per IP/device/customer, generic error messages, WAF, bot protection on sign-up |
| T7 | Broken object-level authorisation (BOLA / IDOR) | `GET /v1/transfers/{someone-else's id}` | Ownership check in every repository query (`WHERE customer_id = :me`), returns 404 not 403 |
| T8 | Replay / duplicate transactions | Captured request resent; double tap | Idempotency-Key, signed timestamp + nonce, state machines |
| T9 | Insider misuse | Staff views or edits customer data without reason | RBAC, PII masked by default, reveal logging, maker-checker, append-only audit |
| T10 | Data breach | Leaked backup or DB credentials | Encryption at rest (KMS), column-level PII encryption, private subnets, secrets manager, no prod data outside prod |
| T11 | Supply chain | Malicious npm package or vendor SDK | Lockfiles, SCA scanning, pinned versions, review of new dependencies, SBOM |
| T12 | Denial of service | Traffic flood on login | WAF / CDN, autoscaling, per-route limits, graceful degradation |

The threat model is reviewed every phase and whenever a new feature moves money or changes authentication.

## 3. Security features used by top apps

Features from the research ([research §1–3](research/banking-apps-research.md)) and how we adopt them.

| Feature | Seen in | Our implementation | Phase |
|---|---|---|---|
| Biometric + PIN login | All nine apps | Keychain/Keystore key unlocked by biometrics signs the login challenge; PIN fallback | 1 |
| Device binding / registration | HBL, Meezan, UBL, Revolut, Monzo | Hardware-backed key pair per device; one active device; new device needs OTP + selfie | 1 |
| Rooted / jailbroken device blocking | HBL, Meezan, UBL, most major banks | freeRASP + Play Integrity / App Attest verified on the server | 1 |
| Real-time transaction alerts | All nine apps | Push within 10 s + SMS (SBP requirement) | 1 |
| Card freeze / unfreeze | All nine apps | One tap, effective at the processor within 5 s | 1 |
| Card usage toggles (online, international, ATM) | Monzo, Starling, HBL, Revolut | Controls checked at the processor (Phase 1) / our authorisation webhook (Phase 2) | 1–2 |
| Beneficiary cooling-off + custom limits | Pakistani banks (HBL, Meezan, UBL) | Reduced limit for new payees for a configurable period; user-set lower limits | 1 |
| Payee name check (title fetch / Confirmation of Payee) | PK apps via Raast/1LINK; Monzo, Starling, Revolut (CoP) | Title fetch before every new beneficiary and Raast payment | 1 |
| Push-based approval of risky actions | Monzo, Starling, Chase, Revolut | Challenge signed by the bound device after biometrics | 2 |
| Trusted devices list | Revolut, Monzo, Chase | View and revoke devices in settings | 2 |
| Scam warnings and payment purpose questions | Monzo, Starling, Revolut | Risk-triggered interstitial: "Has anyone asked you to move money?" with a delay on high-risk payments | 2 |
| "Is the bank calling me?" status | Monzo, Starling | In-app banner shows whether an agent is actually on a call with the user | 2 |
| Gambling block | Monzo, Starling | Card control blocking gambling merchant codes (MCC 7995) | 2 |
| Disposable / per-merchant virtual cards | Revolut, Capital One (Eno) | Single-use virtual cards and merchant locks through the issuer | 3 |
| Location-based card security | Revolut | Compare card-present location with phone location (opt-in) | 3 |
| Fraud alerts with "was this you?" reply | Chase, BofA, Capital One | Push with Yes/No, where "No" freezes the card and opens a case | 2 |
| Security Center / dark-web monitoring | BofA, Capital One (CreditWise) | Security score and checklist in settings; dark-web monitoring through a vendor (Phase 3) | 2–3 |
| Behavioural biometrics | Large banks (vendor-based) | BioCatch-class vendor feeding risk-based authentication | 3 |

## 4. Mobile app security (MASVS)

| MASVS area | Controls | Libraries / tools |
|---|---|---|
| Storage | Tokens and keys only in Keychain/Keystore; nothing sensitive in AsyncStorage, MMKV, logs or crash reports; cache cleared on logout | expo-secure-store, react-native-keychain |
| Crypto | Keys generated in Secure Enclave / StrongBox where available; no custom crypto; no secrets in the app binary | react-native-biometrics / keychain |
| Authentication | Device-signed login, biometrics bound to a key (not just a yes/no prompt), PIN rate limits on the server, step-up challenges | expo-local-authentication |
| Network | TLS only, public-key pinning (primary + backup), no cleartext traffic (ATS / network security config) | react-native-ssl-public-key-pinning |
| Platform | Deep links validated (allowlist, no sensitive actions without auth); WebViews off by default; FLAG_SECURE on sensitive screens; app-switcher blur | expo-screen-capture, expo-linking |
| Code quality | TypeScript strict, ESLint security rules, dependency scanning, release builds without debug flags or console logs | eslint-plugin-security, Snyk / Dependabot |
| Resilience | Root/jailbreak, emulator, debugger, hook (Frida), repackaging and overlay detection; JS bundle (Hermes bytecode) and native obfuscation | Talsec freeRASP → paid RASP / Guardsquare |
| Privacy | Minimum permissions requested at the moment of use; PII masked in UI by default; privacy labels / data safety form accurate | — |

**OTA updates:** EAS Update is allowed only for non-security JS fixes and goes through the same review and
signing as a store release. A minimum-version check on the server can force an update.

## 5. Authentication and session

- Login = device signature over a server nonce + (biometric key **or** PIN verified on the server with argon2id).
- Access JWT 10 min (asymmetric signing, `kid` rotation); refresh token rotation with family-based reuse detection.
- Re-auth after 5 min of inactivity and for every money-moving action (biometric or PIN).
- Lockouts: 5 wrong PINs → 30 min; OTP 3 tries → 15 min.
- New device: OTP + selfie match + old device revoked + 24 h reduced limits.
- Logout and "log out of all devices" revoke refresh token families immediately.

Details: [api.md §2](api.md#2-authentication), [requirements.md AUTH-1…8](requirements.md#12-authentication--security).

## 6. API and backend security

- **Authorisation:** every query is scoped to the caller (`customer_id`); admin endpoints use RBAC + permission checks; tested for BOLA (see testing.md TC-SEC).
- **Validation:** DTOs validated with class-validator / zod; reject unknown fields; size limits on bodies and uploads.
- **Idempotency and replay:** Idempotency-Key on writes; signed `X-Timestamp` + `X-Nonce` (60 s window).
- **Rate limiting:** per IP, device and customer (Redis), with stricter limits on OTP, login, title fetch and transfers.
- **Errors:** RFC 9457 with stable codes; no stack traces, SQL or internal IDs in responses.
- **Headers:** HSTS, `X-Content-Type-Options`, strict CORS (admin origin only; mobile needs no CORS).
- **Webhooks:** HMAC or mTLS verification, IP allowlist, idempotent on the sender's event ID.
- **SQL:** parameterised queries only (Drizzle); raw SQL reviewed; DB role without DDL rights at runtime.
- **Secrets:** AWS Secrets Manager; rotated; never in git, `.env` in CI, or the mobile app.
- **Dependencies:** lockfile, Dependabot / Snyk, `pnpm audit` gate in CI, SBOM generated per build.

## 7. Data protection

| Data | Protection |
|---|---|
| CNIC, phone, full account/IBAN | Application-level envelope encryption (KMS data keys) + HMAC hash for lookup |
| PIN | argon2id hash (never stored or logged in clear) |
| OTP | Hash only, in Redis with TTL |
| Card PAN / CVV | **Never stored**; issuer token + last 4 only; PIN set through the processor's secure session |
| KYC images, statements | S3 SSE-KMS, private bucket, pre-signed URLs valid for at most 5 min, lifecycle-based retention |
| Database, backups, snapshots | Encrypted at rest (KMS), cross-account backup copy, restore drills |
| Logs | Structured, PII-masking logger; no tokens, OTPs, CNIC or full account numbers |
| In transit | TLS 1.2+ everywhere, including internal service-to-DB connections |

Retention and data-residency rules follow SBP and the partner bank agreement (to be confirmed with compliance).
Production data is never copied to lower environments.

## 8. Fraud and transaction security

- **Limits engine:** per transaction, daily and monthly, by channel, KYC tier and product; user can lower their own limits.
- **Cooling-off:** new device (24 h) and new beneficiary (default 6 h) with reduced limits.
- **Rules (Phase 1):** velocity (count/amount per hour), first payment to new payee above a threshold, new device + new payee + large amount,
  many failed PIN attempts followed by a transfer, transfers just under limits. Matches raise monitoring alerts,
  can hold the payment for review, or require step-up.
- **Risk scoring (Phase 3):** ML risk service + behavioural biometrics, used for risk-based authentication.
- **Customer controls:** freeze card, freeze account (Phase 2), report fraud from a transaction (opens a case and freezes the card).
- **Reconciliation:** daily comparison with partner settlement data; mismatches block outgoing payments on that account.

## 9. Infrastructure and operations

- Private subnets for API, workers, DB and Redis; only the load balancer is public behind WAF.
- IAM least privilege per service; no shared human credentials; access through SSO + MFA and SSM (no SSH keys).
- Separate AWS accounts for prod and non-prod; break-glass access logged and alerted.
- CI/CD: SAST (Semgrep / CodeQL), SCA, secret scanning (gitleaks), container image scanning (Trivy), IaC scanning (Checkov),
  signed artifacts, protected main branch with required reviews.
- Logging and monitoring: CloudTrail, GuardDuty, VPC flow logs, central log store with retention; security alerts routed to on-call.
- Patching: base images and dependencies updated monthly or on critical CVE within 72 h.

## 10. Back-office security

- SSO with MFA (phishing-resistant keys for admins), IP allowlist or VPN.
- Roles: support, operations, compliance, admin; permissions checked on every endpoint.
- PII masked by default; reveal requires a reason and is audited.
- Maker-checker for limit changes, account blocks/unblocks, KYC overrides and staff role changes.
- Sessions time out after 15 min of inactivity; admin web has CSP, CSRF protection and secure cookies.

## 11. Security testing

| Activity | Tool / provider | When |
|---|---|---|
| SAST | Semgrep, CodeQL | Every PR |
| Dependency scanning | Dependabot / Snyk, `pnpm audit` | Every PR + daily |
| Secret scanning | gitleaks | Pre-commit + CI |
| Mobile static/dynamic analysis | MobSF | Every release build |
| DAST | OWASP ZAP against staging | Nightly |
| Security test cases | See [testing.md §6](testing.md#6-security-test-cases) | Every release |
| Penetration test (mobile + API + admin) | Independent firm | Before launch, then yearly and after major changes |
| Bug bounty | Private programme | After 6 months of stable production |

## 12. Incident response

| Severity | Example | Response |
|---|---|---|
| SEV1 | Active fraud, data breach, ledger imbalance | Page on-call immediately; incident lead; consider kill switches; notify partner bank and regulator as required |
| SEV2 | Vulnerability being exploited at small scale, partner outage affecting payments | Response within 30 min; mitigation the same day |
| SEV3 | Vulnerability with no evidence of exploitation | Fix in the next release (critical CVEs within 72 h) |

**Kill switches (remote config, maker-checker):** disable transfers by rail, disable new beneficiaries,
disable new-device login, force app update, freeze a customer, revoke all sessions.

**Steps:** detect → triage and assign severity → contain → preserve evidence → eradicate → recover → notify
(partner bank, SBP, customers as required; confirm timelines with compliance) → blameless postmortem within 5 working days.

## 13. Phase 2 and Phase 3 security

### 13.1 Phase 2

| Feature | Risk | Controls |
|---|---|---|
| In-app approval (AUTH-9) | Push fatigue (user approves without reading), approving on a stolen unlocked phone | Biometric is required (device PIN is not enough); the approval screen shows the action, amount and payee in plain words; challenge bound to a payload hash; 5 min expiry; "this wasn't me" freezes the account; repeated rejected challenges raise an alert |
| Lost bound device | User locked out, or attacker uses the fallback | Fallback = SMS OTP + selfie match + 24 h reduced limits; agent-assisted recovery through video KYC |
| Card JIT authorisation | Latency-based declines, forged webhook, double holds | mTLS + IP allowlist, idempotent on processor reference, Redis-only reads, separate service, fixed stand-in rules on timeout |
| Virtual card PAN display | PAN exposure through screenshots, logs or our API | Issuer's PCI-compliant secure view only; biometric before display; screenshots blocked; PAN never touches our backend |
| Scheduled and recurring payments | A compromised session sets up silent recurring payments | Creating a schedule needs the same step-up as a payment; each run is still checked against limits and fraud rules; the user is notified on every run |
| Request money / QR | Phishing links and fake QR codes | Links open only inside the app with the requester's verified name; QR CRC and format validation; merchant name from the network, not the QR text, shown before paying |
| Pots, round-ups, accruals | Rounding or job bugs create or lose money | Ledger-only movements, deterministic idempotency keys per job run, nightly balance check |
| Funds and deposits | Mis-selling, wrong unit allocation | Risk profiling before investing, disclosures logged with timestamp, reconciliation with AMC files |
| Video KYC | Deepfakes, replayed video | Vendor liveness on video, random questions or gestures from the agent, recordings stored for audits |
| Chat | Social engineering of agents, malware attachments | Agents can't change limits or payees from chat; attachments are scanned and restricted to images; the customer is verified in-app (not by asking for OTPs) |
| Case management | Analyst abuse | RBAC, every action audited, freezes or unfreezes above a threshold need maker-checker |
| Feature flags | Attacker or mistake turns off security | Maker-checker; security flags (pinning, RASP, limits) are not remotely switchable; every change audited and alerted |

### 13.2 Phase 3

| Feature | Risk | Controls |
|---|---|---|
| Tiered low-KYC accounts | Money mules, abuse of the low-KYC tier | Strict tier limits, velocity rules per CNIC and device, one account per CNIC, monitoring of inflows from many sources |
| Business accounts | Insider fraud, approval bypass | Role-based permissions, approval by a second person above thresholds (a preparer can't approve their own payment), audit per member, KYB re-review yearly |
| Joint and teen accounts | Holder conflict, guardian abuse, child safety | Consent from both holders for closing or changing; guardian controls are visible to the teen; no lending or international payments for minors |
| Multi-currency, FX, remittance | Sanctions breaches, FX rate manipulation, structuring | Sanctions screening of recipients, quotes locked server-side (the client can't send a rate), purpose codes and SBP limits, monitoring for split transactions |
| Risk-based authentication | Model bias or errors, model gets stale | Fail-safe defaults (step-up when unsure), reasons stored per decision, regular model monitoring, a human review queue |
| AI assistant | Prompt injection, data leakage, made-up numbers, unauthorised actions | Read-only tools scoped to the logged-in customer; tool results treated as data, not instructions; numbers in answers must come from tool output; PII masked before sending to the LLM; no money movement from chat (deep link + normal confirmation); vendor with no data retention for training; red-team tests before launch |
| Lending | Identity fraud for loans, unfair practices | Bureau checks with consent, device and behaviour risk score, cooling-off before payout to new devices, SBP fair-treatment rules for collections |
| Broker / stock hand-off | Data over-sharing | Explicit consent; only the minimum KYC fields are shared; clear disclosure that the broker provides the service |
| Kafka and warehouse | Wider data exposure | PII encrypted or tokenised in events, topic-level ACLs, warehouse access through roles with masking views, retention limits |

## 14. Release security checklist

- [ ] No critical or high findings open from SAST, SCA, MobSF or the pentest
- [ ] Pinning keys valid with a backup pin; certificate expiry more than 60 days away
- [ ] RASP enabled in release build; debug flags and logs removed
- [ ] Security test cases (testing.md §6) passed
- [ ] New endpoints have ownership checks, rate limits and audit logging
- [ ] Secrets rotated if anyone with access left the team
- [ ] Threat model updated for new money-moving or auth features
- [ ] Privacy labels / data safety form updated
