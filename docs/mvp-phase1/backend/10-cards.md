# Backend 10 — Debit cards (view, freeze, PIN, limits, report lost)

**Phase:** 1 (P0) · **Requirements:** CRD-1, CRD-2, CRD-3, CRD-4, CRD-5 · **Module:** `cards`
**Related:** [../frontend/10-cards.md](../frontend/10-cards.md) · [../design-issues.md](../design-issues.md) (DI-18) · [../../integrations.md §2.6](../../integrations.md#26-cardprocessoradapter) · [../../security.md](../../security.md)

---

## 1. What

The `cards` module lets a customer manage the debit card issued by the partner's processor:

- **View (CRD-1):** last 4, expiry, status, network, cardholder name. **No PAN or CVV is ever stored, logged or returned** (CLAUDE.md rule 6). We hold only the processor's `issuer_token`.
- **Freeze / unfreeze (CRD-2):** effective at the processor within 5 s, confirmed by push.
- **Change / set PIN (CRD-3):** the backend only creates a short-lived processor PIN session; the PIN is entered in the processor's secure component and never reaches our servers.
- **Limits & toggles (CRD-4):** ATM, POS and e-commerce daily limits within bank maximums, plus e-commerce and international toggles. (DI-18: the design omitted the POS limit and the bank-maximum hint; the API returns `max` for each limit.)
- **Report lost (CRD-5):** permanent block + replacement request.

Card authorisations themselves are decided by the processor in Phase 1 using the controls we push (`setControls`). Card transactions reach our ledger as postings from the partner (see [15](15-ledger-and-money-core.md)).

## 2. Use cases

| # | Scenario | Result |
|---|---|---|
| UC-1 | Open Cards tab | Card list with masked data and controls |
| UC-2 | Freeze card | Processor status `frozen` < 5 s; push "Card frozen" |
| UC-3 | Unfreeze (requires biometric → device signature) | Active |
| UC-4 | Set POS limit above bank max | `422 LIMIT_ABOVE_MAXIMUM` with `meta.max` |
| UC-5 | Toggle international off | Processor control updated; security notification |
| UC-6 | Change PIN | `pin-session` token → processor SDK/WebView; result webhook → audit + notification |
| UC-7 | Report lost | Card `blocked_lost` (terminal), replacement request `requested` |
| UC-8 | Processor slow (> 5 s) | Request stays `processing`; final result by push; no state guessed |

## 3. Life cycle

### 3.1 Card status state machine

```
           issue (partner)                 freeze
 (none) ───────────────▶ inactive ──activate──▶ active ◀────────▶ frozen
                                              │      unfreeze      │
                                              └──── report lost ───┴──▶ blocked_lost (terminal)
                                              expiry ──▶ expired (terminal)
```

| From | To | Trigger | Processor call | Event |
|---|---|---|---|---|
| `active` | `frozen` | `POST /freeze` | `setStatus(token, 'frozen')` | `card.status_changed` |
| `frozen` | `active` | `POST /unfreeze` (signed) | `setStatus(token, 'active')` | `card.status_changed` |
| `active`/`frozen` | `blocked_lost` | `POST /report-lost` (signed) | `reportLost(token)` | `card.status_changed`, `card.replacement_requested` |
| any | `expired` | Daily sync from processor | — | `card.status_changed` |

Any other transition → `409 STATE_CONFLICT`. Card-control operations follow a small command machine stored in `card_operations`: `requested → processing → succeeded | failed`.

### 3.2 Sequence — freeze

```
App           CardsController     CardsService            DB                  CardProcessorAdapter
 | POST /v1/cards/{id}/freeze (Idempotency-Key, signature)
 |------------->|--------------->| load card (owned)
 |              |                | BEGIN insert card_operations(processing) COMMIT
 |              |                | setStatus(token,'frozen') (timeout 4 s) ------------->|
 |              |                |<--------------------------------------------- ok / error / timeout
 |              |                | BEGIN cards.status=frozen, op=succeeded, outbox(card.status_changed) COMMIT
 |<-------------| 200 { status: "frozen", operationId }
                outbox -> notifications (push "Card frozen"), audit, Redis control cache refresh
```

On timeout: response `202 { status: "processing", operationId }`; the `card-op-reconcile` job polls `getCard(token)` at 5 s, 15 s, 60 s and finalises. The app polls `GET /v1/cards/{id}` or waits for push.

## 4. UI contract

| UI element (corrected design DI-18) | API field |
|---|---|
| Card art with `•••• 4829`, expiry `09/29`, name | `last4`, `expiryMonth`, `expiryYear`, `embossedName`, `network` |
| Freeze switch (pending spinner while `processing`) | `status`, `pendingOperation` |
| E-commerce, International toggles | `controls.ecommerce`, `controls.international` |
| ATM / POS / E-commerce limit editors with "max Rs X" | `controls.limits.{atm,pos,ecommerce}.{amount,max}` |
| Change PIN | `POST /pin-session` |
| Report lost confirm sheet + replacement status | `POST /report-lost`, `replacement.status` |
| Screens with card details: FLAG_SECURE | (frontend) |

## 5. API

| Method | Path | Signed | Idempotent | Notes |
|---|---|---|---|---|
| GET | `/v1/cards` | — | — | Customer's cards |
| GET | `/v1/cards/{id}` | — | — | Detail incl. `pendingOperation` |
| POST | `/v1/cards/{id}/freeze` | ✓ | ✓ | |
| POST | `/v1/cards/{id}/unfreeze` | ✓ (after biometric) | ✓ | |
| PUT | `/v1/cards/{id}/controls` | ✓ | ✓ | Partial updates allowed |
| POST | `/v1/cards/{id}/pin-session` | ✓ | ✓ | Returns processor session; 3 per day |
| POST | `/v1/cards/{id}/report-lost` | ✓ | ✓ | Body `{ reason: "lost" \| "stolen" \| "damaged", deliveryAddressId? }` |
| POST | `/hooks/cards/events` | HMAC/mTLS | event id | Processor notifications: PIN changed, status, expiry |

### 5.1 Controls DTO

```ts
class LimitDto { @ValidateNested() @Type(() => MoneyDto) amount: MoneyDto; }
class UpdateCardControlsDto {
  @IsOptional() @IsBoolean() ecommerce?: boolean;
  @IsOptional() @IsBoolean() international?: boolean;
  @IsOptional() @ValidateNested() @Type(() => LimitDto) atmLimit?: LimitDto;
  @IsOptional() @ValidateNested() @Type(() => LimitDto) posLimit?: LimitDto;
  @IsOptional() @ValidateNested() @Type(() => LimitDto) ecommerceLimit?: LimitDto;
}
```

Server validates each limit `0 < amount ≤ bank maximum` from `limit_rules` (scope `card:<product>:<channel>`), never trusting a client `max`.

### 5.2 Card response

```json
{
  "id": "0193f8…",
  "accountId": "0193f1…",
  "last4": "4829", "expiryMonth": 9, "expiryYear": 2029,
  "embossedName": "HAMZA TARIQ", "network": "PAYPAK", "product": "debit_classic",
  "status": "active",
  "pendingOperation": null,
  "controls": {
    "ecommerce": true, "international": false,
    "limits": {
      "atm": { "amount": { "amount": "100000.00", "currency": "PKR" }, "max": { "amount": "200000.00", "currency": "PKR" } },
      "pos": { "amount": { "amount": "150000.00", "currency": "PKR" }, "max": { "amount": "500000.00", "currency": "PKR" } },
      "ecommerce": { "amount": { "amount": "50000.00", "currency": "PKR" }, "max": { "amount": "200000.00", "currency": "PKR" } }
    }
  },
  "replacement": null
}
```

`pin-session` response: `{ "sessionUrl": "https://pin.processor.example/…", "sessionToken": "…", "expiresAt": "…" }` — opened only inside the processor SDK or an isolated, pinned WebView; token single-use, TTL 120 s; never logged.

### 5.3 Errors

`404 NOT_FOUND` (not owned) · `409 STATE_CONFLICT` (e.g. unfreeze a lost card) · `409 OPERATION_IN_PROGRESS` · `422 LIMIT_ABOVE_MAXIMUM` (`meta.max`) · `401 INVALID_SIGNATURE` · `429 RATE_LIMITED` (PIN session > 3/day, freeze toggles > 20/h) · `503 UPSTREAM_UNAVAILABLE` (circuit open; nothing changed).

## 6. Data model

```sql
CREATE TABLE cards (
  id             uuid PRIMARY KEY,
  account_id     uuid NOT NULL,
  customer_id    uuid NOT NULL,
  issuer_token   text NOT NULL UNIQUE,          -- processor reference, not a PAN
  last4          char(4) NOT NULL CHECK (last4 ~ '^[0-9]{4}$'),
  expiry_month   smallint NOT NULL CHECK (expiry_month BETWEEN 1 AND 12),
  expiry_year    smallint NOT NULL,
  embossed_name  text NOT NULL,
  network        text NOT NULL,
  product        text NOT NULL,
  status         text NOT NULL CHECK (status IN ('inactive','active','frozen','blocked_lost','expired')),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cards_customer_idx ON cards (customer_id);

CREATE TABLE card_controls (
  card_id          uuid PRIMARY KEY REFERENCES cards(id),
  ecommerce        boolean NOT NULL DEFAULT true,
  international    boolean NOT NULL DEFAULT false,
  atm_limit        numeric(19,4) NOT NULL,
  pos_limit        numeric(19,4) NOT NULL,
  ecommerce_limit  numeric(19,4) NOT NULL,
  currency         char(3) NOT NULL DEFAULT 'PKR',
  version          bigint NOT NULL DEFAULT 0,
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE card_operations (
  id              uuid PRIMARY KEY,
  card_id         uuid NOT NULL REFERENCES cards(id),
  customer_id     uuid NOT NULL,
  type            text NOT NULL CHECK (type IN ('freeze','unfreeze','controls','pin_session','report_lost')),
  status          text NOT NULL CHECK (status IN ('requested','processing','succeeded','failed')),
  idempotency_key uuid NOT NULL,
  request         jsonb NOT NULL,                 -- desired state, no secrets
  processor_ref   text,
  failure_code    text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  completed_at    timestamptz,
  UNIQUE (customer_id, idempotency_key)
);
CREATE UNIQUE INDEX card_ops_one_inflight ON card_operations (card_id) WHERE status IN ('requested','processing');

CREATE TABLE card_replacements (
  id uuid PRIMARY KEY, old_card_id uuid NOT NULL REFERENCES cards(id), reason text NOT NULL,
  status text NOT NULL CHECK (status IN ('requested','in_production','dispatched','delivered','cancelled')),
  processor_ref text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
```

Partial unique index `card_ops_one_inflight` stops concurrent freeze/unfreeze races. A CI check (TC-CRD-03) greps schema, logs and API snapshots for 13–19-digit card-number patterns.

**Redis:** `card:ctl:{cardId}` (controls cache for Phase 2 JIT, refreshed on change), `rl:pinsess:{customerId}` (24 h), `rl:cardtoggle:{customerId}` (1 h).

## 7. Module internals

```
modules/cards/
  cards.module.ts  cards.controller.ts  card-webhooks.controller.ts
  cards.service.ts  card-controls.service.ts  card-operations.service.ts
  cards.repository.ts  card-operations.repository.ts
  card.state-machine.ts
  dto/  events/ card-status-changed.event.ts, card-controls-changed.event.ts
  jobs/ card-op-reconcile.processor.ts  card-sync.processor.ts (daily: status, expiry, new cards)
integrations/card-processor/
  card-processor.adapter.ts  partner-processor.adapter.ts  card-processor.mock.ts
```

- Account opening (`account.opened`) → listener requests card issue from the processor and inserts `cards` with status `inactive`.
- Mock: tokens ending `slow` respond after 6 s (tests the `processing` path); `fail` returns error; PIN session returns a local fake URL.
- Card-control changes and freezes are **security-relevant**: they always produce a notification that cannot be disabled (NOT-3).

## 8. Failure handling

| Failure | Behaviour |
|---|---|
| Processor timeout | `202 processing`; reconcile job; final state only from processor |
| Processor error | Operation `failed`; card unchanged; `503 UPSTREAM_UNAVAILABLE` with friendly message |
| Second request while one in flight | `409 OPERATION_IN_PROGRESS` |
| Webhook duplicates | `UNIQUE (source, event_id)` in `inbound_events` |
| Processor and DB disagree (daily sync) | Processor wins for status; alert to ops |

## 9. Observability & audit

Metrics: `card_op_latency_ms{type}` (SLO freeze p95 < 5 s), `card_op_total{type,status}`. Audit every operation (`card.frozen`, `card.unfrozen`, `card.controls_changed` with old/new values, `card.pin_session_created`, `card.reported_lost`). Logs never include `issuer_token` in full (last 6 chars only) or session tokens.

## 10. Acceptance checklist

- [ ] Freeze < 5 s + push (TC-CRD-01); unfreeze with biometric signature (TC-CRD-02)
- [ ] No PAN/CVV anywhere (TC-CRD-03)
- [ ] Limit above max rejected with max (TC-CRD-04)
- [ ] Report lost → terminal + replacement (TC-CRD-05)
- [ ] BOLA 404 on card routes (TC-SEC-01); unsigned unfreeze 401 (TC-SEC-03)
- [ ] Security notification on control change (TC-NOT-03)

## 11. Open questions

- Card issuer/processor (E2) and whether controls are applied in real time on their side.
- Card network (PayPak / UnionPay / Visa / Mastercard) and whether PIN set uses SDK or hosted page.
- Replacement card fee and delivery address capture (profile address vs. new).
