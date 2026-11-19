# ADR-0005: Repository: pnpm + Turborepo monorepo under `src/`

**Status:** Accepted
**Date:** 2026-11-17
**Deciders:** Engineering lead

## Context
The mobile app, admin web and API share types, validation schemas, money utilities and the generated API client.
The repository already has a top-level layout of `docs/`, `src/` and `tests/`.

## Decision
One repository, with **pnpm workspaces + Turborepo**. Workspaces live under `src/`:

```
src/apps/{mobile,api,admin,risk-service}
src/packages/{api-client,shared,eslint-config,tsconfig}
src/infra/{terraform,docker-compose.yml}
```

Unit and integration tests sit next to each app. `tests/` at the root holds cross-app e2e (Maestro), load (k6)
and contract tests.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **Monorepo (chosen)** | A breaking API change fails the mobile build at compile time; one PR can change API + app + docs; shared tooling | CI needs caching (Turborepo) to stay fast |
| Separate repos per app | Independent access control and releases | Version drift, published packages needed for shared code, cross-repo PRs |
| Nx instead of Turborepo | More features (generators, graph) | Heavier; Turborepo is enough at this size |

## Consequences
- Easier: type-safe contract between app and API; consistent lint/test setup.
- Harder: repo-wide access, so secrets must never be committed (pre-commit secret scanning).
- Note: the research doc's folder tree shows `apps/` at the root; in this repo it is `src/apps/`, to keep the agreed top-level layout.
