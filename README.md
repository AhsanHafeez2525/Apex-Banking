# Banking App

A full-featured mobile banking app for Pakistan (first market): digital onboarding with NADRA KYC,
Raast / IBFT transfers, bill payments, card controls, spending insights, and a back-office for operations and compliance.

> **Status:** planning. Documentation is in place; code scaffolding has not started.

## Stack at a glance

| Layer | Choice |
|---|---|
| Mobile | React Native + Expo + TypeScript, Expo Router, NativeWind, TanStack Query, Zustand |
| Backend | NestJS modular monolith (API + BullMQ workers) |
| Data | PostgreSQL (Drizzle ORM), Redis, S3 + KMS |
| Back-office | Next.js + shadcn/ui |
| Repo | pnpm workspaces + Turborepo |

Reasons for each choice are in [docs/decisions/](docs/decisions/).

## Documentation

| Doc | What it covers |
|---|---|
| [docs/product.md](docs/product.md) | Problem, users, goals, non-goals, phases, success metrics |
| [docs/requirements.md](docs/requirements.md) | P0/P1/P2 requirements, acceptance criteria, non-functional requirements |
| [docs/architecture.md](docs/architecture.md) | System design, modules, key flows, security, deployment |
| [docs/database.md](docs/database.md) | Data model, ledger, conventions, migrations |
| [docs/api.md](docs/api.md) | API conventions, auth, errors, Phase 1 endpoints |
| [docs/integrations.md](docs/integrations.md) | External services, adapters, failure handling |
| [docs/security.md](docs/security.md) | Threat model, security features from top apps, controls, incident response |
| [docs/testing.md](docs/testing.md) | Test strategy, functional and security test cases, performance, release gates |
| [docs/mvp-phase1/](docs/mvp-phase1/README.md) | Phase 1 build specs per feature (frontend, backend, testing, security) + design issues |
| [docs/decisions/](docs/decisions/) | Architecture Decision Records |
| [docs/research/](docs/research/) | Market research (PK / UK / US apps) and per-feature design |
| [CLAUDE.md](CLAUDE.md) | Rules and conventions for contributors and Claude Code |

## Repository layout

```
docs/       documentation and ADRs
src/        application code (apps/ and packages/ workspaces)
tests/      cross-app e2e, load, and contract tests
```

## Getting started

Scaffolding is not created yet. Once it is, local setup will be:

```bash
# prerequisites: Node LTS, pnpm, Docker, Xcode / Android Studio
pnpm install
docker compose -f src/infra/docker-compose.yml up -d   # Postgres, Redis, LocalStack
pnpm db:migrate
pnpm dev
```

## Contributing

- Read [CLAUDE.md](CLAUDE.md), especially the money and security rules.
- Significant technical changes need an ADR in `docs/decisions/`.
- Keep `docs/` in sync with the code in the same PR.
