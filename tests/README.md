# tests/

Cross-app tests. Unit and integration tests live next to the code in each app (`src/apps/*/test`).

```
tests/
  e2e/        Maestro flows on real builds: onboarding, login, transfer, bill payment, card freeze
  load/       k6 scripts: login, history, transfers (target 50 TPS sustained / 200 TPS peak)
  contract/   adapter contract tests against vendor sandboxes (run nightly)
```

Must-have scenarios before Phase 1 launch:
- Duplicate transfer with the same `Idempotency-Key` sent in parallel → exactly one debit.
- Two different transfers racing on the same account → the balance never goes negative.
- Network timeout on Raast/IBFT → payment `pending`, resolved by status inquiry, never shown as failed.
- Reused refresh token → whole session family revoked.
- Rooted / jailbroken device → app blocked; server rejects an invalid integrity token.
