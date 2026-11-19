from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, Spacer, PageBreak, Preformatted

FREE = [
    ["Category", "Service", "Phase", "Used for / note"],
    ["Mobile framework", "React Native, Expo SDK, Expo Router", "1", "The app itself (open source)"],
    ["UI &amp; app libraries", "NativeWind, react-native-reusables, Reanimated, FlashList, victory-native, TanStack Query, Zustand, react-hook-form, zod", "1", "All open source (MIT)"],
    ["Backend", "NestJS, Node.js", "1", "API and workers"],
    ["Database", "PostgreSQL + extensions (pgvector, PostGIS, pg_trgm)", "1", "Free to run yourself; the managed version is paid (see the paid list)"],
    ["Cache / queue", "Redis / Valkey, BullMQ", "1", "OTP, sessions, background jobs"],
    ["ORM / migrations", "Drizzle ORM (or Kysely)", "1", "Type-safe SQL that still allows raw <i>FOR UPDATE</i> and SERIALIZABLE when the ledger needs it"],
    ["Push notifications", "Firebase Cloud Messaging, Apple APNs", "1", "Free; APNs only needs the Apple developer account"],
    ["App protection (basic)", "Talsec freeRASP", "1", "Root, jailbreak and hook detection (free tier, limited)"],
    ["Error tracking (start)", "Sentry (Developer plan)", "1", "Crash reports for the app and backend; small free quota"],
    ["Observability", "OpenTelemetry, Prometheus, Grafana OSS, Loki", "1-2", "Self-hosted metrics, logs and traces"],
    ["CI/CD", "GitHub Actions (free minutes), Docker", "1", "Build, test and deploy"],
    ["Local dev", "Docker Compose, LocalStack (community), Testcontainers", "1", "Run Postgres, Redis and S3 locally and in tests"],
    ["Testing", "Jest, React Native Testing Library, Maestro (CLI), k6", "1", "Unit, UI, end-to-end and load tests"],
    ["Rules engine", "json-rules-engine", "3", "Fraud and monitoring rules stored as data"],
    ["Event streaming (self-hosted)", "Apache Kafka / Redpanda Community", "3", "Free software, but it takes ops effort"],
    ["ML", "Python, FastAPI, scikit-learn / XGBoost", "3", "Risk and fraud scoring service"],
    ["Admin web", "Next.js, shadcn/ui", "1", "Back-office panel"],
]

PAID = [
    ["Category", "Service options", "Phase", "Pricing model", "Why it is needed"],
    ["Cloud hosting", "AWS (ECS/EKS, RDS Postgres, ElastiCache, S3, KMS, WAF) or Azure", "1", "Pay as you go", "Managed, highly available infrastructure. Check SBP's cloud and data-residency rules"],
    ["Key management", "AWS KMS, CloudHSM / payment HSM", "1 / 3", "Per key + per request; HSM hourly", "Encryption keys; an HSM for card PIN and crypto work"],
    ["App stores", "Apple Developer Program, Google Play Console", "1", "$99 per year (Apple), $25 one-time (Google)", "Publishing the app"],
    ["Build &amp; updates", "Expo EAS (Build, Submit, Update)", "1", "Free tier, then a monthly plan", "Cloud builds and over-the-air updates"],
    ["Banking rails (PK)", "Sponsor bank for Raast and 1LINK IBFT", "1", "Commercial agreement + per transaction", "Required unless you hold your own SBP licence"],
    ["Banking rails (UK / US)", "ClearBank, Modulr, Railsr (UK); Unit, Treasury Prime, Synctera (US)", "1", "Platform fee + per account / transaction", "Banking-as-a-service partner"],
    ["Identity (PK)", "NADRA Verisys / biometric (directly or through an approved vendor)", "1", "Per verification", "Mandatory check of the CNIC"],
    ["eKYC / liveness", "Sumsub, Onfido (Entrust), Jumio, or a local vendor", "1", "Per verification", "ID OCR, liveness, sanctions and PEP screening"],
    ["SMS OTP / alerts", "Local aggregators (PK telcos), Twilio", "1", "Per SMS", "OTP and the SBP-required transaction SMS"],
    ["Email", "AWS SES, SendGrid", "1", "Per 1,000 emails (very cheap)", "Statements and notices"],
    ["Bill payments", "1LINK 1Bill, Kuickpay", "1", "Per transaction / agreement", "Thousands of billers through one API"],
    ["Card issuing / processing", "Marqeta, Stripe Issuing, Galileo; local processor through the partner bank in PK", "1-2", "Per card + per transaction", "Debit and virtual cards, PCI handled by the issuer"],
    ["Maps", "Google Maps Platform (Android)", "1", "Monthly free credit, then per request", "Branch and ATM locator (Apple Maps is free on iOS)"],
    ["App security (production)", "Talsec RASP+ (paid), Guardsquare DexGuard / iXGuard", "1-2", "Annual licence", "Code hardening and obfuscation, anti-tamper protection"],
    ["Monitoring (managed)", "Datadog, Sentry Team / Business, Grafana Cloud", "1-2", "Per host / per event", "Alerts, APM, logs"],
    ["Video KYC", "Agora, Vonage Video API, or the KYC vendor's video module", "2", "Per minute", "Remote video verification"],
    ["Customer support", "Intercom, Zendesk, Freshdesk", "2", "Per agent per month", "In-app chat and ticketing"],
    ["Fraud / AML", "ComplyAdvantage, Sardine, SEON; BioCatch (behavioural)", "2-3", "Per check / platform fee", "Sanctions screening, transaction monitoring, device risk"],
    ["FX / remittance", "Wise Platform, Thunes, Currencycloud", "3", "FX margin + fee", "International transfers"],
    ["Credit bureau", "SBP e-CIB (through the bank), private bureaus; Experian / Equifax / TransUnion", "3", "Per report", "Loan underwriting and credit score"],
    ["Open banking", "Plaid (US), TrueLayer (UK)", "3", "Per connection / call", "Linking external accounts"],
    ["LLM for AI assistant", "Anthropic Claude API (or similar)", "3", "Per token", "Natural-language assistant with read-only tools"],
    ["Managed Kafka / warehouse", "Confluent Cloud or AWS MSK; BigQuery, Snowflake or Redshift", "3", "Usage-based", "Event streaming and regulatory reporting at scale"],
    ["Audits &amp; compliance", "Penetration testing firm, PCI-DSS QSA, ISO 27001 / SOC 2 auditor", "1-3", "Per engagement", "Required by regulators and partner banks before go-live"],
]

MOBILE_TREE = """apps/mobile/
|-- app/                         # Expo Router: each file is a screen / route
|   |-- _layout.tsx              # providers: QueryClient, theme, RASP, auth gate
|   |-- (auth)/                  # welcome, login, otp, set-pin, biometric-setup
|   |-- (onboarding)/            # cnic-scan, selfie, personal-info, review, status
|   |-- (tabs)/
|   |   |-- _layout.tsx          # bottom tabs
|   |   |-- home.tsx             # balance, recent txns, insight cards
|   |   |-- payments.tsx         # transfer, bills, QR, request money
|   |   |-- cards.tsx
|   |   |-- insights.tsx
|   |   `-- more.tsx             # settings, support, statements, devices
|   |-- transfer/                # [beneficiaryId].tsx, review.tsx, success.tsx
|   |-- bills/  cards/  statements/  pots/  support/  settings/
|   `-- approve/[challengeId].tsx  # in-app approval (deep link from push)
|-- src/
|   |-- features/                # one folder per business feature
|   |   |-- auth/
|   |   |   |-- api/             # queries.ts, mutations.ts (TanStack Query)
|   |   |   |-- components/      # PinPad.tsx, OtpInput.tsx
|   |   |   |-- hooks/           # useBiometricLogin.ts
|   |   |   `-- schemas.ts       # zod validation
|   |   |-- onboarding/  accounts/  transfers/  beneficiaries/
|   |   |-- bills/  cards/  insights/  notifications/  support/
|   |-- components/
|   |   `-- ui/                  # Button, Input, Sheet, AmountText, Skeleton...
|   |-- lib/
|   |   |-- api/
|   |   |   |-- client.ts        # axios instance, auth + idempotency headers
|   |   |   |-- interceptors.ts  # token refresh, error mapping
|   |   |   `-- generated/       # orval output from backend OpenAPI
|   |   |-- security/            # ssl-pinning.ts, rasp.ts, secure-storage.ts,
|   |   |                        # device-keys.ts, biometrics.ts
|   |   |-- money.ts             # dinero.js helpers, formatting (PKR/GBP/USD)
|   |   |-- query-client.ts
|   |   `-- i18n/                # en.json, ur.json
|   |-- stores/                  # Zustand: session.store.ts, ui.store.ts
|   |-- theme/                   # colors, spacing, typography tokens
|   `-- utils/
|-- assets/                      # fonts, images, lottie
|-- tests/                       # Jest + React Native Testing Library
|-- e2e/                         # Maestro flows (login.yaml, transfer.yaml)
|-- app.config.ts   eas.json   tailwind.config.js   orval.config.ts
`-- package.json"""

BACKEND_TREE = """apps/api/
|-- src/
|   |-- main.ts                  # HTTP API entry point
|   |-- worker.ts                # BullMQ processors + outbox relay entry point
|   |-- app.module.ts
|   |-- config/                  # env schema (zod), per-environment config
|   |-- common/
|   |   |-- guards/              # jwt.guard, device-signature.guard,
|   |   |                        # challenge.guard, roles.guard
|   |   |-- interceptors/        # idempotency, audit-log, logging
|   |   |-- filters/             # error -> standard API error format
|   |   |-- decorators/  pipes/
|   |   `-- money/               # Money value object (decimal + currency)
|   |-- infrastructure/
|   |   |-- database/            # drizzle client, schema/, transactions helper
|   |   |-- redis/  queue/       # BullMQ queues and connection
|   |   |-- storage/             # S3 + pre-signed URLs
|   |   |-- outbox/              # outbox writer + relay
|   |   `-- crypto/              # KMS envelope encryption helpers
|   |-- modules/
|   |   |-- auth/
|   |   |   |-- auth.controller.ts
|   |   |   |-- auth.service.ts
|   |   |   |-- auth.repository.ts
|   |   |   |-- dto/             # request/response DTOs (OpenAPI decorators)
|   |   |   |-- events/
|   |   |   `-- auth.module.ts
|   |   |-- devices/  challenges/  kyc/  accounts/
|   |   |-- ledger/              # journal entries, postings, balances (core)
|   |   |-- payments/
|   |   |   |-- payment.state-machine.ts
|   |   |   `-- adapters/        # raast.adapter.ts, ibft.adapter.ts,
|   |   |                        # faster-payments.adapter.ts (interface-based)
|   |   |-- beneficiaries/  limits/  scheduler/  bills/
|   |   |-- cards/               # incl. authorisation webhook (low latency)
|   |   |-- insights/  notifications/  support/  statements/
|   |   |-- assistant/           # Phase 3: LLM + read-only tools
|   |   |-- audit/               # append-only audit log
|   |   `-- admin/               # back-office endpoints (separate guard)
|   `-- integrations/            # vendor clients: nadra/, kyc-vendor/, sms/,
|                                # card-issuer/, bill-aggregator/, fcm/
|-- drizzle/                     # SQL migrations (reviewed, versioned)
|-- test/
|   |-- unit/
|   |-- integration/             # Testcontainers: real Postgres + Redis
|   `-- e2e/                     # supertest against the full app
|-- Dockerfile
`-- package.json"""

MONOREPO_TREE = """banking/                        # pnpm workspaces + Turborepo
|-- CLAUDE.md   README.md
|-- docs/                        # product, requirements, architecture, database,
|   |-- decisions/               # api, integrations + ADRs
|   `-- research/                # this PDF
|-- apps/
|   |-- mobile/                  # React Native (Expo)
|   |-- api/                     # NestJS API + workers
|   |-- admin/                   # Next.js back-office (Phase 1 basic)
|   `-- risk-service/            # Python FastAPI (Phase 3)
|-- packages/
|   |-- api-client/              # generated from OpenAPI, used by mobile + admin
|   |-- shared/                  # shared types, zod schemas, money utils
|   |-- eslint-config/  tsconfig/
|-- infra/
|   |-- terraform/               # AWS: VPC, RDS, ElastiCache, ECS, S3, KMS, WAF
|   `-- docker-compose.yml       # local Postgres, Redis, LocalStack
|-- .github/workflows/           # CI: lint, test, build, security scan
|-- pnpm-workspace.yaml   turbo.json
`-- package.json"""


def build_extra(s):
    P, H1, H2, NOTE, MONO = s["P"], s["H1"], s["H2"], s["NOTE"], s["MONO"]
    table, bullets = s["table"], s["bullets"]
    out = [PageBreak(), Paragraph("7. Third-party services", H1),
           Paragraph("Every outside service the app needs, split into free / open-source and paid. "
                     "\"Phase\" shows when you need it. Prices change often and are usually negotiated "
                     "for banking contracts, so only the <b>pricing model</b> is given here. Get real quotes "
                     "from vendors before making a budget.", P),
           Paragraph("7.1 Free / open-source", H2),
           table(FREE, [32 * mm, 62 * mm, 14 * mm, 66 * mm]),
           Spacer(1, 6),
           Paragraph("\"Free\" means there is no licence fee. You still pay for the servers it runs on "
                     "and the engineering time to operate it.", NOTE),
           PageBreak(),
           Paragraph("7.2 Paid", H2),
           table(PAID, [27 * mm, 46 * mm, 14 * mm, 32 * mm, 55 * mm]),
           Spacer(1, 8),
           Paragraph("Minimum paid services for a Phase 1 launch (Pakistan)", H2)]
    out += bullets([
        "Cloud (AWS / Azure) + KMS",
        "Apple and Google developer accounts, plus an Expo EAS plan",
        "Sponsor bank agreement (Raast, 1LINK, accounts) or your own SBP licence",
        "NADRA Verisys + an eKYC / liveness vendor",
        "SMS aggregator, plus a bill aggregator (1Bill / Kuickpay)",
        "Card processor (through the partner bank) if you launch with cards",
        "Production app protection (Talsec paid / Guardsquare), Sentry or Datadog",
        "A penetration test before go-live",
    ])

    out += [PageBreak(), Paragraph("8. Folder structure", H1),
            Paragraph("<b>One repository for everything (a monorepo)</b> with pnpm workspaces and Turborepo. Why: the mobile app, "
                      "admin panel and API share the same types and the generated API client, so a backend change "
                      "is caught at compile time in the app. It extends the <i>docs/</i> layout you already planned.", P),
            Preformatted(MONOREPO_TREE, MONO),
            PageBreak(),
            Paragraph("8.1 Mobile app (React Native + Expo)", H2),
            Paragraph("Organised <b>by feature</b> (not by file type), so that each banking feature's API hooks, "
                      "components and validation live together. The <i>app/</i> folder contains routes only, and all logic lives in <i>src/features</i>.", P),
            Preformatted(MOBILE_TREE, MONO),
            PageBreak(),
            Paragraph("8.2 Backend (NestJS modular monolith)", H2),
            Paragraph("Every module under <i>modules/</i> owns its own tables and exposes a service interface. Modules "
                      "never touch each other's tables directly; they call a service or react to an outbox event. "
                      "Because of this, any module (for example <i>payments</i> or <i>cards</i>) can later become its own service. "
                      "<i>main.ts</i> and <i>worker.ts</i> are separate entry points, so the API and the background workers scale independently.", P),
            Preformatted(BACKEND_TREE, MONO)]
    return out
