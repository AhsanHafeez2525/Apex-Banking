# Backend Security — 10 Debit Cards

**Features:** CRD-1…CRD-5 · **Modules:** `cards`, `integrations/card-processor` · **Phase:** 1 (P0)
**Related:** [security.md §7 (PAN)](../../../security.md#7-data-protection) · [backend spec](../../backend/10-cards.md) · [integrations.md §2.6](../../../integrations.md) · [testing.md §6](../../../testing.md#6-security-test-cases)

---

## 1. Scope

Endpoints: `GET /v1/cards`, `POST /v1/cards/{id}/freeze|unfreeze|report-lost`, `PUT /v1/cards/{id}/controls`, `POST /v1/cards/{id}/pin-session`.

| Data | Class | Storage |
|---|---|---|
| Issuer token | Sensitive | `cards.issuer_token` (encrypted) |
| Last 4, expiry month/year | Low | `cards` |
| PAN, CVV, PIN | **PCI — never stored, processed or logged by us** | Processor only |
| Controls (ATM/POS/e-com limits, international, e-com toggles) | Config | `card_controls`, Redis cache |
| PIN session URL/token | Secret | Returned once, TTL per processor (≤ 5 min) |

## 2. Threat model

| STRIDE | Threat | Example | Maps to | OWASP API 2023 |
|---|---|---|---|---|
| Info disclosure | PAN leakage through our API/logs | Processor response logged verbatim | T10 | API3, API8 |
| Tampering | Attacker unfreezes victim card | Stolen session | T1 | API2 |
| Tampering | Limit above bank maximum | `atmLimit: 9999999` | T6 | API3 |
| Info disclosure | BOLA on cards | Freeze other customer's card (DoS) / read last4 | T7 | API1 |
| Tampering | Unblock a reported-lost card | `unfreeze` on `lost` card | T6 | API5 BFLA / state |
| Spoofing | PIN session hijack | PIN session URL leaked | T5 | API2 |
| DoS | Processor flooding | Toggle freeze 1000× | T12 | API4 |

## 3. Required server controls

| # | Control | Implementation | ASVS |
|---|---|---|---|
| C1 | No PAN | Processor adapter maps responses to an allow-list DTO (`token, last4, expiry, status`); any 13–19-digit Luhn-valid string in outbound logs is masked by logger; DB CHECK-free design (no PAN column exists) | PCI DSS 3.x |
| C2 | BOLA | `cards JOIN accounts JOIN account_holders WHERE customer_id = :me` → 404 | V4.2.1 |
| C3 | Signatures | freeze: JWT + device; **unfreeze, controls change, report-lost, pin-session** require `X-Device-Signature` (biometric/PIN on device) | V2.x |
| C4 | State machine | `active ⇄ frozen`; `active|frozen → lost` (terminal); `lost` cannot be unfrozen → 409 `STATE_CONFLICT` | V1.x |
| C5 | Controls validation | Limits are decimal strings within bank maximums from `limit_rules`; error returns maximum allowed | V5.1 |
| C6 | Idempotency | `report-lost` requires Idempotency-Key (creates replacement request) | — |
| C7 | Processor call | Freeze applied at processor synchronously (target < 5 s); DB status changes only after processor ack; on timeout → status `freeze_pending` and retry status; push confirmation | V10.x |
| C8 | PIN session | Server requests a one-time processor session bound to card token; returned URL/token never logged; TTL ≤ 5 min; PIN entered in processor's secure UI/SDK | PCI |
| C9 | Rate limits | Card actions 20/hour/customer | V11.1 |
| C10 | Notifications | Freeze/unfreeze/lost/limit change → push (+ SMS for lost/limit change, NOT-3) | — |
| C11 | Audit | `card.frozen`, `card.unfrozen`, `card.reported_lost`, `card.controls_changed`, `card.pin_session_created` | V7.2 |

## 4. Security test cases

| ID | Attack / scenario | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-BE-CRD-01 | No PAN anywhere | Run all card flows; grep DB dump, logs, API responses for test PAN/Luhn pattern | Only token + last4 | P0 | TC-CRD-03 |
| TC-SEC-BE-CRD-02 | BOLA freeze | A freezes B's card | 404; B's card unchanged | P0 | TC-SEC-01 |
| TC-SEC-BE-CRD-03 | BOLA list | A lists cards | Only A's | P0 | TC-SEC-01 |
| TC-SEC-BE-CRD-04 | Unfreeze without signature | Omit signature | 401 | P0 | TC-SEC-03 |
| TC-SEC-BE-CRD-05 | Unfreeze lost card | Report lost then unfreeze | 409 | P0 | — |
| TC-SEC-BE-CRD-06 | Limit above max | POS limit > bank max | 422 with max | P1 | TC-CRD-04 |
| TC-SEC-BE-CRD-07 | Limit format | `-1`, `1e9`, numeric type | 400 | P1 | TC-SEC-10 |
| TC-SEC-BE-CRD-08 | Mass assignment | `{ status: "active", last4 }` on controls PUT | 400 | P0 | TC-SEC-11 |
| TC-SEC-BE-CRD-09 | Report-lost idempotency | Same key ×3 | One block, one replacement request | P0 | TC-CRD-05 |
| TC-SEC-BE-CRD-10 | PIN never through us | Inspect pin-session flow traffic | No PIN in our API requests/responses | P0 | — |
| TC-SEC-BE-CRD-11 | PIN session URL in logs | grep logs | Absent | P0 | TC-SEC-09 |
| TC-SEC-BE-CRD-12 | Processor timeout | Mock timeout on freeze | Not shown as active/unfrozen; retried; user notified of final state | P1 | TC-CRD-01 |
| TC-SEC-BE-CRD-13 | Flooding | 21 actions/hour | 429 | P1 | TC-SEC-12 |
| TC-SEC-BE-CRD-14 | Processor response with PAN | Mock returns `pan` field | Dropped by DTO mapper; masked in logs | P0 | — |

## 5. Monitoring & detection

- Alerts: unfreeze shortly after new-device login, lost reports spike, processor latency > 5 s.
- Kill switch: disable card control changes (freeze stays always available).

## 6. Release checklist

- [ ] PCI scope assessment confirms no CHD touches our systems
- [ ] Logger Luhn masking enabled
- [ ] Processor mTLS credentials in Secrets Manager
