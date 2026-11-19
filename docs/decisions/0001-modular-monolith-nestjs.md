# ADR-0001: Backend: NestJS modular monolith

**Status:** Accepted
**Date:** 2026-11-17
**Deciders:** Engineering lead, Product owner

## Context
We need a backend for a banking app built by a small team. Money movement needs the ledger and payment
state to change atomically. The mobile app is TypeScript. Banks traditionally use Java; fintechs often use
Node, Go or Kotlin. We need to ship Phase 1 quickly without blocking later scale.

## Decision
Build the backend as a **NestJS (TypeScript) modular monolith**, with two entry points: `main.ts` (HTTP API)
and `worker.ts` (BullMQ jobs, outbox relay). Module boundaries are enforced as described in
[architecture.md §4](../architecture.md#4-module-boundaries).

## Options considered

### Option A: NestJS modular monolith (chosen)
| Dimension | Assessment |
|---|---|
| Complexity | Low–Med |
| Cost | Low (one deployable, two processes) |
| Scalability | Horizontal scaling of stateless API/workers; modules can be extracted later |
| Team familiarity | High (same language as the mobile app) |

**Pros:** shared types with mobile/admin through OpenAPI and shared packages; DI, guards, interceptors fit
auth/idempotency/audit; local DB transactions across ledger + payments; one pipeline.
**Cons:** Node is single-threaded for CPU-heavy work (PDFs, ML), so that work goes to workers or a Python service. Less common in traditional banks than Java.

### Option B: Java / Kotlin Spring Boot monolith
Complexity: Med · Cost: Med · Scalability: High · Team familiarity: Low–Med

**Pros:** industry standard in banking, strong transaction management, mature ecosystem.
**Cons:** a second language next to TypeScript, slower iteration for a small team, no shared types with the app.

### Option C: Microservices from day 1
Complexity: High · Cost: High · Scalability: High · Team familiarity: Low

**Cons:** distributed transactions (sagas) for every transfer, heavy ops burden, and slower delivery, while we do not yet have the scale that would justify it.

## Trade-off analysis
Correctness of money is easiest when the ledger and payment state live in one database transaction, which favours a
monolith. TypeScript across the stack outweighs Spring's banking pedigree for this team. Option B becomes better if the product is sold to banks that require Java stacks.

## Consequences
- Easier: atomic money operations, shared types, simple deploys, fast onboarding.
- Harder: we must protect module boundaries ourselves (lint rules, code review).
- Revisit: extract `cards` authorization (latency) or `notifications` (volume) when the triggers in
  [architecture.md §10](../architecture.md#10-scaling-path-what-wed-revisit) are hit.

## Action items
1. [ ] Scaffold `src/apps/api` with `main.ts` + `worker.ts`.
2. [ ] Add an ESLint boundary rule (e.g. `eslint-plugin-boundaries`) to block cross-module repository imports.
