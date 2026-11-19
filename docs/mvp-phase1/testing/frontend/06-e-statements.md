# Frontend test plan — 06 e-Statements

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [ACC-5](../../../requirements.md#13-accounts) |
| Feature spec | [../../frontend/06-e-statements.md](../../frontend/06-e-statements.md) |
| Master test plan | [../../../testing.md §5.3](../../../testing.md#53-accounts--statements) (TC-ACC-05, TC-ACC-06) |
| Design issues covered | [DI-13, DI-22](../../design-issues.md) |

In scope: statements screen (missing in design, DI-22), month picker (last 24 months), async generation state, push "statement ready", PDF viewer, share, expired link handling.

Code under test:
- `src/apps/mobile/src/app/statements/index.tsx`, `statements/[id].tsx`
- `src/apps/mobile/src/features/statements/api/` (`useRequestStatement`, `useStatement` polling)
- `src/apps/mobile/src/features/statements/components/MonthPicker.tsx`, `StatementViewer.tsx` (react-native-pdf)

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | `last24Months(now)` in Asia/Karachi, month key format `YYYY-MM` |
| Component | RNTL + MSW | Request, generating, ready, failed states |
| E2E | Maestro `tests/e2e/statement.yaml` | Request → push → open PDF |
| Accessibility | VoiceOver/TalkBack | Month list, state announcements |

## 3. Test data and mocks

| Endpoint | Mocks |
|---|---|
| `POST /v1/accounts/{id}/statements` | `202 { statementId, status: "queued" }` (Idempotency-Key header) · `400 VALIDATION_FAILED` (month out of range) · `429 RATE_LIMITED` |
| `GET /v1/statements/{id}` | `queued` → `generating` → `ready { downloadUrl, expiresAt (+5 min) }` · `failed` · `404` |
| PDF URL | 200 PDF fixture; 403 after expiry |
| Push | `{ type: "statement.ready", statementId }` |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-STM-01 | Entry points | — | History "Download e-statement", Profile → Statements | Both open statements screen | C | P1 | — |
| TC-FE-STM-02 | Month list | now = 2026-11-19 | Open picker | Exactly 24 months (Dec 2024 … Nov 2026, current month marked "so far") | U/C | P0 | ACC-5 |
| TC-FE-STM-03 | Older month not offered | — | Picker | No month before 24-month window | U | P1 | — |
| TC-FE-STM-04 | Request sends key | — | Choose Oct 2026, Request | `{ month: "2026-10" }` + `Idempotency-Key` header | C | P0 | — |
| TC-FE-STM-05 | Double tap | — | Tap twice | One request (same key) | C | P0 | — |
| TC-FE-STM-06 | Generating state | queued | After request | "Preparing your statement… we'll notify you" (DI-13); user can leave the screen | C | P0 | TC-ACC-05 |
| TC-FE-STM-07 | Polling stops | ready | Poll | Polling stops on `ready`/`failed`; backoff capped | U/C | P1 | — |
| TC-FE-STM-08 | Push opens statement | App in background | Tap push | Opens statement detail; fetches fresh URL | E | P0 | TC-ACC-05 |
| TC-FE-STM-09 | View PDF | ready | Tap View | PDF renders in-app viewer | C/E | P0 | — |
| TC-FE-STM-10 | Expired URL | expiresAt passed | Tap View | App re-fetches `/v1/statements/{id}` for a new URL; never caches URL in storage | C | P0 | TC-ACC-06 |
| TC-FE-STM-11 | Share | ready | Share | System share sheet with PDF file; temp file deleted after share | E | P1 | — |
| TC-FE-STM-12 | Failed generation | failed | — | "Couldn't create statement" + retry | C | P1 | — |
| TC-FE-STM-13 | Validation error | 400 | Request | Message "Choose a month within the last 24 months" | C | P2 | — |
| TC-FE-STM-14 | Rate limited | 429 Retry-After 60 | Request | "Try again in 1 minute" | C | P2 | — |
| TC-FE-STM-15 | Offline | No network | Request | Offline message; nothing queued silently | C | P1 | — |
| TC-FE-STM-16 | Not found | 404 | Open old push | "Statement no longer available" | C | P2 | — |
| TC-FE-STM-17 | Screenshot blocked in viewer | ready | Screenshot | Blocked (full account number in PDF) | E | P0 | AUTH-8 |
| TC-FE-STM-18 | File storage | After view | Inspect sandbox | PDF only in cache dir, removed on logout | E | P0 | TC-SEC-08 |
| TC-FE-STM-19 | Screen reader | VoiceOver | Walk screens | Month rows labelled "October 2026"; state change announced | A11y | P1 | — |
| TC-FE-STM-20 | Dynamic type | 200% | Screens | No clipping | A11y | P2 | — |
| TC-FE-STM-21 | Inactivity while viewing | Viewer open 5 min | Wait | Re-auth overlays viewer | E | P1 | TC-AUTH-08 |

## 5. Example tests

```tsx
it('re-fetches a fresh URL when the signed URL has expired', async () => {
  mockStatement({ status: 'ready', downloadUrl: 'https://s3/old', expiresAt: '2026-11-19T10:00:00Z' });
  jest.setSystemTime(new Date('2026-11-19T10:06:00Z'));
  render(<StatementDetail id="s1" />);
  fireEvent.press(screen.getByRole('button', { name: 'View statement' }));
  await waitFor(() => expect(statementFetches()).toBe(2));
});
```

```yaml
# tests/e2e/statement.yaml
appId: pk.example.bank
---
- runFlow: login.yaml
- tapOn: "Profile"
- tapOn: "Statements"
- tapOn: "October 2026"
- tapOn: "Request statement"
- extendedWaitUntil: { visible: "View statement", timeout: 30000 }
- tapOn: "View statement"
- assertVisible: { id: "pdf-viewer" }
```

## 6. Exit criteria

- All P0 pass; expired-URL behaviour verified.
- Coverage ≥ 70% `src/features/statements`.
