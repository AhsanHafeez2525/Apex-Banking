# Frontend Security — 12 Notifications (Push, Inbox, Security Alerts)

**Requirements:** NOT-1, NOT-2, NOT-3 · **Screens:** Notification inbox (missing, DI-22), bell entry on Home (DI-10)
**Related:** [security.md](../../../security.md) · [frontend spec](../../frontend/12-notifications.md) · [testing.md §6](../../../testing.md#6-security-test-cases) · [design issues](../../design-issues.md)

## 1. Scope

| Item | Detail |
|---|---|
| Feature | Register push token, receive transaction and security alerts, 90-day inbox, tap to open related screen. Security alerts cannot be disabled. |
| Data handled | Expo/FCM/APNs push token, notification titles/bodies (may include amounts), deep-link targets. |
| Endpoints | `POST /v1/push-tokens`, `GET /v1/notifications` |

## 2. Threat model (STRIDE)

| # | STRIDE | Threat | Scenario | Impact | Likelihood | Control | security.md |
|---|---|---|---|---|---|---|---|
| 1 | Info disclosure | Sensitive data on lock screen | Push shows full account and balance | Privacy leak to bystanders | High | Push body: amount + masked counterparty only, never balance, OTP or full account | — |
| 2 | Spoofing | Push used for phishing | Push contains URL to an external site | Credential theft | Medium | App ignores external URLs in payloads; only internal route IDs from an allowlist | T2 |
| 3 | Tampering | Deep link in push executes action | `data.route = transfer?amount=` | Unwanted action | Low | Push routes open screens only; any action needs user confirmation + auth | T2 |
| 4 | Spoofing | Push token hijack | Token registered to another customer | Alerts go to attacker | Low | Token registered with authenticated session + device ID; re-registered on login; deleted on logout | T1 |
| 5 | Repudiation | User disables security alerts | Settings toggle | Missed ATO signal | Medium | Security alerts not toggleable (NOT-3) | T1 |
| 6 | Info disclosure | Inbox cached on disk | Persisted cache | Leak | Medium | Memory-only | T10 |

## 3. Required client controls (MASVS)

| MASVS | Control |
|---|---|
| STORAGE | Push token can be kept in memory/secure-store; inbox not persisted. |
| NETWORK | Pinned. |
| PLATFORM | `expo-notifications` handler validates `data.type` and `data.id` against an allowlist; unknown → open inbox. iOS: the app cannot force a redacted lock-screen version, so payloads never contain more than amount + masked counterparty, and onboarding copy recommends "Show Previews: When Unlocked"; Android: `VISIBILITY_PRIVATE` channel for transaction alerts with a public redacted version ("You have a new transaction"). Separate Android channels: `security` (high importance, cannot be muted in-app), `transactions`. |
| CODE | Never render notification body as HTML. Ask notification permission after login with explanation, not at first launch. |
| PRIVACY | Public lock-screen version redacted on Android; body never includes balance. |

## 4. Security test cases

| ID | Scenario / attack | Steps | Expected | P | Linked |
|---|---|---|---|---|---|
| TC-SEC-FE-NOT-01 | Lock-screen content | Receive a transaction alert on a locked device | Android: redacted public version; no balance/full account on either OS | P0 | — |
| TC-SEC-FE-NOT-02 | External URL in payload | Send test push with `url: https://evil` | Ignored; inbox opened | P0 | TC-SEC-15 |
| TC-SEC-FE-NOT-03 | Action deep link | Push with `route: transfer?amount=50000` | Opens transfer screen empty, or ignored; no prefill | P0 | TC-SEC-15 |
| TC-SEC-FE-NOT-04 | Logged-out tap | Tap notification while logged out | Login first | P0 | TC-SEC-15 |
| TC-SEC-FE-NOT-05 | Token on logout | Logout; send push to old token | Server deleted token; no delivery | P1 | — |
| TC-SEC-FE-NOT-06 | Security alert toggle | Look for a way to disable security alerts | Not available | P0 | TC-NOT-03 |
| TC-SEC-FE-NOT-07 | Inbox IDOR | Hook notifications request with another customer's ID | Only own notifications | P0 | TC-SEC-01 |
| TC-SEC-FE-NOT-08 | Inbox persistence | Inspect sandbox | No inbox data on disk | P1 | TC-SEC-08 |
| TC-SEC-FE-NOT-09 | HTML in body | Push body with `<b>` / script | Rendered as text | P1 | TC-SEC-10 |
| TC-SEC-FE-NOT-10 | Permission timing | First launch | No permission prompt before login | P2 | — |
| TC-SEC-FE-NOT-11 | Token registration auth | Hook `POST /push-tokens` without device signature/token | 401 | P1 | TC-SEC-02 |
| TC-SEC-FE-NOT-12 | Spoofed local notification | Another app cannot post to our channels (Android) | Verified by OS sandbox; documented | P2 | — |

## 5. Design-related security notes

- **DI-10 / DI-22** — No inbox screen and no bell on Home. Required for NOT-2.
- **DI-21** — Screen 42 says "Real-time Push & SMS · Mandatory SBP 10s rule · ALWAYS ON". Only **security** alerts are mandatory in-app (NOT-3); the "SBP 10s rule" wording is not a regulation name — use plain copy confirmed by compliance.

## 6. Release checklist (this feature)

- [ ] Payload route allowlist; no external URLs
- [ ] Android private visibility + redacted public version
- [ ] Security alerts non-optional
- [ ] Token deleted on logout
