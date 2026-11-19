# Frontend test plan — 10 Debit card controls

**Status:** Draft · **Phase:** 1 (MVP) · **App:** mobile (Expo) · **Last updated:** 2026-11-19

## 1. Scope and requirement IDs

| Item | Link |
|---|---|
| Requirements | [CRD-1…CRD-5](../../../requirements.md#16-cards-debit), AUTH-8 |
| Feature spec | [../../frontend/10-cards.md](../../frontend/10-cards.md) |
| Master test plan | [../../../testing.md §5.7](../../../testing.md#57-cards) (TC-CRD-01…06) |
| Design issues covered | [DI-11, DI-18, DI-29](../../design-issues.md) |

In scope: card screen (Screen 13): card visual (last 4, expiry, status), freeze/unfreeze, e-commerce/international toggles, ATM/POS/e-commerce limits editor (POS missing in design, DI-18), change/generate PIN via processor secure session, report lost with confirmation and replacement.

Code under test:
- `src/apps/mobile/src/app/(tabs)/cards.tsx`, `cards/[id]/limits.tsx`, `cards/[id]/pin.tsx`, `cards/[id]/report-lost.tsx`
- `src/apps/mobile/src/features/cards/api/` (`useCards`, `useFreezeCard`, `useUpdateControls`, `useCreatePinSession`, `useReportLost`)
- `src/apps/mobile/src/features/cards/components/CardVisual.tsx`, `ControlToggle.tsx`, `LimitSlider.tsx`

## 2. Test approach

| Level | Tool | What |
|---|---|---|
| Unit | Jest | Limit validation against `bankMax`, optimistic-update reducer |
| Component | RNTL + MSW | Toggles, freeze, limits, report lost |
| E2E | Maestro `tests/e2e/card-freeze.yaml` | Freeze/unfreeze with biometric; screenshot test |
| Accessibility | VoiceOver/TalkBack | Switches expose role + state; card visual has text alternative |
| Performance | Low-end Android | Card gradient/blur has solid fallback (DI-29) |

## 3. Test data and mocks

| Endpoint | Mocks |
|---|---|
| `GET /v1/cards` | `[{ id, last4:"7731", expiryMonth:9, expiryYear:2029, status:"active", controls:{ ecommerce:true, international:false, atmLimit:"100000.00", posLimit:"150000.00", ecommerceLimit:"50000.00" }, maxima:{...} }]` · frozen card · `lost` card · empty |
| `POST /v1/cards/{id}/freeze` / `unfreeze` | `200 { status }` · `504 UPSTREAM_TIMEOUT` · `409 STATE_CONFLICT` |
| `PUT /v1/cards/{id}/controls` | `200` · `422 LIMIT_ABOVE_MAXIMUM meta.max` |
| `POST /v1/cards/{id}/pin-session` | `200 { sessionUrl / sdkToken, expiresAt }` |
| `POST /v1/cards/{id}/report-lost` | `200 { status:"blocked", replacementRequestId }` |

Response must never contain a PAN; fixtures assert that (TC-CRD-03).

## 4. Test cases

| ID | Scenario | Preconditions | Steps | Expected | Type | P | Linked |
|---|---|---|---|---|---|---|---|
| TC-FE-CRD-01 | Card visual | active card | Open Cards | `•••• 7731`, expiry 09/29, status "Active" (icon+text); no full PAN anywhere | C | P0 | CRD-1, TC-CRD-03 |
| TC-FE-CRD-02 | Card vs account digits | — | Cards vs Home | Card last-4 from card API, distinct from IBAN (DI-11) | C | P2 | — |
| TC-FE-CRD-03 | No cards | empty | Open | Empty state "No card yet" | C | P2 | — |
| TC-FE-CRD-04 | Freeze confirm | active | Toggle freeze | Confirmation ("Freeze card? Payments will be declined") (DI-18) | C | P0 | TC-CRD-01 |
| TC-FE-CRD-05 | Freeze optimistic | 200 | Confirm | Toggle shows "Freezing…", then "Frozen"; card visual greyed | C | P0 | TC-CRD-01 |
| TC-FE-CRD-06 | Freeze failure rollback | 504 | Confirm | Rolls back to active, error with retry | C | P0 | — |
| TC-FE-CRD-07 | Unfreeze needs biometric | frozen | Toggle | Biometric/PIN prompt before request | C | P0 | TC-CRD-02 |
| TC-FE-CRD-08 | Push confirmation | — | Freeze | Push "Card frozen" received → screen in sync | E | P1 | CRD-2 |
| TC-FE-CRD-09 | Toggles | — | E-commerce off, International on | PUT controls with only changed fields; signed request | C | P0 | CRD-4 |
| TC-FE-CRD-10 | Toggle rapid taps | — | Tap 5× quickly | Final state consistent; requests serialised/debounced | C | P1 | — |
| TC-FE-CRD-11 | POS limit present | — | Open limits | ATM, POS and e-commerce limits editable (DI-18) | C | P0 | CRD-4 |
| TC-FE-CRD-12 | Above bank maximum | — | Set POS above max | Prevented locally; server 422 shows "Maximum Rs X" from meta | U/C | P1 | TC-CRD-04 |
| TC-FE-CRD-13 | Limit save | — | Change ATM to 50,000 | PUT; success toast; values from API afterwards | C | P1 | — |
| TC-FE-CRD-14 | Change PIN secure session | — | Tap Change PIN | Requests pin-session, opens processor secure view; PIN never entered in our UI/JS | C/E | P0 | CRD-3 |
| TC-FE-CRD-15 | PIN session expired | expiresAt passed | Open | Requests new session | C | P2 | — |
| TC-FE-CRD-16 | Report lost confirm | — | Report lost | Two-step: explanation "permanent" + biometric | C | P0 | TC-CRD-05 |
| TC-FE-CRD-17 | Report lost result | 200 | Confirm | Card status "Blocked", replacement request reference shown; controls disabled | C | P0 | TC-CRD-05 |
| TC-FE-CRD-18 | Lost card state | lost card | Open | No freeze toggle; replacement status shown | C | P1 | — |
| TC-FE-CRD-19 | State conflict | 409 | Freeze | Refetch cards; show current state | C | P2 | — |
| TC-FE-CRD-20 | Screenshot blocked | Cards screen | Screenshot | Blocked on Android / blank on iOS | E | P0 | TC-CRD-06 |
| TC-FE-CRD-21 | App switcher | Cards | Background | Blurred overlay | E | P1 | TC-SEC-16 |
| TC-FE-CRD-22 | Offline | No network | Toggle | Disabled with offline note; no optimistic change | C | P1 | — |
| TC-FE-CRD-23 | Switch a11y | VoiceOver | Focus toggle | "International usage, switch, off" | A11y | P0 | — |
| TC-FE-CRD-24 | Card visual a11y | VoiceOver | Focus card | "Debit card ending 7731, expires September 2029, active" | A11y | P1 | — |
| TC-FE-CRD-25 | Blur fallback | Low-end Android / Reduce transparency on | Render | Solid surface instead of blur; contrast ≥ 4.5:1 (DI-29) | Visual | P2 | — |
| TC-FE-CRD-26 | Full flow | Mock | Maestro freeze → unfreeze | Passes | E | P0 | testing.md §3 |

## 5. Example tests

```tsx
it('rolls back the freeze toggle when the processor times out', async () => {
  server.use(rest.post('*/v1/cards/c1/freeze', (_r, res, ctx) => res(ctx.status(504), ctx.json({ code: 'UPSTREAM_TIMEOUT' }))));
  render(<CardsScreen />);
  fireEvent(await screen.findByRole('switch', { name: 'Freeze card' }), 'valueChange', true);
  fireEvent.press(screen.getByRole('button', { name: 'Freeze' }));
  expect(await screen.findByText(/couldn't freeze/i)).toBeOnTheScreen();
  expect(screen.getByRole('switch', { name: 'Freeze card' })).toHaveProp('value', false);
});
```

```yaml
# tests/e2e/card-freeze.yaml
appId: pk.example.bank
---
- runFlow: login.yaml
- tapOn: "Cards"
- tapOn: { id: "freeze-toggle" }
- tapOn: "Freeze"
- assertVisible: "Frozen"
- tapOn: { id: "freeze-toggle" }
- tapOn: "Use PIN"
- inputText: "482915"
- assertVisible: "Active"
```

## 6. Exit criteria

- All P0 pass; PAN absence verified in responses, logs and storage.
- Coverage ≥ 70% `src/features/cards`.
