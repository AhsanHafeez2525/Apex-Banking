# Backend Test Plan — 12 Notifications: Push, SMS, Inbox, Security Alerts

**Module:** `notifications` (+ `MessagingAdapter`, FCM/APNs via Expo) · **Spec:** [../../backend/12-notifications.md](../../backend/12-notifications.md) · **Master plan:** [../../../testing.md](../../../testing.md)

## 1. Scope and requirement IDs

| Requirement | Covered |
|---|---|
| [NOT-1](../../../requirements.md#18-notifications) | Push for every debit/credit within 10 s of posting + SMS per SBP |
| NOT-2 | Inbox: last 90 days |
| NOT-3 | Security alerts (new device, PIN change, limit change) always sent; cannot be disabled |

Endpoints: `GET /v1/notifications`, `POST /v1/push-tokens`. Consumers of `payment.completed`, `payment.failed`, `ledger.posted` (incoming credits), `device.bound`, `auth.locked`, `card.status_changed`, `statement.ready`, `complaint.created`.

## 2. Test approach

- **Unit:** template renderer (masked amounts/accounts, PKT time), channel policy (security = push + SMS, mandatory), payload builder (no PII in push data).
- **Integration:** Postgres + Redis + BullMQ queues per channel; `MockPushProvider`, `MockMessagingAdapter`; latency measured from posting commit to provider call.
- **API e2e:** inbox pagination, push-token registration, BOLA.
- **Contract:** SMS aggregator sandbox, Expo push sandbox.

## 3. Mocks

`MockPushProvider`: `ok`, `invalidToken` (DeviceNotRegistered), `5xx`, `timeout`. `MockMessagingAdapter`: primary/failover, `fail`, `ok`.

## 4. Test cases

| ID | Scenario | Setup | Steps / input | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-BE-NOT-01 | Debit alert | transfer completes | relay | push + SMS once each; inbox row | I | P0 | TC-NOT-01 |
| TC-BE-NOT-02 | Latency | — | measure | push provider called ≤ 10 s after posting commit (p99 in test < 3 s) | I | P0 | TC-NOT-01 |
| TC-BE-NOT-03 | Incoming credit | partner webhook credit posted | relay | credit push + SMS | I | P0 | — |
| TC-BE-NOT-04 | Failed / pending transfer | failed / pending | — | correct wording; pending never says failed | U | P0 | — |
| TC-BE-NOT-05 | Push failure retry | `5xx` ×2 then ok | — | retried with backoff; delivered once; SMS still sent | I | P1 | TC-NOT-02 |
| TC-BE-NOT-06 | Invalid push token | `invalidToken` | — | `push_tokens` row disabled; not retried | I | P1 | — |
| TC-BE-NOT-07 | SMS failover | primary `fail` | — | failover provider used | I | P1 | — |
| TC-BE-NOT-08 | DLQ | all fail | — | DLQ entry + alert; failure logged without PII | I | P1 | — |
| TC-BE-NOT-09 | Duplicate event | same event twice | — | one push, one SMS, one inbox row | I | P0 | TC-RES-05 |
| TC-BE-NOT-10 | Security alert new device | `device.bound` (new device) | — | push to **old** device + SMS; inbox; type `security` | I | P0 | TC-NOT-03 |
| TC-BE-NOT-11 | PIN change alert | PIN changed | — | sent | A | P0 | TC-NOT-03 |
| TC-BE-NOT-12 | Limit change alert | card/transfer limit change | — | sent | I | P0 | TC-NOT-03 |
| TC-BE-NOT-13 | Security cannot be disabled | preference off attempt (Phase 1 has no prefs; API rejects any) | PATCH prefs / mute | `400` / still delivered | A | P0 | TC-NOT-03 |
| TC-BE-NOT-14 | Push payload privacy | — | inspect payload | no full account, CNIC, OTP; amount allowed per spec only in body text masked; deep-link id only in data | U | P0 | — |
| TC-BE-NOT-15 | SMS content | — | render | masked account `****4829`, amount, PKT time, ref; < 160 chars GSM or segmented | U | P0 | — |
| TC-BE-NOT-16 | Inbox list | 120 notifications over 100 days | GET | only last 90 days; cursor pagination | A | P0 | — |
| TC-BE-NOT-17 | Retention job | rows > 90 days | run cleanup | deleted (batch), others untouched | I | P1 | — |
| TC-BE-NOT-18 | Inbox BOLA | B token | GET with A's ids / mark read | `404` | A | P0 | TC-SEC-01 |
| TC-BE-NOT-19 | Mark read | — | PATCH read | `readAt` set; idempotent | A | P2 | — |
| TC-BE-NOT-20 | Register push token | — | `POST /push-tokens {token, platform}` | upsert per device; old token for same device replaced | A | P0 | — |
| TC-BE-NOT-21 | Push token for revoked device | device revoked | — | tokens disabled; no pushes | I | P0 | — |
| TC-BE-NOT-22 | Token validation | garbage token, 10 KB string | POST | `400` | A | P1 | TC-SEC-10 |
| TC-BE-NOT-23 | OTP priority over alerts | backlog of alerts | OTP send | OTP first | I | P1 | — |
| TC-BE-NOT-24 | Auth failure | no token | endpoints | `401` | A | P0 | — |
| TC-BE-NOT-25 | Log masking | all flows | grep | phone masked; no OTP; no push tokens | I | P0 | TC-SEC-09 |
| TC-BE-NOT-26 | Contract | sandboxes | send push/SMS | accepted | C | P1 | — |

## 5. Example integration test

```ts
it('sends push and SMS within 10 s of posting, exactly once on duplicate events', async () => {
  const s = await startStack();
  const c = await s.seed.customerWithBalance('10000.00', { pushToken: true });
  const t0 = Date.now();
  const p = await s.seed.completedTransfer(c, '500.00');
  await s.outbox.relayOnce(); await s.outbox.relayOnce(); // second run re-delivers
  await s.workers.drain('push'); await s.workers.drain('sms');
  expect(s.mocks.push.sent).toHaveLength(1);
  expect(s.mocks.sms.sentTo(c.phone)).toHaveLength(1);
  expect(s.mocks.push.sent[0].at - t0).toBeLessThan(10_000);
  expect(JSON.stringify(s.mocks.push.sent[0])).not.toMatch(c.fullIban);
});
```

## 6. Exit criteria

P0 green; `notifications` coverage ≥ **80%**; NOT-1 latency SLO alert configured.
