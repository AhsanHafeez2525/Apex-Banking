# Frontend test plan — 12 Notifications: push, inbox, security alerts

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [NOT-1, NOT-2, NOT-3](../../../requirements.md#18-notifications) |
| Feature spec | [../../frontend/12-notifications.md](../../frontend/12-notifications.md) |
| Master test plan | [../../../testing.md §5.8](../../../testing.md#58-insights-notifications-support) (TC-NOT-01…03, TC-SEC-15) |
| Design issues covered | [DI-10, DI-21, DI-22](../../design-issues.md) |

In scope: push permission prompt, push token registration (`POST /v1/push-tokens`), foreground/background/killed push handling and deep links, inbox (last 90 days, missing in design, DI-22), unread badge on home bell, notification settings showing security alerts as mandatory.

Code under test:
- `src/apps/mobile/src/app/notifications/index.tsx`, `settings/notifications.tsx`
- `src/apps/mobile/src/features/notifications/api/`, `hooks/usePushRegistration.ts`, `hooks/useNotificationRouter.ts`
- `src/apps/mobile/src/lib/deep-links.ts` (allowlist)

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | Deep-link allowlist, push payload → route mapper, relative time format |
| Component | RNTL + MSW; `expo-notifications` mocked | Inbox, badge, settings |
| E2E | Maestro `tests/e2e/notifications.yaml`; push sent with `xcrun simctl push` / `adb` | Tap push opens right screen |
| Accessibility | VoiceOver/TalkBack | Inbox rows readable; unread state announced |

## 3. Test data and mocks

| Endpoint | Mocks |
|---|---|
| `POST /v1/push-tokens` | `204` · `400` |
| `GET /v1/notifications?cursor=` | 45 items (types: `transaction.debit`, `transaction.credit`, `security.new_device`, `security.pin_changed`, `card.frozen`, `statement.ready`, `complaint.updated`), unread flags; empty |
| `POST /v1/notifications/read` | `204` (mark read) |
| Push payloads | `{ type, entityId }` only — no amounts/PII in payload; malformed payload; unknown type |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-NOT-01 | Permission pre-prompt | After first login | Home | In-app explanation before OS prompt; denial does not block app | C | P1 | — |
| TC-FE-NOT-02 | Token registration | Granted | Login | `POST /v1/push-tokens` with Expo/FCM/APNs token + deviceId | C | P0 | NOT-1 |
| TC-FE-NOT-03 | Token refresh | Token rotates | Event | Re-registers | U | P2 | — |
| TC-FE-NOT-04 | Logout unregisters | — | Logout | Token deleted server-side call | C | P1 | — |
| TC-FE-NOT-05 | Foreground push | App open | Receive debit push | In-app banner; balance and history queries invalidated | C | P0 | TC-NOT-01 |
| TC-FE-NOT-06 | Background tap | Background | Tap push | Opens transaction detail after unlock | E | P0 | TC-NOT-01 |
| TC-FE-NOT-07 | Killed-state tap | Killed | Tap push | Cold start → unlock → target screen | E | P0 | — |
| TC-FE-NOT-08 | Locked session | Session timed out | Tap push | Unlock required before any content | E | P0 | TC-SEC-15 |
| TC-FE-NOT-09 | Unknown type | — | Receive | Opens inbox; no crash | U/C | P2 | — |
| TC-FE-NOT-10 | Malformed / foreign deep link | — | Open `app://approve/x`, external host | Rejected by allowlist; no action | U/E | P0 | TC-SEC-15 |
| TC-FE-NOT-11 | Inbox list | 45 items | Open inbox from bell (DI-10) | Grouped by day, cursor paginated, newest first | C | P0 | NOT-2 |
| TC-FE-NOT-12 | 90-day window | — | Scroll to end | Ends with "Showing last 90 days" | C | P1 | NOT-2 |
| TC-FE-NOT-13 | Unread badge | 3 unread | Home | Badge "3"; open inbox → marked read → badge clears | C | P1 | — |
| TC-FE-NOT-14 | Empty inbox | none | Open | Empty state | C | P2 | — |
| TC-FE-NOT-15 | Inbox error | 500 | Open | Retry | C | P2 | — |
| TC-FE-NOT-16 | Security alert styling | security types | Inbox | Distinct icon + "Security" label; tap shows "Wasn't you? Call us / freeze card" | C | P1 | NOT-3 |
| TC-FE-NOT-17 | Security alerts not disableable | — | Settings → Notifications | Security & transaction alerts shown "Always on" with locked switch (DI-21) | C | P0 | TC-NOT-03 |
| TC-FE-NOT-18 | OS notifications off | Denied | Settings screen | Explains SMS still sent; link to OS settings | C | P2 | — |
| TC-FE-NOT-19 | Push payload has no PII | Real push | Inspect | Payload carries only `type` + `entityId`; visible text never contains account numbers, CNIC, OTP or tokens | E | P0 | TC-SEC-09 |
| TC-FE-NOT-20 | Screen reader | VoiceOver | Inbox | Row label "Unread, Debit Rs 18,450, LESCO, 2 hours ago" | A11y | P1 | — |
| TC-FE-NOT-21 | Dynamic type | 200% | Inbox | No clipping | A11y | P2 | — |
| TC-FE-NOT-22 | Full flow | Mock + simctl push | Maestro | Push → detail | E | P0 | TC-NOT-01 |

## 5. Example tests

```ts
// src/apps/mobile/src/lib/deep-links.test.ts
import { resolveDeepLink } from './deep-links';
it.each(['app://approve/123', 'https://evil.example/transfer', 'app://transfer?amount=5000&auto=1'])(
  'does not trigger an action for %s', (url) => {
    expect(resolveDeepLink(url).action).toBeUndefined();
  });
it('maps a transaction push to the detail route', () => {
  expect(resolveDeepLink('app://transactions/0193f3').route).toBe('/transactions/0193f3');
});
```

```yaml
# tests/e2e/notifications.yaml
appId: pk.example.bank
---
- runFlow: login.yaml
- pressKey: home
- runScript: { file: send-push.js, env: { TYPE: "transaction.debit", ID: "0193f3" } }
- tapOn: "Rs 5,000.00 sent"
- tapOn: "Use PIN"
- inputText: "482915"
- assertVisible: "Transaction details"
```

## 6. Exit criteria

- All P0 pass; deep-link allowlist 100% covered.
- Coverage ≥ 70% `src/features/notifications`.
