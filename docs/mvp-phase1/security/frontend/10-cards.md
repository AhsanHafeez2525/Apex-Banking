# Frontend Security — 10 Debit Card Controls

**Requirements:** CRD-1 … CRD-5, AUTH-8 · **Screens:** 13 Card management; freeze/unfreeze confirm, limits editor, change PIN, report lost (missing parts, DI-18)
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/10-cards.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | View card (last 4, expiry, status), freeze/unfreeze, ATM/POS/e-commerce limits and international toggle, change/generate PIN through the processor's secure session, report lost (permanent block + replacement). |
| Data handled | Card ID, issuer token reference (server only), last 4, expiry, status, limits. **Never** PAN, CVV or card PIN in our app code or API. |
| Endpoints | `GET /v1/cards`, `POST /v1/cards/{id}/freeze|unfreeze|report-lost`, `PUT /v1/cards/{id}/controls`, `POST /v1/cards/{id}/pin-session` |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Info disclosure | PAN/CVV exposure | Dev displays PAN from an API | PCI scope, card fraud | Low | API never returns PAN; UI shows last 4 only | — (PCI) |
| 2 | Info disclosure | Card PIN captured | PIN entered in our RN view and logged | Card fraud | Medium | Card PIN entered only in the processor's secure session (hosted view / SDK); never in our components | — |
| 3 | Spoofing | Attacker unfreezes a frozen card | Stolen unlocked phone | Card misuse | Medium | Unfreeze, raising limits, enabling international require biometric/PIN + device signature; freeze is one tap (safe direction) | T1 |
| 4 | Tampering | Limits above bank maximum | Hook sends huge limit | Policy breach | Low | Server enforces max; client uses max from API | — |
| 5 | Repudiation | Report lost by mistake | Accidental tap | Card permanently blocked | Medium | Two-step confirmation with consequence text; suggest freeze instead | — |
| 6 | Info disclosure | Screenshots of card screen | Screen-sharing scam | Card details + name leak | Medium | `FLAG_SECURE` on card screens (AUTH-8) | T3 |
| 7 | Spoofing | Malicious PIN-session URL | Hooked response points to phishing page | PIN phishing | Low | PIN session opens only allowlisted processor host; no URL bar; TLS | T5 |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | Card list in memory only. Nothing card-related in AsyncStorage/MMKV. |
| CRYPTO | Device signature on unfreeze, controls change, report lost, pin-session. |
| AUTH | Freeze: no extra auth (lowering risk). Unfreeze / raise limit / enable international / report lost / change PIN: biometric or PIN. |
| NETWORK | Pinned. PIN-session host allowlisted and pinned if the processor SDK permits. |
| PLATFORM | `FLAG_SECURE` on card screens and the PIN-session view. If the processor offers only a web page, use an in-app browser with JavaScript bridges disabled (`react-native-webview` with `originWhitelist` = processor host, `javaScriptCanOpenWindowsAutomatically=false`, no `injectedJavaScript`, no `onMessage` handler), or the processor's native SDK. |
| CODE | Limit inputs bounded by `meta.max` from the API; integer minor units. Optimistic toggle UI must roll back on error and confirm only on server success (freeze effective ≤ 5 s confirmed by push). |
| PRIVACY | Cardholder name on the card art is acceptable; do not add phone/CNIC to card screens. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-CRD-01 | No PAN anywhere | Run all card flows; inspect traffic (debug proxy), storage, logs | Only last 4 + expiry; no PAN/CVV | P0 | TC-CRD-03 |
| TC-SEC-FE-CRD-02 | Screenshot | Screenshot / record card screen | Blocked / blank | P0 | TC-CRD-06 |
| TC-SEC-FE-CRD-03 | App switcher | Background on card screen | Overlay | P1 | TC-SEC-16 |
| TC-SEC-FE-CRD-04 | Unfreeze without auth | Frida skips biometric on unfreeze | No signature → 401 | P0 | TC-SEC-03 |
| TC-SEC-FE-CRD-05 | Freeze fast path | Tap freeze | Request sent at once; UI shows frozen after server ack | P0 | TC-CRD-01 |
| TC-SEC-FE-CRD-06 | Limit above max | Hook sends POS limit > max | Server rejects with max; UI shows max | P1 | TC-CRD-04 |
| TC-SEC-FE-CRD-07 | Report lost confirmation | Tap report lost | Two-step confirm with irreversible warning | P1 | TC-CRD-05 |
| TC-SEC-FE-CRD-08 | PIN never in our code | Static grep + Frida trace of our JS during change PIN | No PIN values in our JS layer | P0 | TC-CRD-03 |
| TC-SEC-FE-CRD-09 | PIN session host swap | Hook pin-session URL to another host | Refused | P0 | — |
| TC-SEC-FE-CRD-10 | WebView hardening | MobSF / manual on PIN WebView | JS bridge absent, file access off, origin allowlist | P0 | TC-SEC-19 |
| TC-SEC-FE-CRD-11 | IDOR | Other customer's card ID on freeze | 404 | P0 | TC-SEC-01 |
| TC-SEC-FE-CRD-12 | Toggle rollback | Server error on international toggle | Toggle returns to previous state | P1 | — |
| TC-SEC-FE-CRD-13 | Deep link | `app://cards/<id>/unfreeze` | Login + explicit confirmation + auth | P0 | TC-SEC-15 |
| TC-SEC-FE-CRD-14 | Mass assignment | Add `status: active` to controls PUT | 400 | P0 | TC-SEC-11 |

## 5. Design-related security notes

- **DI-18** — POS limit missing (CRD-4 needs ATM, POS, e-commerce). No confirm/auth for unfreeze, no report-lost confirmation, no change-PIN design. Add them; the change-PIN screen must be the processor's secure view, not our PIN pad.
- **DI-11** — Card and account both end in 4829 in the prototype; use distinct sample data.
- Toggle "E-Commerce & 3DS" implies we control 3DS; we only toggle e-commerce usage. Label "Online payments".

## 6. Release checklist (this feature)

- [ ] No PAN/CVV/card PIN in app, API, logs
- [ ] `FLAG_SECURE` on card and PIN-session views
- [ ] Auth for unfreeze / raise limits / international / report lost
- [ ] PIN-session host allowlist, hardened WebView or SDK
