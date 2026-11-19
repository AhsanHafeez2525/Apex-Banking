# 10 · Debit Card Management — Frontend

**Status:** Draft · **Phase:** 1 (P0) · **Requirements:** CRD-1, CRD-2, CRD-3, CRD-4, CRD-5, AUTH-8 · **App:** `src/apps/mobile`
**Related:** [requirements.md §1.6](../../requirements.md#16-cards-debit) · [api.md §6 Cards](../../api.md#cards) ·
[Design screen 13](../../design/banking-mvp-phase1-screens.md) · [design-issues.md](../design-issues.md) ·
Backend: [../backend/10-cards.md](../backend/10-cards.md)

---

## 1. What

The Cards tab lets the customer see their physical debit card (last 4, expiry, status), **freeze/unfreeze** it instantly,
set **ATM, POS and e-commerce limits** within bank maximums, toggle **e-commerce** and **international** usage, **change/generate
the card PIN** through the processor's secure session, and **report the card lost/stolen** (permanent block + replacement).

We never see, store or display the full PAN or CVV (CLAUDE.md rule 6). The card visual shows `•••• 4829` only.

## 2. Use cases

| # | Scenario | Result |
|---|---|---|
| UC-1 | View card | Card art, last 4, expiry, status pill |
| UC-2 | Freeze card (lost wallet, unsure) | Confirm → status "Frozen" within 5 s, push confirmation (CRD-2) |
| UC-3 | Unfreeze | Biometric/PIN required → "Active" (TC-CRD-02) |
| UC-4 | Lower daily ATM limit to Rs 50,000 | Saved; shown with bank max "up to Rs 200,000" (CRD-4) |
| UC-5 | Turn international usage on before travel | Toggle → controls updated |
| UC-6 | Set limit above max | Inline error with max (TC-CRD-04) |
| UC-7 | Change PIN | Processor secure session opens; PIN never typed into our UI fields that send to our API (CRD-3) |
| UC-8 | Report lost | Two-step confirmation → card `blocked` permanently, replacement request reference shown (CRD-5) |
| UC-9 | No card yet (being issued) | Empty state "Your card is on its way" with status |

## 3. Life cycle

Card status (server-driven):
```
issued/inactive ─▶ active ⇄ frozen
active|frozen ──report lost──▶ blocked (terminal) ──▶ replacement card (new id) issued/inactive
```

UI action lifecycle (freeze example):
```
idle ─tap toggle─▶ confirming (sheet) ─Confirm─▶ [unfreeze only: authenticating] ─▶ submitting (optimistic: "Freezing…")
submitting ─200 {status: frozen}─▶ idle (frozen)    ─error─▶ rollback + error toast
```
Optimistic UI is allowed only as an in-progress label ("Freezing…"); the toggle reflects the **server** status after the response
(never show "Frozen" if the processor didn't confirm).

## 4. UI

### 4.1 Routes

| Route | Screen | Design ref |
|---|---|---|
| `(tabs)/cards.tsx` | Card management | Screen 13 (corrected) |
| `cards/[id]/limits.tsx` | Limit editor (ATM, POS, e-commerce) | not designed (DI-18) |
| `cards/[id]/report-lost.tsx` | Report lost flow | not designed (DI-18) |
| `cards/[id]/pin.tsx` | Change/generate PIN (secure session host) | not designed (DI-18) |

### 4.2 Card management screen (Screen 13, corrected)

| Element | Spec |
|---|---|
| Card visual | `titaniumNavy` gradient token; "DEBIT · 1LINK" pill; `•••• •••• •••• 4829`; cardholder name; expiry `09/29`. No full PAN anywhere. Frozen state: desaturated overlay + snowflake (Lucide `snowflake`) + "Frozen" label |
| Status pill | Active (success + check), Frozen (info + snowflake), Blocked (danger + ban), Inactive (subtle + clock) — text always present (DI-26) |
| Freeze row | Switch "Freeze card" · helper "Blocks all payments and withdrawals. You can unfreeze anytime." |
| E-commerce row | Switch "Online payments" |
| International row | Switch "International payments" |
| Limits row | "Daily limits" → ATM Rs 100,000 · POS Rs 150,000 · Online Rs 50,000 → `cards/[id]/limits` (POS added — DI-18) |
| Actions | Secondary "Change PIN", Danger "Report lost or stolen" |

Switches use native `Switch` / `@expo/ui` Switch (emerald on, slate off per design tokens), each with label and state announced.

### 4.3 Freeze / unfreeze confirmation (DI-18)

- Freeze: sheet "Freeze card •••• 4829?" body text + "Freeze card" (primary) / "Cancel". No auth needed (safety action should be fast).
- Unfreeze: sheet "Unfreeze card?" → "Unfreeze" → biometric/PIN (`useAuthenticateTransaction`) → request with device signature.
- Success: inline status update + haptic; push confirmation arrives separately (CRD-2).
- Timeout > 5 s: "This is taking longer than usual. We'll notify you when it's done." and poll `GET /v1/cards` every 2 s up to 30 s.

### 4.4 Limit editor

- Three rows (ATM, POS, Online), each with `AmountInput` and slider-free stepper, helper "Up to Rs 200,000.00 (bank maximum)" from API
  `limits.max` (DI-32 — no hardcoded maxima).
- Validation: `0 ≤ value ≤ max`, integer rupees (or 2 decimals if API allows).
- Save → biometric/PIN → `PUT /v1/cards/{id}/controls`. Security notification sent by backend (NOT-3).
- Raising a limit vs lowering: both require auth in Phase 1 (simplest rule).

### 4.5 Change PIN (CRD-3)

- Explainer: "You'll set your new card PIN on a secure page provided by our card processor. Apex never sees your PIN."
- Tap "Continue" → biometric/PIN → `POST /v1/cards/{id}/pin-session` → returns `{ sessionUrl | sdkToken, expiresAt }`.
- Host: processor SDK if provided; otherwise `expo-web-browser` `openAuthSessionAsync` (system browser sheet, not an in-app WebView
  with JS bridge — security.md §4 WebViews off). Return deep link `app://cards/pin-done` → show "PIN updated" when backend confirms.
- Screen capture blocked during flow.

### 4.6 Report lost (CRD-5)

1. Screen: "Report card lost or stolen" — reason radio (Lost / Stolen / Damaged? — Damaged is not "lost": Phase 1 only Lost/Stolen),
   warning "This permanently blocks card •••• 4829. This can't be undone. A replacement card will be ordered."
2. Delivery address confirmation (read-only from profile) — confirm with product (FQ-10-2).
3. "Block card" (danger) → biometric/PIN → `POST /v1/cards/{id}/report-lost`.
4. Result: "Card blocked" + replacement reference `REQ-…`, ETA text from API. Card tab shows blocked card + "Replacement on its way".

### 4.7 States, tokens, a11y

- Loading: card skeleton with shimmer (respects reduce motion).
- Error loading: "Couldn't load your card" + Retry.
- Offline: switches disabled with "You're offline".
- Screenshots blocked on the Cards tab (AUTH-8, TC-CRD-06) with `usePreventScreenCapture`; app-switcher blur (global, feature 04).
- 3D tilt/perspective card animation optional; disabled when `AccessibilityInfo.isReduceMotionEnabled()`.
- Blur/glass fallback for low-end Android (DI-29).
- Labels: "Freeze card, switch, off"; card art `accessibilityLabel="Debit card ending 4829, expires September 2029, active"`.

## 5. API integration

| Call | Hook | Headers |
|---|---|---|
| `GET /v1/cards` | `useCards()` | auth |
| `POST /v1/cards/{id}/freeze` | `useFreezeCard()` | auth + signature + Idempotency-Key |
| `POST /v1/cards/{id}/unfreeze` | `useUnfreezeCard()` | auth + signature + Idempotency-Key |
| `PUT /v1/cards/{id}/controls` | `useUpdateCardControls()` | auth + signature |
| `POST /v1/cards/{id}/pin-session` | `useCreatePinSession()` | auth + signature |
| `POST /v1/cards/{id}/report-lost` | `useReportLost()` | auth + signature + Idempotency-Key |

`GET /v1/cards` response:
```json
{ "data": [{ "id": "0193…", "accountId": "0193…", "last4": "4829", "expiryMonth": 9, "expiryYear": 2029,
  "network": "1LINK", "status": "active", "cardholderName": "HAMZA TARIQ",
  "controls": { "ecommerce": true, "international": false,
    "atmLimit": { "amount": "100000.00", "currency": "PKR" },
    "posLimit": { "amount": "150000.00", "currency": "PKR" },
    "ecommerceLimit": { "amount": "50000.00", "currency": "PKR" } },
  "maxLimits": { "atm": { "amount": "200000.00", "currency": "PKR" }, "pos": { "amount": "500000.00", "currency": "PKR" },
    "ecommerce": { "amount": "200000.00", "currency": "PKR" } } }] }
```

`PUT /v1/cards/{id}/controls` body: `{ "ecommerce": true, "international": true, "atmLimit": {...}, "posLimit": {...}, "ecommerceLimit": {...} }`
(field naming to align with backend 10).

Error → UI:

| Code | UI |
|---|---|
| `VALIDATION_FAILED` with `meta.fields.atmLimit.max` | "Maximum is Rs 200,000.00" under field |
| `STATE_CONFLICT` | "Card status changed. Refreshing…" → refetch |
| `UPSTREAM_TIMEOUT` (processor) | "Still working on it…" + poll |
| `UPSTREAM_UNAVAILABLE` | "Card services are temporarily unavailable. For a lost card call <helpline>." |
| `NOT_FOUND` | Refetch cards |

Query keys: `['cards']`; every mutation invalidates `['cards']` on settle; no optimistic status flip.

## 6. Code structure

```
src/apps/mobile/src/
  app/(tabs)/cards.tsx
  app/cards/[id]/{limits,report-lost,pin}.tsx
  features/cards/
    api/queries.ts mutations.ts
    components/DebitCardVisual.tsx CardStatusPill.tsx CardControlRow.tsx LimitField.tsx FreezeSheet.tsx
    hooks/useCardAction.ts useSecurePinSession.ts
    schemas.ts   # limits ≤ max
    types.ts     # CardStatus, CardControls
```

## 7. Edge cases

- Multiple cards (replacement issued) → list/pager; blocked card shown greyed under "Previous cards".
- Processor slow (> 5 s) → poll; never show final state until confirmed.
- Push "Card frozen" arrives while screen open → invalidate cards.
- Unfreeze attempted on blocked card → button hidden.
- Biometric cancelled → no request sent, toggle returns to current server state.
- Limit set to 0 means "disabled channel" — confirm with backend; show "ATM withdrawals off".

## 8. Acceptance checklist

- [ ] Only last 4 + expiry displayed; no PAN/CVV in UI, logs, Sentry breadcrumbs (CRD-1, TC-CRD-03).
- [ ] Freeze reflects processor status within 5 s; confirmation shown (TC-CRD-01).
- [ ] Unfreeze requires biometric/PIN (TC-CRD-02, DI-18).
- [ ] ATM, POS, e-commerce limits editable within API max; above max rejected (CRD-4, TC-CRD-04).
- [ ] PIN change via processor secure session only (CRD-3).
- [ ] Report lost is two-step, permanent, shows replacement reference (CRD-5, TC-CRD-05).
- [ ] Screenshots blocked on card screens (TC-CRD-06).
- [ ] Maestro `card-freeze.yaml` passes.

## 9. Open questions

| # | Question | Owner |
|---|---|---|
| FQ-10-1 | Does the processor offer a native SDK for PIN set, or only a hosted page? | Partner (E2) |
| FQ-10-2 | Replacement card: delivery address change in app or branch? Fee? | Product |
| FQ-10-3 | Card activation flow for a newly delivered card — Phase 1 scope? | Product |
