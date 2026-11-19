# 12 · Notifications (Push, Inbox, Security Alerts) — Frontend

**Status:** Draft · **Phase:** 1 (P0) · **Requirements:** NOT-1, NOT-2, NOT-3 · **App:** `src/apps/mobile`
**Related:** [requirements.md §1.8](../../requirements.md#18-notifications) · [api.md §6](../../api.md#insights-notifications-support) ·
[design-issues.md](../design-issues.md) (DI-10, DI-22) · Backend: [../backend/12-notifications.md](../backend/12-notifications.md)

---

## 1. What

- **Push notifications** for every debit and credit (within 10 s of posting, NOT-1), payment status updates (pending → completed/failed),
  statement ready, card status changes, KYC result, complaint updates.
- **Notification inbox** in the app with the last **90 days** (NOT-2).
- **Security alerts** (new device, PIN change, limit change, login lockout) are always sent and **cannot be disabled** (NOT-3).
- SMS alerts are sent by the backend; the app has no SMS UI beyond explaining that SMS is always on.

The design has **no inbox screen and no bell entry point** (DI-10, DI-22); this spec defines them in the existing design language.

## 2. Use cases

| # | Scenario | Result |
|---|---|---|
| UC-1 | Salary credit posted | Push "Rs 350,000.00 received from Systems Ltd" → tap opens transaction detail |
| UC-2 | Pending Raast transfer completes | Push → tap opens `transfer/result/{id}` with final status |
| UC-3 | Open inbox | List grouped by day, unread dots, newest first, 90 days |
| UC-4 | PIN changed | Security alert in inbox + push; no toggle to disable it |
| UC-5 | User denied push permission | In-app banner "Turn on notifications to get instant alerts"; SMS still sent |
| UC-6 | Logged-out / locked app receives push | Push shows generic text only; tap → login → then deep link |
| UC-7 | Device token rotated | App re-registers token |

## 3. Life cycle

### 3.1 Push registration

```
after successful login (device bound)
  → Notifications.getPermissionsAsync()
      not determined → show pre-permission explainer screen once (after first login, not at splash)
      granted → getDevicePushTokenAsync() (FCM/APNs native token) or getExpoPushTokenAsync() (decide FQ-12-1)
  → POST /v1/push-tokens { token, platform, deviceId }
on token change listener → POST again
on logout → `DELETE /v1/push-tokens/current` (device revoke also unbinds it server-side)
```

### 3.2 Receiving

- Foreground: `setNotificationHandler` shows banner (iOS) and invalidates related queries (`accounts`, `transactions`, `transfers/{id}`,
  `notifications`). No sound for low-priority types.
- Background/tap: `addNotificationResponseReceivedListener` → parse `data.deepLink` (allow-listed routes only) → if session locked,
  store pending link in memory → after unlock navigate.
- Push payload content: **no full account numbers, CNIC, OTP or balances** in title/body (security.md §7, rule 7). Amount + masked counterparty
  allowed per SBP alert practice; confirm text policy with compliance (FQ-12-2). Lock-screen visibility on Android set to `private` for
  money alerts.

### 3.3 Inbox

- Cursor-paginated `GET /v1/notifications?limit=30&cursor=` → `useInfiniteQuery`.
- Mark read: on open of an item (`POST /v1/notifications/{id}/read`) and "Mark all as read" (`POST /v1/notifications/read-all`); both idempotent.
- Badge count: `GET /v1/notifications/unread-count` (server-cached 30 s; does not extend the session); shown on the bell and app icon badge (`setBadgeCountAsync`).

## 4. UI

### 4.1 Routes

| Route | Screen | Design ref |
|---|---|---|
| `notifications/index.tsx` | Inbox | not designed (DI-22) |
| `notifications/permission.tsx` | Pre-permission explainer | not designed |
| `settings/notifications.tsx` | Notification settings (Phase 1: info only) | Screen 42 row "Real-time Push & SMS — always on" |

Entry point: **bell icon** (Lucide `bell`) in Home header (top-right, 44×44 target, badge with unread count, label
"Notifications, 3 unread") — DI-10.

### 4.2 Inbox

- Large title "Notifications"; action "Mark all as read".
- Sections: Today, Yesterday, date (e.g. "12 Nov 2026").
- Row: type icon in tinted circle (credit = arrow-down-left success, debit = arrow-up-right, security = shield-alert danger,
  card = credit-card, statement = file-text, complaint = message-square), title (bold if unread), body (2 lines), time, unread dot
  (dot + `accessibilityState` "unread", not colour only).
- Security alerts pinned with label "Security".
- Tap → deep link destination; if the target is gone (e.g., statement expired) show the notification body in a detail sheet.
- Footer: "Notifications older than 90 days are removed."
- Empty: "No notifications yet. We'll let you know about payments and security here."

### 4.3 Pre-permission explainer

- Illustration (Lucide `bell-ring` large), title "Get instant alerts", body "We'll tell you the moment money moves in or out of your
  account, and about any security change.", buttons "Turn on notifications" → OS prompt, "Not now".
- If denied: Settings screen shows "Notifications are off" + "Open settings" (`Linking.openSettings()`).

### 4.4 Notification settings (Phase 1)

- Rows (info only, no switches in Phase 1 — configurable alerts are Phase 2 NOT-4):
  - "Transaction alerts — Push and SMS · Always on"
  - "Security alerts — Push, SMS · Always on. Required to keep your account safe." (NOT-3)
  - Push permission status row.
- Copy must not claim "Mandatory SBP 10s rule" as in screen 42 (DI-21); use neutral wording.

### 4.5 States & a11y

- Loading skeleton rows; pull-to-refresh; error with retry.
- Dynamic Type: rows grow; body text not truncated below 2 lines at large sizes → allow 4.
- New items while open: "New notifications" pill at top (avoid jumping list).

## 5. API integration

| Call | Hook |
|---|---|
| `POST /v1/push-tokens` | `useRegisterPushToken()` |
| `GET /v1/notifications?cursor=&limit=30` | `useNotifications()` (infinite) |
| `POST /v1/notifications/{id}/read` / `POST /v1/notifications/read-all` | `useMarkRead()`, `useMarkAllRead()` |
| `GET /v1/notifications/unread-count` | `useUnreadCount()` (refetch on focus + on push received) |
| `GET /v1/notification-settings` | `useNotificationSettings()`: read-only in Phase 1; security and transaction alerts shown "Always on" (NOT-3) |
| `DELETE /v1/push-tokens/current` | called by logout (feature 04) |

Push data contract (from backend):
```json
{ "notificationId": "0193…", "type": "transaction.credit",
  "deepLink": "app://transactions/0193…", "entityId": "0193…" }
```

List item:
```json
{ "id": "0193…", "type": "security.pin_changed", "category": "security",
  "title": "Your PIN was changed", "body": "If this wasn't you, call us now on 111-000-000.",
  "deepLink": "app://settings/security", "readAt": null, "createdAt": "2026-11-19T08:01:00Z" }
```

Deep-link allow-list (`src/lib/linking.ts`): `transactions/:id`, `transfer/result/:id`, `bills/result/:id`, `statements/:id`, `cards`,
`support/complaints/:id`, `settings/security`, `notifications`. Anything else → open inbox. Deep links never perform actions
(TC-SEC-15).

Query keys: `['notifications']`; invalidated on push received, mark read.

## 6. Code structure

```
src/apps/mobile/src/
  app/notifications/{index,permission}.tsx
  app/settings/notifications.tsx
  features/notifications/
    api/queries.ts mutations.ts
    components/NotificationRow.tsx NotificationIcon.tsx BellButton.tsx PermissionExplainer.tsx
    hooks/usePushRegistration.ts usePushHandlers.ts useUnreadCount.ts
    deep-links.ts      # parse + allow-list
    types.ts
  lib/notifications.ts  # setNotificationHandler, Android channels: "transactions" (high), "security" (high), "general" (default)
```

## 7. Edge cases

- Push arrives during PIN lock → navigate after unlock only.
- Push for another (old) device after device change → backend should not send; app ignores pushes whose `deviceId` mismatches if included.
- Duplicate pushes (retry) → dedupe by `notificationId`.
- Token registration fails → retry on next app start; not blocking.
- Huge unread count → badge "99+".

## 8. Acceptance checklist

- [ ] Bell with unread badge on Home (DI-10).
- [ ] Inbox shows 90 days, paginated, grouped (NOT-2).
- [ ] Tap on push opens correct, allow-listed screen after auth.
- [ ] Security alerts can't be disabled and are shown as always on (NOT-3, TC-NOT-03).
- [ ] No PII/secrets in push payload or local logs (TC-SEC-09).
- [ ] Transaction push visible within 10 s in e2e on staging (TC-NOT-01).

## 9. Open questions

| # | Question | Owner |
|---|---|---|
| FQ-12-1 | Native FCM/APNs tokens vs Expo push service (data residency) | Engineering / Compliance |
| FQ-12-2 | Allowed content in push text (amount, masked counterparty, balance?) | Compliance |
| FQ-12-3 | ~~Mark-read endpoints~~ Resolved: `POST /v1/notifications/{id}/read`, `/read-all` (backend/12, api.md §6a). | — |
