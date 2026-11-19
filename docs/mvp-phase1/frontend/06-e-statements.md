# Frontend: 06 e-Statements

**App:** `src/apps/mobile` · **Feature folder:** `src/features/statements/` · **Requirements:** [ACC-5](../../requirements.md) · **API:** `POST /v1/accounts/{id}/statements`, `GET /v1/statements/{id}` ([api.md](../../api.md)) · **Design:** "Download e-statement (PDF)" button on Screen 08; "E-Statements & Tax Cert" row on Screen 41 · **Backend:** [../backend/06-e-statements.md](../backend/06-e-statements.md)

---

## 1. What

The user picks any of the last 24 months and requests an official PDF statement. Generation is asynchronous: the API answers `202` with a statement id, a worker builds the PDF, the user gets a push when it's ready, and the app downloads it through a signed URL valid for 5 minutes, shows it in a PDF viewer and lets the user share or save it.

| In scope | Out of scope |
|---|---|
| Statements screen with month list (24 months) | Tax / withholding certificates (shown in Screen 41; not a Phase 1 requirement → hidden, DI-21) |
| Request, generating state, ready state, push deep link | Email delivery of statements (SES is in integrations, not a Phase 1 app feature) |
| In-app PDF viewer, share sheet | Custom date-range statements |

**Design correction (DI-13):** the design has one "Download e-statement (PDF)" button under history with no month choice and no async state. This spec adds a dedicated statements screen.

## 2. Use cases

### UC-06.1 Request a statement
1. Entry points: History → "Download statement"; Profile → "Statements"; push deep link.
2. `/statements` lists the last 24 complete months (current month shown as "In progress — available from 1 Dec" disabled).
3. User taps "October 2026" → **Request** → `POST /v1/accounts/{id}/statements { month: "2026-10" }` → 202 `{ statementId, status: "queued" }`.
4. Row changes to "Preparing…" with spinner. User can leave the screen.

### UC-06.2 Ready → open
1. Push "Your October statement is ready" (`statement.ready`, data `{ statementId }`) → deep link `/statements/{id}`.
2. Or the screen polls `GET /v1/statements/{id}` every 5 s while visible (max 2 min).
3. When `ready`, app downloads from `downloadUrl` to the app's cache dir and opens `/statements/[id]` viewer.
4. **Share** → `expo-sharing` share sheet; **Save** → Files / Downloads (Android SAF).

### Alternate flows
| # | Trigger | Behaviour |
|---|---|---|
| A1 | Statement already generated for that month | API returns 200 with existing `ready` statement → opens directly |
| A2 | Generation failed | Row "Couldn't prepare · Try again" |
| A3 | Signed URL expired (> 5 min, S3 403) | Re-`GET /statements/{id}` for a fresh URL, retry silently once (TC-ACC-06) |
| A4 | Offline | Request button disabled; already downloaded PDFs in cache are not kept across sessions (see §3) |
| A5 | Month older than 24 months / before account opening | Not listed |
| A6 | Rate limit (`RATE_LIMITED`) | "You've requested a lot of statements. Try again later." |

## 3. Life cycle

```
/statements (list) ──Request──> row: queued → generating ──(push / poll)──> ready
       │                                                              │
       └──────────── tap ready row ─────────────────────> /statements/[id] (viewer)
                                                              ├─ Share
                                                              └─ Save
```

Row state machine (`StatementRowState`): `available → requesting → queued|generating → ready → downloading → opened`; `failed` from any server state.

**Files and privacy:** the PDF contains full account details. It is downloaded into `FileSystem.cacheDirectory/statements/` and **deleted on logout, on session lock timeout and on app start**; it is never written to a public folder unless the user taps Save. On iOS the file uses `NSFileProtectionComplete` (default for app container with Data Protection enabled in `app.config.ts`).

**App kill:** pending requests survive server-side; on next visit the list query returns their status.

## 4. UI

### 4.1 Statements — `/statements`
- Header "Statements", account selector (single account in Phase 1 → shown as static row "Current account •• 2910").
- Section per year; each month row: "October 2026", trailing state:
  | State | Trailing |
  |---|---|
  | available | "Request" text button |
  | queued/generating | spinner + "Preparing…" |
  | ready | Lucide `file-text` + "Open" |
  | failed | coral `alert-circle` + "Try again" |
- Info footer: "Statements are official records from {PartnerBank}. Links expire after 5 minutes for your security."
- Empty: account opened this month → "Your first statement will be available on 1 December."

### 4.2 Viewer — `/statements/[id]`
- `react-native-pdf` full screen, page indicator "Page 1 of 3", pinch zoom.
- Header actions: Share (Lucide `share`), Save (`download`).
- Screenshot blocking on (contains full account number).
- Loading: progress bar during download (bytes from `downloadAsync` progress).

Accessibility: rows read "October 2026 statement, ready, double-tap to open". PDF viewer exposes page count; share/save buttons labelled.

## 5. API integration

```json
// GET /v1/accounts/{id}/statements?limit=24 → 200
{ "data": [ { "id": "0193s…", "month": "2026-10", "status": "ready", "readyAt": "…" },
            { "id": null, "month": "2026-09", "status": "available" } ] }

// POST /v1/accounts/{id}/statements   Idempotency-Key
{ "month": "2026-10" }
// 202 { "id": "0193s…", "month": "2026-10", "status": "queued" }

// GET /v1/statements/{id} → 200
{ "id": "0193s…", "month": "2026-10", "status": "ready",
  "downloadUrl": "https://s3…X-Amz-Expires=300…", "downloadUrlExpiresAt": "…", "sizeBytes": 184233, "pages": 3 }
```
`GET /v1/accounts/{id}/statements` is a small addition to api.md (list endpoint) — flagged for the backend fork / api.md update.

### Error mapping
| Code | UI |
|---|---|
| 400 `VALIDATION_FAILED` (month out of range) | Not reachable via UI; generic error |
| 404 `NOT_FOUND` | "Statement not found" and refetch list |
| 409 `STATE_CONFLICT` (already generating) | Show generating state |
| 429 `RATE_LIMITED` | Message with Retry-After |
| S3 403 | Refresh URL once, then "Link expired. Try again." |

### Query keys
- `['statements', accountId]` → list; `staleTime 0` when any row is generating, `refetchInterval 5000` while any row is `queued|generating` and screen focused.
- `['statements', 'detail', id]` → `useStatement(id)`; `gcTime` short (URL expires) — never reuse a URL older than 4 min.
- Push `statement.ready` → invalidate both keys.

## 6. Code structure

```
src/apps/mobile/src/
  app/statements/index.tsx
  app/statements/[id].tsx
  features/statements/
    api/queries.ts       # useStatements, useStatement
    api/mutations.ts     # useRequestStatement
    components/statement-row.tsx
    components/pdf-viewer.tsx
    hooks/use-statement-file.ts   # download to cache, share, save, cleanup
    lib/cleanup.ts                # deleteStatementCache() — called on logout/lock/start
    types.ts
```

`lib/cleanup.ts` is registered in `session.store` logout and lock handlers ([04](04-login-session.md)).

## 7. Edge cases
- Large statement (busy account, 40 pages) → download progress, viewer streams.
- User requests then logs out → push still arrives; tapping it asks for login then opens.
- Android "Save" uses Storage Access Framework (no broad storage permission).
- Time zone: month boundaries are Pakistan time (Asia/Karachi); the backend decides; the app only sends `YYYY-MM`.
- Shared PDF leaves our control — show a one-time hint "This file contains your account details."

## 8. Acceptance checklist
- [ ] Any of last 24 months can be requested (ACC-5)
- [ ] 202 → push → PDF opens; totals match ledger (TC-ACC-05, backend)
- [ ] Expired link refreshed, never reused after 5 min (TC-ACC-06)
- [ ] PDF removed from cache on logout (TC-SEC-08)
- [ ] Screenshot blocked in viewer

## 9. Open questions
- Should the current month be available as a "statement to date"? (Requirement says any of the last 24 months; proposal: complete months only.)
- Password-protected PDFs (common in PK banks, password = CNIC digits)? Needs a compliance decision.
