# ADR-0006: Go-to-market: partner bank model, Pakistan first

**Status:** Proposed (needs business sign-off)
**Date:** 2026-11-17
**Deciders:** Founders / Business, Compliance, Engineering lead

## Context
Holding deposits and accessing Raast, 1LINK and card networks requires a banking licence. In Pakistan,
SBP digital bank licences take a long time and a lot of capital. UK and US launches would need entirely
different partners, rails and compliance. The research focused on Pakistani rails (Raast, 1LINK, NADRA).

## Decision (proposed)
1. Launch in **Pakistan first**.
2. Operate through a **licensed partner bank**. The partner holds the licence, customer deposits and network access;
   we provide the app, onboarding, ledger mirror, risk controls and back-office.
3. Keep rails, KYC and core banking behind adapters, so that UK/US (Faster Payments / ACH, BaaS partners) can
   be added later without changing the core.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **Partner bank, Pakistan (proposed)** | Fastest legal route to market; rails and licence come from the partner | Depends on the partner's API quality and commercial terms; shared control over the product |
| Own SBP digital bank licence | Full control, keeps all the economics | Years and large capital; out of scope for an MVP |
| UK or US first via BaaS | Mature BaaS market, better APIs | Different market from our research and team; heavy compliance (FCA / US state licences) |
| White-label app for an existing bank | Clear buyer, lower regulatory burden | We become a vendor, not a product; roadmap set by the client |

## Consequences
- Easier: legal launch path, access to Raast / 1LINK / cards.
- Harder: integration quality depends on the partner (see requirements E1). We must keep our ledger reconciled with
  the partner's core banking every day.
- Revisit: own licence once scale justifies it; UK/US expansion as a separate ADR.

## Action items
1. [ ] Shortlist partner banks and compare their APIs (real-time vs. batch, Raast and card support).
2. [ ] Confirm conventional vs. Islamic (product.md Q2).
3. [ ] Confirm hosting approval under SBP cloud rules (product.md Q4).
