# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository.

## What this project is

A full-featured mobile banking app: a React Native (Expo) client, a NestJS modular-monolith API on PostgreSQL,
and a Next.js back-office. Launch market is **Pakistan** (assumption, see
[ADR-0006](docs/decisions/0006-partner-bank-model-pakistan-first.md)); UK/US are later options.

Status: **planning / pre-code**. Only the docs exist so far; `src/` is empty.

## Where to look first

| Need | Read |
|---|---|
| Why we are building this, scope, phases | [docs/product.md](docs/product.md) |
| What exactly to build (P0/P1/P2, acceptance criteria, NFRs) | [docs/requirements.md](docs/requirements.md) |
| System design, modules, data flow | [docs/architecture.md](docs/architecture.md) |
| Tables, ledger model, DB rules | [docs/database.md](docs/database.md) |
| API conventions and endpoints | [docs/api.md](docs/api.md) |
| Third-party services and adapters | [docs/integrations.md](docs/integrations.md) |
| Threat model, security controls, incident response | [docs/security.md](docs/security.md) |
| Test strategy, test cases (TC-*), release gates | [docs/testing.md](docs/testing.md) |
| Why a technology was chosen | [docs/decisions/](docs/decisions/) |
| Market research, per-feature design | [docs/research/banking-apps-research.md](docs/research/banking-apps-research.md) |
| **Phase 1 build specs** (per feature: frontend, backend, testing, security) | [docs/mvp-phase1/](docs/mvp-phase1/README.md) |
| Known design problems and their fixes (DI-xx) | [docs/mvp-phase1/design-issues.md](docs/mvp-phase1/design-issues.md) |

## Tech stack (decided)

- **Mobile:** React Native + Expo (dev builds) + TypeScript + Expo Router
- **UI:** NativeWind + react-native-reusables, Reanimated, Gesture Handler, FlashList, victory-native
- **State:** TanStack Query (server state) + Zustand (client/session state only)
- **Forms:** react-hook-form + zod
- **API client:** axios + orval (generated from the backend OpenAPI spec)
- **Backend:** NestJS (Node.js LTS, TypeScript), modular monolith; separate `main.ts` (API) and `worker.ts` (jobs)
- **DB:** PostgreSQL 16+ with Drizzle ORM; Redis (OTP, sessions, cache); BullMQ (jobs); S3 + KMS (files)
- **Admin:** Next.js + shadcn/ui
- **Repo:** pnpm workspaces + Turborepo

## Repository layout (target)

```
CLAUDE.md  README.md
docs/                     product, requirements, architecture, database, api, integrations
  decisions/              ADRs (NNNN-title.md)
  research/               research PDF/MD + generator scripts
src/
  apps/mobile/            React Native (Expo)
  apps/api/               NestJS API + workers
  apps/admin/             Next.js back-office
  apps/risk-service/      Python FastAPI (Phase 3)
  packages/api-client/    generated from OpenAPI
  packages/shared/        shared types, zod schemas, money utils
  infra/                  terraform, docker-compose
tests/                    cross-app tests: e2e (Maestro), load (k6), contract
```

Full trees for mobile and backend: section 8 of the research doc.

## Non-negotiable rules (money & security)

These come before speed, style, or convenience. If a change would break one, stop and ask.

1. **Money is never a float.** DB: `NUMERIC(19,4)` + `currency CHAR(3)`. App: integer minor units or dinero.js.
2. **Double-entry ledger.** Balances change only through `journal_entries` + `postings` whose amounts sum to zero.
   Never `UPDATE` a balance directly outside `LedgerService`.
3. **Every money-moving write requires an `Idempotency-Key`** header, stored with a UNIQUE constraint.
4. **Transactional outbox.** Business change and its event are written in the same DB transaction.
5. **State machines** for payments, KYC, and challenges. No ad-hoc status strings.
6. **Never store card PAN or CVV.** Only the issuer token + last 4 digits.
7. **Never log secrets or PII** (CNIC, full account numbers, OTPs, tokens). Use the masking logger.
8. **Audit log is append-only.** No UPDATE/DELETE on `audit_logs`.
9. **Modules don't read each other's tables.** Call the owning module's service or consume its event.
10. **Sensitive mobile data** goes in `expo-secure-store` / Keychain, never AsyncStorage or MMKV.

## Conventions

- **UI & Design Prompts:** Whenever working on UI, UX, screens, frontend styling, or components, **`ui-ux-pro-max`** and **`expo-ui`** skills **MUST** be loaded and applied alongside `expo-design-system`.
- **No Arrow Icons on Buttons:** Never add arrow icons or glyphs (`ArrowRight`, `->`, `→`) inside buttons or action CTAs. Keep button labels clean, centered, and self-contained.
- TypeScript strict mode everywhere. No `any` in domain code.
- Backend module shape: `x.controller.ts`, `x.service.ts`, `x.repository.ts`, `dto/`, `events/`, `x.module.ts`.
- Mobile: routes in `src/app/` only; logic lives in `src/features/<feature>/` (`api/`, `components/`, `hooks/`, `schemas.ts`).
  Full rules: "Folder structure rules" below.
- API: REST, JSON, `/v1` prefix, camelCase fields, RFC 9457 problem+json errors (see [docs/api.md](docs/api.md)).
- DB: snake_case tables and columns, UUIDv7 primary keys, `created_at`/`updated_at` as `timestamptz`.
- Migrations are SQL files reviewed in PRs; never edit an applied migration.
- New technology or pattern → write an ADR in `docs/decisions/` first.

## Folder structure rules (frontend & backend)

Put new code where these rules say. If a file doesn't fit any rule, stop and ask rather than inventing a folder.
Feature names match the Phase 1 specs in [docs/mvp-phase1/](docs/mvp-phase1/README.md) (`onboarding`, `kyc`, `auth`,
`accounts`, `statements`, `beneficiaries`, `transfers`, `bills`, `cards`, `insights`, `notifications`, `support`).

### Mobile app: `src/apps/mobile/`

```
src/apps/mobile/
  src/
    app/                          # Expo Router ROUTES ONLY: every file is a screen; no logic, no API calls
      _layout.tsx                 # providers: QueryClient, theme, RASP gate, session gate, privacy overlay
      (auth)/                     # welcome, login, otp, new-device, locked
      (onboarding)/               # phone, otp, consent, cnic-front, cnic-back, review, selfie, kyc-status, device, pin, biometrics
      (tabs)/                     # _layout.tsx (5 tabs), home, transfer, cards, insights, profile
      transfer/  bills/  cards/  statements/  beneficiaries/  notifications/  support/  settings/
    features/<feature>/           # ALL business logic for one feature
      api/queries.ts              # TanStack Query hooks (useQuery / useInfiniteQuery) + query keys
      api/mutations.ts            # useMutation hooks; money-moving ones create and keep the Idempotency-Key
      components/                 # UI used only by this feature
      hooks/                      # feature hooks (useTransferFlow, useBiometricLogin)
      screens/                    # screen bodies rendered by app/ routes (one folder per complex screen)
      schemas.ts                  # zod schemas (forms + API response guards)
      types.ts
    components/ui/                # shared design-system primitives: button, input, sheet, amount-text, pin-pad, list-row, skeleton
    lib/
      api/                        # client.ts (axios), interceptors.ts (auth, refresh, signing, problem+json), generated/ (orval)
      security/                   # pinning, rasp, secure-storage, device-keys, biometrics, screen-capture
      money.ts                    # formatting + parsing; strings/minor units only, never floats
      i18n/                       # en.json (+ ur.json later); no hardcoded user-facing strings
    stores/                       # Zustand: session.store.ts, ui.store.ts. NO tokens, PINs, CNIC or account numbers
    theme/                        # tokens only: colors, spacing, typography, radius, shadows, motion, gradients, index.ts
  assets/                         # fonts (Inter), images, lottie
  app.config.ts  eas.json  orval.config.ts
```

Rules:
1. `src/app/` holds routes only. A route file reads params and renders `features/<x>/screens/...`. Nothing else lives there.
2. Organise by **feature**, not by file type. A feature never imports another feature's internals; shared code moves to `components/ui`, `lib/` or `packages/shared`.
3. Promote a component to `components/ui/` only when 2+ features use it and it has a clear name (Button, AmountText). Until then it stays in the feature.
4. Every visual value comes from `src/theme/` (the design system in `docs/design/` + fixes in `docs/mvp-phase1/design-issues.md`). No raw hex, font size or spacing numbers in screens.
5. Server data is in TanStack Query only; Zustand only for client/session UI state. Secrets go in `lib/security/secure-storage.ts` (expo-secure-store).
6. Never call axios directly from a component; use the generated client through `features/<x>/api/`.
7. Files are kebab-case (`amount-text.tsx`); one named export per component; tests sit next to the file (`amount-text.test.tsx`). Maestro flows live in `tests/e2e/`.
8. Platform differences: `Platform.select` for small ones, `x.ios.tsx` / `x.android.tsx` (with a default `x.tsx`) for big ones.

### Admin web: `src/apps/admin/`

```
src/apps/admin/src/
  app/(auth)/login/            app/(dashboard)/{customers,kyc-review,approvals,alerts,complaints,audit,content}/
  features/<feature>/{api,components,schemas.ts}     components/ui/ (shadcn)     lib/{api,auth,rbac}
```
Same feature rules as mobile. RBAC is enforced by the API; hiding a button in the UI is never the security control.

### Backend API: `src/apps/api/`

```
src/apps/api/
  src/
    main.ts  worker.ts  app.module.ts         # main = HTTP API, worker = BullMQ processors + outbox relay
    config/                                    # zod-validated env schema, one config per concern
    common/
      guards/                                  # jwt, device-signature, challenge (step-up), roles, admin-ip
      interceptors/                            # idempotency, audit-log, logging (masking), timeout
      filters/                                 # all errors -> RFC 9457 problem+json
      decorators/  pipes/                      # @CurrentCustomer, @Idempotent, validation pipe (whitelist + forbidNonWhitelisted)
      money/                                   # Money value object (decimal string + currency)
    infrastructure/
      database/                                # drizzle client, schema/<module>.ts, transaction helper
      redis/  queue/  storage/                 # Redis, BullMQ, S3 pre-signed URLs
      outbox/                                  # outbox writer (same tx) + relay
      crypto/                                  # KMS envelope encryption + HMAC hashing for PII
    modules/<module>/                          # one folder per module (architecture.md §4)
      <module>.module.ts
      <module>.controller.ts                   # HTTP only: DTO in, DTO out, no business logic
      <module>.service.ts                      # business logic; the only public API of the module
      <module>.repository.ts                   # the only place that queries this module's tables
      <module>.state-machine.ts                # if the module has statuses (payments, kyc, challenges, cards)
      dto/                                     # request/response DTOs with class-validator + @nestjs/swagger
      events/                                  # event payload types this module publishes
      jobs/                                    # BullMQ processors run by worker.ts
    integrations/<vendor>/                     # <x>.adapter.ts (interface + DI token), <x>.real.ts, <x>.mock.ts
  drizzle/                                     # SQL migrations, reviewed; never edit an applied one
  test/{unit,integration,e2e}/<module>/        # Testcontainers for integration; supertest for e2e
```

Rules:
1. One module = one business capability; it owns its tables. Other modules call its **service** or consume its **outbox event**; they never import its repository or schema.
2. Controllers stay thin; services hold the logic; repositories hold all SQL (and every query is scoped to the caller: `WHERE customer_id = :me`).
3. Only `modules/ledger` writes `journal_entries`, `postings` and `account_balances`.
4. External systems only through `integrations/<vendor>/` behind an interface + injection token; every adapter has a mock used locally and in tests.
5. No circular module imports. If two modules need each other, use an event or move the shared piece to `common/`.
6. Background work goes in `modules/<m>/jobs/` and is registered in `worker.ts`, never run inside an HTTP request.
7. Shared types and zod schemas used by mobile, admin and API live in `src/packages/shared`; the API client is generated into `src/packages/api-client` (never edited by hand).
8. Files are kebab-case with a role suffix (`transfer.service.ts`, `create-transfer.dto.ts`, `raast.adapter.ts`).

### Docs for new features

A new feature gets four files with the same slug: `docs/mvp-phase1/frontend/`, `backend/`, `testing/{frontend,backend}/`
and `security/{frontend,backend}/` (or the matching folder for its phase). Design problems found while building go in
`design-issues.md` with the next DI number.

## Commands (to be filled in once scaffolding exists)

```bash
pnpm install
pnpm dev            # turbo: api + mobile + admin
pnpm test           # unit + integration
pnpm lint
pnpm db:migrate
```

## Testing expectations

Full plan and test case IDs: [docs/testing.md](docs/testing.md). New features add their TC-* cases there.

- Ledger and payments: integration tests against real Postgres (Testcontainers), including concurrency
  (two transfers racing on the same account) and idempotent retries.
- Every endpoint: e2e test for the happy path plus auth failure.
- Mobile: RNTL for components, Maestro flows for login → transfer.

## Keeping docs current

When a decision changes, update the relevant `docs/*.md` and add or supersede an ADR in the same PR.
To regenerate the research PDF/MD, see [docs/research/](docs/research/).
