# 13 · Support (FAQ, Complaints, Branch/ATM Locator) — Frontend

**Status:** Draft · **Phase:** 1 (P0) · **Requirements:** SUP-1, SUP-2, SUP-3 · **App:** `src/apps/mobile`
**Related:** [requirements.md §1.9](../../requirements.md#19-support) · [api.md §6](../../api.md#insights-notifications-support) ·
[design-issues.md](../design-issues.md) (DI-22) · Backend: [../backend/13-support.md](../backend/13-support.md)

---

## 1. What

Self-service help inside the app:
- **FAQ** — searchable, categorised, content managed from the back-office without an app release (SUP-1).
- **Complaints** — submit a complaint, get a **ticket number**, track status and the **SLA due date** (SBP complaint rules, SUP-2).
- **Branch / ATM locator** — map + list sorted by distance; works **without location permission** by choosing a city (SUP-3).
- Contact options: helpline (tap to call), "Report a lost card" shortcut (→ feature 10).

None of these screens exist in the Phase 1 design (DI-22). They are specified here in the design-system language (dark glass, Inter,
Lucide icons).

## 2. Use cases

| # | Scenario | Result |
|---|---|---|
| UC-1 | "How do I change my PIN?" | Search FAQ → article |
| UC-2 | Disputed transfer | Complaint form from transaction detail with the transaction prefilled → ticket `CMP-2026-000123`, SLA date |
| UC-3 | Check complaint status | Complaints list → detail with status timeline |
| UC-4 | Find nearest ATM | Grant location → map + list by distance |
| UC-5 | Location denied | City picker (Lahore, Karachi, …) → list for city (TC-SUP-02) |
| UC-6 | Call helpline | `tel:` link |
| UC-7 | Back-office updates FAQ | App shows new content on next fetch, no release |

## 3. Life cycle

Complaint statuses (server-owned; display only): `submitted → in_review → awaiting_customer → resolved → closed` (+ `escalated`).
Exact enum from backend 13.

```
FAQ: mount → GET /v1/faqs (cache 1 h) → search client-side over title+body (small set) or server ?q=
Complaint: form (zod) → POST /v1/complaints (Idempotency-Key) → 201 { ticketNo, slaDueAt } → success screen → list invalidated
Locator: check permission → (granted) getCurrentPositionAsync(accuracy Balanced) → GET /v1/branches?lat&lng&type
                          → (denied/undetermined + user skips) city picker → GET /v1/branches?city=
```

## 4. UI

### 4.1 Routes

| Route | Screen |
|---|---|
| `support/index.tsx` | Help hub: search, FAQ categories, "Raise a complaint", "My complaints", "Find branch/ATM", "Call us" |
| `support/faq/[id].tsx` | FAQ article |
| `support/faq/category/[slug].tsx` | FAQ category list |
| `support/complaints/new.tsx?transactionId=` | Complaint form |
| `support/complaints/index.tsx` | My complaints |
| `support/complaints/[id].tsx` | Complaint detail |
| `support/locator/index.tsx` | Map/list locator |
| `support/locator/[id].tsx` (sheet) | Branch/ATM detail |

Entry points: Profile tab → "Help & support"; transaction detail → "Report a problem"; Settings.

### 4.2 Help hub

- Search field "Search help" → results list (FAQ).
- FAQ category list rows from `GET /v1/faqs/categories` with Lucide icons (Account, Transfers, Bills, Cards, Security, App).
- Action rows: "Raise a complaint" (`message-square-warning`), "My complaints" (with open count), "Find a branch or ATM" (`map-pin`),
  "Call 111-000-000" (`helpline` from `GET /v1/app-config`, feature 04).

### 4.3 FAQ article

- Title, body rendered from **sanitised Markdown** (subset: headings, lists, bold, links). Render with a native markdown renderer — **no
  WebView** (security.md §4). Links: only `https` to allow-listed domains or in-app deep links.
- "Was this helpful? Yes / No" — optional, Phase 1 can skip (FQ-13-2).

### 4.4 Complaint form

| Field | Type | Validation |
|---|---|---|
| Category | Picker from `GET /v1/complaint-categories` (e.g. Failed or pending transfer, Bill payment, Card, Account, App issue, Fraud, Other; each has its SLA days) | required (`categoryId`) |
| Related transaction | Optional, prefilled from context; picker from recent transactions | uuid |
| Subject | Text, max 100 | required, 5–100 |
| Description | Multiline, max 2,000, counter | required, 20–2,000 |
| Contact preference | Push + SMS (default) | — |

- No attachments in Phase 1 (images-only chat attachments are Phase 2, SUP-4).
- Warning text: "Never share your PIN, OTP or full card number. We will never ask for them."
- Submit → success screen: "Complaint registered", ticket number (copyable, large tabular), "We'll respond by 26 Nov 2026" (SLA from API),
  button "View complaint".
- Fraud category: show helpline and "Freeze your card" shortcut prominently before submit.

### 4.5 My complaints / detail

- List rows: ticket number, subject, status pill (icon + text), last update, SLA date ("Due 26 Nov"; overdue shown as "Past due" + icon).
- Detail: header with ticket number + status, timeline of status events (date, status, public note from staff), original description.
  Reply box when the status is `awaiting_customer` → `POST /v1/complaints/{id}/messages { body }` (max 2,000). "Reopen" button for 7 days after `resolved` → `POST /v1/complaints/{id}/reopen` (`409 STATE_CONFLICT` after that).

### 4.6 Locator

- Top segmented control: "Map" / "List"; filter chips: "All", "Branches", "ATMs".
- Permission: request only when the user opens the locator, with an explainer row "Use my location to find the nearest". If denied → city
  picker row always visible at top ("City: Lahore ▾"). Works fully without location (SUP-3).
- Map: `react-native-maps` (Apple Maps iOS, Google Maps Android), markers with distinct icons for branch vs ATM (shape + label, not colour).
- List: FlashList rows — name, type, address, distance "1.2 km" (when location known), open/closed text ("Open · closes 5 PM", "24/7").
- Detail sheet: address, hours, services (cash deposit, 24/7), buttons "Directions" (opens native maps), "Call".
- Map not rendered for screen readers by default; List is the accessible view (map has a label "Map showing 12 locations, switch to list
  for details").

### 4.7 States & tokens

- FAQ loading skeleton; empty search "No results. Try other words or contact us."
- Complaint submit: button loading; error inline; offline → disabled with banner (do not queue complaints offline in Phase 1).
- Locator loading: map placeholder; error "Couldn't load locations" + Retry.
- Typography/contrast per DI-24/25; glass fallback DI-29.

## 5. API integration

Contract owner: [backend/13 §5](../backend/13-support.md#5-api).

| Call | Hook | Notes |
|---|---|---|
| `GET /v1/faqs/categories` | `useFaqCategories()` | staleTime 1 h |
| `GET /v1/faqs?categoryId=&q=` | `useFaqs({categoryId,q})` | staleTime 1 h; server full-text search for `q` (debounced 300 ms); content from the back-office CMS (SUP-1) |
| `GET /v1/complaint-categories` | `useComplaintCategories()` | Picker values + SLA days |
| `GET /v1/complaints` | `useComplaints()` | cursor pagination |
| `GET /v1/complaints/{id}` | `useComplaint(id)` | Detail + `events[]` timeline |
| `POST /v1/complaints` | `useCreateComplaint()` | Idempotency-Key (resource creation); 5 / day |
| `POST /v1/complaints/{id}/messages` | `useReplyToComplaint()` | Only when `awaiting_customer` |
| `POST /v1/complaints/{id}/reopen` | `useReopenComplaint()` | Within 7 days of `resolved` |
| `GET /v1/branches?lat=&lng=&radiusKm=&type=&cursor=` | `useBranches(params)` | Distance sort (location granted) |
| `GET /v1/branches?city=&type=` · `GET /v1/cities` | `useBranches`, `useCities()` | No location permission (SUP-3) |

Create request/response:
```http
POST /v1/complaints
Idempotency-Key: <uuidv7>
{ "categoryId": "0193…", "transactionId": "0193…", "subject": "Raast transfer pending for 2 days",
  "description": "I sent Rs 50,000 on 14 Nov…" }
→ 201 { "id": "0193…", "ticketNo": "CMP-2026-000123", "category": { "id": "…", "name": "Failed or pending transfer" },
        "status": "submitted", "slaDueAt": "2026-11-26T19:00:00+05:00", "events": [ { "type": "submitted", "at": "…" } ] }
```

Branch item:
```json
{ "id": "…", "type": "atm", "name": "Apex ATM — Liberty Market", "address": "…", "city": "Lahore",
  "location": { "lat": 31.5102, "lng": 74.3441 }, "distanceKm": "1.4", "openingHours": "24/7", "is24x7": true, "services": ["cash_withdrawal"] }
```

| Error | UI |
|---|---|
| 400 `VALIDATION_FAILED` | Field errors |
| 404 `NOT_FOUND` | "This complaint couldn't be found." |
| 409 `STATE_CONFLICT` (reopen) | "This complaint can no longer be reopened. Please raise a new one." |
| 429 | "You've submitted several complaints. Please wait before sending another." |
| 5xx | "Couldn't submit. Your complaint was not sent." + Retry (same key) |

Query keys: `['faqCategories']`, `['faqs', categoryId, q]`, `['complaintCategories']`, `['cities']`, `['complaints']`, `['complaint', id]`, `['branches', params]`. Complaint status push
(`complaint.updated`) invalidates `['complaint', id]` and list.

## 6. Code structure

```
src/apps/mobile/src/
  app/support/index.tsx  app/support/faq/[id].tsx  app/support/faq/category/[slug].tsx
  app/support/complaints/{index,new,[id]}.tsx  app/support/locator/{index,[id]}.tsx
  features/support/
    api/queries.ts mutations.ts
    components/FaqList.tsx FaqArticle.tsx ComplaintForm.tsx ComplaintStatusPill.tsx ComplaintTimeline.tsx
               LocatorMap.tsx LocatorList.tsx CityPicker.tsx BranchDetailSheet.tsx
    hooks/useLocation.ts       # permission + fallback
    schemas.ts                 # complaint zod
    types.ts
```

## 7. Edge cases

- Location permission "approximate" (iOS) → still sort by distance.
- City with no locations → "No branches or ATMs in Quetta yet."
- Complaint for a transaction older than allowed window → backend validation message.
- FAQ content contains a script/HTML → stripped by renderer (no HTML).
- Urdu FAQ later: `locale` param; RTL-ready layout.

## 8. Acceptance checklist

- [ ] FAQ comes from API (CMS), searchable, no app release needed (SUP-1).
- [ ] Complaint returns ticket number + SLA date; status visible (SUP-2, TC-SUP-01).
- [ ] Locator map + list by distance; works with location denied via city picker (SUP-3, TC-SUP-02).
- [ ] No WebView for FAQ; links allow-listed.
- [ ] Anti-fraud warning shown on complaint form.

## 9. Open questions

| # | Question | Owner |
|---|---|---|
| FQ-13-1 | Helpline number(s) and hours: delivered by `GET /v1/app-config`; Business to supply the values. | Business |
| FQ-13-2 | FAQ feedback in Phase 1? | Product |
| FQ-13-3 | Customer replies: backend/13 supports `POST /v1/complaints/{id}/messages`; Product/Compliance to confirm it ships in Phase 1. | Product / Compliance |
| FQ-13-4 | ~~Complaint detail endpoint~~ Resolved: backend/13 §5, api.md §6a. | — |
