# Backend 12 — Notifications (push, SMS, inbox, security alerts)

**Phase:** 1 (P0) · **Requirements:** NOT-1, NOT-2, NOT-3 (and ONB-6, CRD-2 confirmations) · **Module:** `notifications`
**Related:** [../frontend/12-notifications.md](../frontend/12-notifications.md) · [../design-issues.md](../design-issues.md) (DI-10, DI-21, DI-22) · [../../integrations.md §2.7](../../integrations.md#27-messagingadapter)

---

## 1. What

The `notifications` module turns domain events into customer messages:

- **Transaction alerts (NOT-1):** push for every debit/credit within 10 s of posting, plus SMS per SBP rules (open question E3: partner may send SMS instead).
- **Inbox (NOT-2):** the last 90 days of notifications, readable in the app (the bell entry point missing in the design — DI-10).
- **Security alerts (NOT-3):** new device, PIN change, card control change, login lockout, limit change. Always sent on push **and** SMS; cannot be disabled (DI-21: the "Push & SMS always on" row in Profile is informational, not a switch).
- **Push token registration** for FCM/APNs via expo-notifications.
- **OTP SMS** are sent by the auth/onboarding modules through the same `MessagingAdapter` on a separate high-priority queue.

Push payloads carry only a title, generic body and a deep-link id; amounts are allowed in transaction alerts (SBP practice) but never account numbers, CNIC or OTPs (rule 7).

## 2. Use cases

| # | Scenario | Result |
|---|---|---|
| UC-1 | Transfer completed | Push "Rs 5,000 sent to Muhammad U." + SMS within 10 s; inbox row |
| UC-2 | Incoming Raast credit | Push + SMS + inbox |
| UC-3 | New device bound | Security push to old device (if reachable) + SMS to registered number |
| UC-4 | FCM returns error | Retry with backoff; SMS still sent; failure logged (TC-NOT-02) |
| UC-5 | User opens inbox | Cursor list, newest first, 90 days |
| UC-6 | User tries to disable security alerts | Not possible (no such preference) |
| UC-7 | Statement ready / KYC approved / card frozen | Informational push + inbox |
| UC-8 | Token rotated / app reinstalled | New token replaces old for the device |

## 3. Life cycle

### 3.1 Notification state machine (per channel delivery)

```
queued ──send──▶ sent ──provider receipt──▶ delivered
   │               └──── provider error ──▶ retrying ──(max)──▶ failed
   └── suppressed (no token / quiet rule — never for security or transaction SMS)
```

Inbox row lifecycle: `created → read` (read_at set) → deleted by retention job after 90 days.

### 3.2 Sequence — transaction alert

```
payments/ledger ── outbox: payment.completed / ledger.posted ──▶ NotificationsConsumer
   1. dedupe on event_id (notifications_processed_events)
   2. render template (type, locale, params) — masked counterparty
   3. BEGIN insert notifications (inbox) + notification_deliveries (push, sms) COMMIT
   4. enqueue BullMQ: queue "push" (priority 2), queue "sms-alert" (priority 3)
PushProcessor ── Expo/FCM/APNs ──▶ device        SmsProcessor ── MessagingAdapter (primary → fallback)
   update delivery status; metrics latency = sent_at − event.occurred_at (SLO p95 < 10 s)
```

Queues: `sms-otp` (priority 1, separate worker concurrency, never starved), `push`, `sms-alert`. Dead-letter queue per channel after 5 attempts (backoff 2 s, 5 s, 15 s, 60 s, 300 s).

## 4. UI contract

| UI | API |
|---|---|
| Bell with unread badge on Home | `GET /v1/notifications/unread-count` |
| Inbox list grouped by day, categories (transaction, security, info) | `GET /v1/notifications?cursor=&limit=30` |
| Tap → deep link (`transaction/{id}`, `card/{id}`, `statement/{id}`) | `deepLink` field (allow-listed routes) |
| Mark read / mark all read | `POST /v1/notifications/{id}/read`, `POST /v1/notifications/read-all` |
| Notification settings: security & transaction alerts shown as "Always on" | `GET /v1/notification-settings` (read-only in Phase 1) |
| Permission prompt after login, token registration | `POST /v1/push-tokens` |

## 5. API

| Method | Path | Notes |
|---|---|---|
| POST | `/v1/push-tokens` | `{ token, provider: "expo"\|"fcm"\|"apns", platform, appVersion }`; upsert per device |
| DELETE | `/v1/push-tokens/current` | On logout |
| GET | `/v1/notifications` | Cursor pagination, 30 per page, max 90 days |
| GET | `/v1/notifications/unread-count` | Cached 30 s |
| POST | `/v1/notifications/{id}/read` · `/v1/notifications/read-all` | Idempotent |
| GET | `/v1/notification-settings` | `{ transactionAlerts: { push: true, sms: true, mandatory: true }, securityAlerts: {…, mandatory: true}, marketing: false }` |

```ts
class RegisterPushTokenDto {
  @IsString() @Length(10, 512) token: string;
  @IsIn(['expo', 'fcm', 'apns']) provider: string;
  @IsIn(['ios', 'android']) platform: string;
  @Matches(/^\d+\.\d+\.\d+$/) appVersion: string;
}
```

Inbox item:

```json
{
  "id": "0193fa…",
  "type": "transfer_sent",
  "category": "transaction",
  "title": "Money sent",
  "body": "Rs 5,000.00 sent to Muhammad U. via Raast",
  "deepLink": "app://transactions/0193f3…",
  "readAt": null,
  "createdAt": "2026-11-17T10:15:04Z"
}
```

Errors: `400 VALIDATION_FAILED`, `404 NOT_FOUND` (not owned), `429 RATE_LIMITED` (token registration 10/h/device).

## 6. Data model

```sql
CREATE TABLE push_tokens (
  id uuid PRIMARY KEY, customer_id uuid NOT NULL, device_id uuid NOT NULL UNIQUE,
  provider text NOT NULL, token_enc bytea NOT NULL, platform text NOT NULL, app_version text NOT NULL,
  status text NOT NULL CHECK (status IN ('active','invalid')),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE notifications (
  id uuid PRIMARY KEY, customer_id uuid NOT NULL,
  type text NOT NULL, category text NOT NULL CHECK (category IN ('transaction','security','info')),
  title text NOT NULL, body text NOT NULL, deep_link text,
  source_event_id uuid NOT NULL UNIQUE,      -- idempotency per event
  read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_customer_time_idx ON notifications (customer_id, created_at DESC);
CREATE INDEX notifications_unread_idx ON notifications (customer_id) WHERE read_at IS NULL;

CREATE TABLE notification_deliveries (
  id uuid PRIMARY KEY, notification_id uuid NOT NULL REFERENCES notifications(id),
  channel text NOT NULL CHECK (channel IN ('push','sms')),
  status text NOT NULL CHECK (status IN ('queued','sent','delivered','retrying','failed','suppressed')),
  provider text, provider_ref text, attempts int NOT NULL DEFAULT 0, last_error text,
  queued_at timestamptz NOT NULL DEFAULT now(), sent_at timestamptz, delivered_at timestamptz,
  UNIQUE (notification_id, channel)
);
```

- Phone number for SMS is fetched at send time from `AccountsService.getContact(customerId)` (decrypted in memory only); never stored in delivery rows.
- Retention: job deletes `notifications` older than 90 days (database.md §11); deliveries cascade. Security alert records are also written to `audit_logs`, which is kept for the regulatory period.
- Templates live in code (`templates/en.ts`, `templates/ur.ts`), versioned; SMS templates registered with the aggregator where required.

**Redis:** `notif:unread:{customerId}` (30 s), BullMQ queues `push`, `sms-alert`, `sms-otp`, `rl:pushtoken:{deviceId}`.

## 7. Module internals

```
modules/notifications/
  notifications.module.ts  notifications.controller.ts  push-tokens.controller.ts
  notifications.service.ts  template.renderer.ts  dispatch.service.ts
  notifications.repository.ts  push-tokens.repository.ts
  consumers/ payment-events.consumer.ts  ledger-posted.consumer.ts  security-events.consumer.ts
             kyc-events.consumer.ts  card-events.consumer.ts  statement-events.consumer.ts
  jobs/ push.processor.ts  sms-alert.processor.ts  retention.processor.ts
  templates/ en.ts ur.ts
integrations/sms/   messaging.adapter.ts  local-aggregator.adapter.ts  twilio.adapter.ts  messaging.mock.ts
integrations/push/  push.adapter.ts  expo-push.adapter.ts  push.mock.ts
```

- `MessagingAdapter.sendSms({ to, templateId, params })` with provider failover (primary aggregator → secondary). The mock records messages in memory for tests and exposes them on a test-only endpoint in local env.
- Invalid token responses (`DeviceNotRegistered`) mark `push_tokens.status = invalid`.
- Event → template mapping table in `dispatch.service.ts`; security types (`device.bound`, `auth.locked`, `pin.changed`, `card.controls_changed`, `limit.changed`) are flagged `mandatory: true` → always push + SMS.

## 8. Failure handling

| Failure | Behaviour |
|---|---|
| Push provider error | Retry with backoff; SMS unaffected (TC-NOT-02) |
| SMS primary down | Failover to secondary; alert if both fail |
| Event redelivered | `source_event_id` UNIQUE → no duplicate inbox row or SMS |
| Redis down | Consumer cannot enqueue → tx rolled back → event retried by relay |
| No push token | Push `suppressed`; SMS still sent for transaction/security |

## 9. Observability & audit

Metrics: `notif_latency_seconds{channel,type}` (alert if p95 > 10 s), `notif_delivery_total{channel,status}`, `sms_provider_failover_total`, queue depth. Logs: notification id, type, channel; never body for security messages, never phone numbers. Audit: security alert sent (type, channels).

## 10. Acceptance checklist

- [ ] Push within 10 s and SMS on transfer (TC-NOT-01)
- [ ] Push failure retried, SMS sent (TC-NOT-02)
- [ ] PIN change alert cannot be disabled (TC-NOT-03)
- [ ] Inbox 90 days, cursor pagination, BOLA 404 (TC-SEC-01)
- [ ] No PII/OTP in logs or push payload (TC-SEC-09)

## 11. Open questions

- E3: does the partner send transaction SMS, or do we?
- SMS aggregator choice and template approval lead time (PTA rules).
- Urdu templates at launch (Q5).
