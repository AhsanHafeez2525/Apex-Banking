# Frontend test plan — 13 Support: FAQ, complaints, branch/ATM locator

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [SUP-1, SUP-2, SUP-3](../../../requirements.md#19-support) |
| Feature spec | [../../frontend/13-support.md](../../frontend/13-support.md) |
| Master test plan | [../../../testing.md §5.8](../../../testing.md#58-insights-notifications-support) (TC-SUP-01, TC-SUP-02) |
| Design issues covered | [DI-22](../../design-issues.md) (no support screens in design) |

In scope: support hub, FAQ (CMS content, search, accordion), complaint form + list + detail with ticket number, status and SLA date, branch/ATM locator (map + list, distance sort, city picker without location permission).

Code under test:
- `src/apps/mobile/src/app/support/index.tsx`, `support/faq.tsx`, `support/complaints/index.tsx`, `support/complaints/new.tsx`, `support/complaints/[id].tsx`, `support/locator.tsx`
- `src/apps/mobile/src/features/support/api/`, `schemas.ts` (`complaintSchema`)
- `src/apps/mobile/src/features/support/components/FaqAccordion.tsx`, `LocatorMap.tsx`, `CityPicker.tsx`

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | Complaint schema, distance formatting (km/m), FAQ search filter |
| Component | RNTL + MSW; `react-native-maps` and `expo-location` mocked | All screens and states |
| E2E | Maestro `tests/e2e/complaint.yaml`, `tests/e2e/locator-no-permission.yaml` | Submit complaint; locator by city |
| Accessibility | VoiceOver/TalkBack | Accordion expanded state, map has list alternative |

## 3. Test data and mocks

| Endpoint | Mocks |
|---|---|
| `GET /v1/faqs/categories` · `GET /v1/faqs?categoryId=&q=` · `GET /v1/complaint-categories` · `GET /v1/cities` | 3 categories × 5 FAQs (markdown-lite body); empty; 500 |
| `GET /v1/complaints` | 2 items `{ ticketNo:"CMP-2026-000123", status:"open", slaDueAt, category }` |
| `POST /v1/complaints` | `201 { id, ticketNo, slaDueAt }` (Idempotency-Key) · `400 VALIDATION_FAILED` · `429` |
| `GET /v1/complaints/{id}` | detail with status history; `404` |
| `GET /v1/branches?lat=&lng=` / `?city=` | 10 branches/ATMs with `distanceKm`, `type`, `openingHours`, `is24x7`; empty city |

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-SUP-01 | Support hub | — | Profile → Help | FAQ, Complaints, Branch/ATM locator, call bank | C | P1 | — |
| TC-FE-SUP-02 | FAQ renders from API | MSW | Open FAQ | Categories and questions from API (no bundled copy) | C | P1 | SUP-1 |
| TC-FE-SUP-03 | FAQ search | — | Type "raast" | Filters questions | C | P2 | — |
| TC-FE-SUP-04 | FAQ accordion | — | Tap question | Expands; `accessibilityState.expanded` true | C/A11y | P1 | — |
| TC-FE-SUP-05 | FAQ content safe | body contains `<script>` / link | Render | Rendered as text / allowed links only, no WebView JS | C | P1 | TC-SEC-10 |
| TC-FE-SUP-06 | FAQ empty / error | empty / 500 | Open | Empty state / retry | C | P2 | — |
| TC-FE-SUP-07 | Complaint form validation | — | Submit empty, 2000+ chars | Category required, description 20–2,000 chars, subject 5–100 | U/C | P0 | — |
| TC-FE-SUP-08 | Link transaction | From transaction detail "Report a problem" | Open form | Transaction pre-attached | C | P1 | — |
| TC-FE-SUP-09 | Submit complaint | 201 | Submit | Success screen with ticket number and SLA due date | C | P0 | TC-SUP-01 |
| TC-FE-SUP-10 | Idempotent submit | — | Double tap | One request; same Idempotency-Key on retry | C | P0 | — |
| TC-FE-SUP-11 | Server validation | 400 | Submit | Field-level error | C | P1 | — |
| TC-FE-SUP-12 | Complaint list | 2 items | Open list | Ticket no., status chip (icon+text), SLA date | C | P0 | TC-SUP-01 |
| TC-FE-SUP-13 | Complaint detail | — | Tap item | Status history timeline | C | P1 | SUP-2 |
| TC-FE-SUP-14 | Status update push | complaint.updated push | Tap | Opens complaint detail | E | P2 | — |
| TC-FE-SUP-15 | Complaint 404 | other user id | Deep link | "Not found" | C | P0 | TC-SEC-01 |
| TC-FE-SUP-16 | Locator with permission | Granted | Open locator | Map + list sorted by distance | C | P1 | SUP-3 |
| TC-FE-SUP-17 | Locator without permission | Denied | Open | City picker shown; list by city works | C/E | P1 | TC-SUP-02 |
| TC-FE-SUP-18 | Filter ATM vs branch | — | Toggle | List filtered | C | P2 | — |
| TC-FE-SUP-19 | Directions | — | Tap item → Directions | Opens Apple/Google Maps with coordinates | E | P2 | — |
| TC-FE-SUP-20 | Map alternative | VoiceOver | Locator | List view fully usable without map | A11y | P1 | — |
| TC-FE-SUP-21 | Locator offline | No network | Open | Error + retry | C | P2 | — |
| TC-FE-SUP-22 | Dynamic type | 200% | All screens | No clipping | A11y | P2 | — |
| TC-FE-SUP-23 | Full flow | Mock | Maestro complaint submit | Ticket shown | E | P0 | TC-SUP-01 |

## 5. Example tests

```tsx
it('shows the ticket number and SLA date after submitting', async () => {
  mockCreateComplaint({ ticketNo: 'CMP-2026-000123', slaDueAt: '2026-11-29T00:00:00Z' });
  render(<NewComplaint />);
  fireEvent.press(screen.getByRole('button', { name: 'Category' }));
  fireEvent.press(screen.getByText('Transfer problem'));
  fireEvent.changeText(screen.getByLabelText('Describe the problem'), 'Money left my account but did not arrive.');
  fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
  expect(await screen.findByText('CMP-2026-000123')).toBeOnTheScreen();
  expect(screen.getByText(/29 Nov 2026/)).toBeOnTheScreen();
});
```

```yaml
# tests/e2e/locator-no-permission.yaml
appId: pk.example.bank
---
- launchApp: { permissions: { location: deny } }
- runFlow: login.yaml
- tapOn: "Profile"
- tapOn: "Branches & ATMs"
- tapOn: "Choose city"
- tapOn: "Lahore"
- assertVisible: "Gulberg Branch"
```

## 6. Exit criteria

- All P0 pass.
- Coverage ≥ 70% `src/features/support`.
