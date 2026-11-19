# Commands

## Setup (one time)

```bash
pnpm install                                           # install all workspace dependencies
docker compose -f src/infra/docker-compose.yml up -d   # start Postgres, Redis, LocalStack
pnpm db:migrate                                        # run database migrations
```

## Run everything at once

```bash
pnpm dev                        # turbo runs api + mobile + admin in parallel
```

## Run individually

### Backend API (NestJS on port 3000)

```bash
pnpm --filter @banking/api dev           # API with hot reload
pnpm --filter @banking/api start:worker  # BullMQ worker (separate terminal)
```

### Admin web (Next.js on port 3001)

```bash
pnpm --filter @banking/admin dev
```

### Mobile (Expo dev client)

```bash
pnpm --filter @banking/mobile dev        # starts Expo dev server
# then press:
#   a → open Android emulator
#   i → open iOS simulator
```

### Mobile platform-specific builds (EAS)

```bash
pnpm --filter @banking/mobile build:android
pnpm --filter @banking/mobile build:ios
```

## Testing & quality

```bash
pnpm test           # all unit + integration tests
pnpm lint           # lint all packages
pnpm typecheck      # type-check all packages
pnpm format         # auto-format with prettier
```
