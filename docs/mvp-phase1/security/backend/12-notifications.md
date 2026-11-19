# Backend Security — 12 Notifications: Push, SMS & Inbox

**Features:** NOT-1…NOT-3 · **Module:** `notifications` (+ `integrations/{sms,fcm,apns}`) · **Phase:** 1 (P0)
**Related:** [security.md](../../../security.md) · [backend spec](../../backend/12-notifications.md) · [integrations.md §2.7](../../../integrations.md) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `GET /v1/notifications`, `POST /v1/push-tokens`, mark-read `POST /v1/notifications/{id}/read` · `POST /v1/notifications/read-all`, `GET /v1/notifications/unread-count`, `DELETE /v1/push-tokens/current`. Consumers: `payment.*`, `ledger.posted`, `device.*`, `auth.*`, `card.*`, `statement.ready`, `kyc.*`.

| Data | Class |
|---|---|
| Push token (FCM/APNs) | Sensitive identifier |
| Notification text (amount, masked counterparty) | Financial / PII |
| Phone number for SMS | PII |
| FCM service account, APNs key, SMS API key | Secret |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Info disclosure | Sensitive data on lock screen | Full account, balance, OTP in push body | T3, T10 | API3 |
| Spoofing | Push token hijack | Register own token on victim customer | T1 | API1, API2 |
| Info disclosure | BOLA on inbox | Read another customer's notifications | T7 | API1 |
| Repudiation / Tampering | User disables security alerts | Toggle off new-device alerts | T1 | API5 |
| DoS | Notification bombing / SMS cost | Triggering many alerts | T12 | API4 |
| Info disclosure | Phishing-like SMS content | Links in SMS | T2 | — |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | Content policy | Push/SMS contain amount + masked counterparty (`•••• 6543`) + time; never OTP in push, never full account/CNIC/balance; **no links in SMS** | V8.3 |
| C2 | Push token binding | `POST /push-tokens` bound to current `deviceId` from JWT; one token per device; on device revoke → token deleted | V4.x |
| C3 | BOLA | Inbox `WHERE customer_id = :me`; 90-day window | V4.2.1 |
| C4 | Mandatory security alerts | New device, PIN change, limit change, beneficiary added, card lost: no preference flag exists to disable them (server ignores) | — |
| C5 | Delivery | BullMQ queue per channel, retries with backoff, DLQ; OTP SMS priority; push within 10 s of posting (SLO) | V10.x |
| C6 | Idempotent consumers | `UNIQUE (event_id, channel)` → no duplicate alerts on redelivery | — |
| C7 | Rate limits / dedupe | Collapse key for repeated same-type alerts; SMS cost cap alert per customer/day | V11.1 |
| C8 | Secrets | FCM/APNs/SMS keys in Secrets Manager, rotated, least-privilege service accounts | V14.x |
| C9 | Retention | Delete inbox rows > 90 days (job) | V8.3 |
| C10 | Logging | Mask phone and push tokens (first 6 chars); never log message bodies with amounts at info level | V7.1 |
| C11 | Audit | Security alert deliveries recorded (`notification.security_sent`) | V7.2 |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-NOT-01 | Inbox BOLA | A reads B's notification ID | 404 | P0 | TC-SEC-01 |
| TC-SEC-BE-NOT-02 | Push payload content | Capture FCM/APNs mock payloads for all templates | No OTP, full account, CNIC, balance | P0 | TC-SEC-21 |
| TC-SEC-BE-NOT-03 | SMS content | Inspect SMS templates | No links; masked data | P0 | — |
| TC-SEC-BE-NOT-04 | Token hijack | Register token with JWT of A but `deviceId` of B in body | Unknown field 400 / bound to A's device only | P0 | TC-SEC-11 |
| TC-SEC-BE-NOT-05 | Revoked device | Revoke device, trigger alert | No push to revoked token | P0 | — |
| TC-SEC-BE-NOT-06 | Disable security alert | Try to set preference off for `device.bound` | 400 / ignored; alert still sent | P0 | TC-NOT-03 |
| TC-SEC-BE-NOT-07 | Redelivery | Deliver `payment.completed` 3× | One push, one SMS | P0 | TC-RES-05 |
| TC-SEC-BE-NOT-08 | Push failure | FCM error | Retried; SMS still sent; logged | P1 | TC-NOT-02 |
| TC-SEC-BE-NOT-09 | Latency | Complete transfer, measure push | ≤ 10 s | P0 | TC-NOT-01 |
| TC-SEC-BE-NOT-10 | Retention | Seed 91-day-old notification, run job | Deleted | P2 | — |
| TC-SEC-BE-NOT-11 | Secrets | grep repo/images for FCM key | None (gitleaks, Trivy) | P0 | TC-SEC-19 |
| TC-SEC-BE-NOT-12 | Logs | grep logs for phone, tokens | Masked | P0 | TC-SEC-09 |

## 5. Monitoring & detection

- Alerts: push p95 latency > 10 s, DLQ size > 0 for security alerts, SMS provider failover events, SMS spend anomaly.

## 6. Release checklist

- [ ] All templates reviewed for data minimisation (compliance sign-off for SBP SMS rules)
- [ ] Mandatory security alert types hard-coded server-side
- [ ] Inbox retention job scheduled
