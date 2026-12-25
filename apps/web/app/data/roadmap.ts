export type FeaturePhase =
  | 'phase1-built'
  | 'prelaunch-remaining'
  | 'phase2-remaining'
  | 'phase3-remaining';

export interface RoadmapFeature {
  id: string;
  code: string;
  title: string;
  category: string;
  phase: FeaturePhase;
  statusLabel: string;
  summary: string;
  details: string[];
  mobilePath?: string;
  apiModule?: string;
}

export const STACK_LAYERS = [
  {
    name: 'Mobile Client',
    tech: 'Expo 52 · React Native 0.76 · NativeWind v5',
    metric: '13 Feature Modules',
    status: 'Running on iOS Simulator',
    tone: 'emerald' as const,
    highlights: [
      'Expo Router typed file-based navigation',
      'Sleek Dark Fintech UI with Inter tnum figures',
      'LocalAuth biometrics, SecureStore & RASP hooks',
    ],
  },
  {
    name: 'Backend API',
    tech: 'NestJS 12 · TypeScript · Swagger · Tesseract OCR',
    metric: '17 API Modules',
    status: 'Live on localhost:3000',
    tone: 'emerald' as const,
    highlights: [
      'REST /v1 endpoints + OpenAPI docs at /docs',
      'State machines for KYC, transfers, bills & cards',
      'Adapter interfaces for Raast, 1LINK, NADRA & 1Bill',
    ],
  },
  {
    name: 'Database & Ledger',
    tech: 'Supabase PostgreSQL 17 · Double-Entry Schema',
    metric: '27 Tables Applied',
    status: 'Connected (apexbanking)',
    tone: 'cyan' as const,
    highlights: [
      'NUMERIC(19,4) zero-float money columns',
      'journal_entries + postings + account_balances',
      'RLS policies pending before public launch',
    ],
  },
  {
    name: 'Back-Office Portal',
    tech: 'Next.js 16 · Tailwind v4 · RBAC UI',
    metric: '7 Ops Modules',
    status: 'Available at /admin',
    tone: 'emerald' as const,
    highlights: [
      'Customer 360 with masked PII & reveal audit',
      'Maker-Checker dual approval workflow queue',
      'AML alerts, SBP SLA complaints & FAQ CMS',
    ],
  },
];

export const BUILT_MOBILE_MODULES = [
  {
    slug: 'onboarding',
    name: '5-Step Digital Onboarding & eKYC',
    codes: 'ONB-1 to ONB-7',
    screens: 'Screens 01–05',
    description:
      'Pakistani +92 OTP verification, unbundled Terms & NADRA consents, dual-sided CNIC capture with OCR review, selfie liveness, and PIN setup.',
    status: 'Built & Styled',
  },
  {
    slug: 'auth',
    name: 'Institutional Login & Credential Suite',
    codes: 'AUTH-1 to AUTH-8',
    screens: 'Screens 01A–01D, 06',
    description:
      'Dual-identifier login (Mobile or 13-digit CNIC), 6-digit MPIN with weak-pattern block, Face ID / Fingerprint modal, Forgot PIN & Change MPIN.',
    status: 'Built & Styled',
  },
  {
    slug: 'accounts',
    name: 'Home Dashboard & Ledger History',
    codes: 'ACC-1 to ACC-4',
    screens: 'Screens 07, 08, 14',
    description:
      'Available vs. Ledger balance card with eye-mask toggle, 4 circular quick actions, recent ledger feed, search/filter, and 3-stage detail sheet.',
    status: 'Built & Styled',
  },
  {
    slug: 'transfers',
    name: 'Multi-Rail Transfers & Receipts',
    codes: 'TRF-1 to TRF-8',
    screens: 'Screens 09–11',
    description:
      'Raast, 1LINK IBFT & Intra-bank rails with Title Fetch, SBP purpose codes, dynamic daily limit bar, OTP step-up sheet, and multi-state receipts.',
    status: 'Built & Styled',
  },
  {
    slug: 'beneficiaries',
    name: 'Verified Beneficiaries & Cooling-Off',
    codes: 'TRF-7',
    screens: 'Transfer Hub & Modals',
    description:
      'Paginated payee directory (10-by-10 FlatList), rail filters, add-payee title fetch, and 6-hour new-beneficiary Rs 25k cooling-off guard.',
    status: 'Built & Styled',
  },
  {
    slug: 'bills',
    name: '1Bill Utilities & Mobile Top-Up',
    codes: 'BIL-1 to BIL-4',
    screens: 'Screen 12 & Top-Up',
    description:
      '500+ biller category grid, consumer-number inquiry, saved biller nicknames, duplicate-bill protection, and prepaid/postpaid mobile top-up.',
    status: 'Built & Styled',
  },
  {
    slug: 'cards',
    name: '3D Titanium Debit Card Controls',
    codes: 'CRD-1 to CRD-5',
    screens: 'Screen 13',
    description:
      'Interactive 3D front/back Titanium card, instant freeze/unfreeze with biometric check, ATM/POS/E-Commerce limits, Change PIN & Report Lost.',
    status: 'Built & Styled',
  },
  {
    slug: 'insights',
    name: 'Spending Analytics & Categories',
    codes: 'INS-1, INS-2',
    screens: 'Screen 39',
    description:
      'Category spend donut chart, segment breakdown bars, month-over-month tracking, and 1-tap merchant re-categorization modal.',
    status: 'Built & Styled',
  },
  {
    slug: 'statements',
    name: 'Async 24-Month e-Statements',
    codes: 'ACC-5',
    screens: 'Statements Route',
    description:
      'Month picker for up to 24 months of PDF statements, async generation status tracking, and signed download hand-off.',
    status: 'Built & Styled',
  },
  {
    slug: 'notifications',
    name: 'Alerts Inbox & Preferences',
    codes: 'NOT-1 to NOT-3',
    screens: 'Inbox & Settings',
    description:
      '90-day notification feed with unread indicator on Home plus notification settings screen preserving mandatory security alerts.',
    status: 'Built & Styled',
  },
  {
    slug: 'support',
    name: 'Support Hub, Complaints & ATM Map',
    codes: 'SUP-1 to SUP-3',
    screens: 'Support Stack',
    description:
      'Searchable FAQ accordion, SBP SLA-tracked complaint creation & thread detail, and branch/ATM locator with city filter.',
    status: 'Built & Styled',
  },
  {
    slug: 'profile',
    name: 'Profile, KYC Tiers & Security Hub',
    codes: 'DI-11, DI-21, DI-33',
    screens: 'Screens 41–42',
    description:
      'Dynamic KYC tier limits view, valid 24-char IBAN display, log out all devices control, and partner-bank SBP disclosure.',
    status: 'Built & Styled',
  },
];

export const ROADMAP_FEATURES: RoadmapFeature[] = [
  // Phase 1 Built
  {
    id: 'p1-onb',
    code: 'ONB-1..7',
    title: 'In-App OTP, CNIC OCR & eKYC Flow',
    category: 'Onboarding & Identity',
    phase: 'phase1-built',
    statusLabel: 'Built in Mobile + API',
    summary:
      'Complete 5-step onboarding funnel with +92 validation, unbundled Terms/NADRA checkboxes, front/back CNIC OCR, selfie liveness, and device PIN setup.',
    details: [
      'Mobile screens & components built in features/onboarding',
      'NestJS onboarding & kyc modules with Tesseract OCR active',
      'Mocked NADRA Verisys & sanctions adapter ready to swap',
    ],
    mobilePath: 'apps/mobile/src/features/onboarding',
    apiModule: 'apps/api/src/modules/kyc',
  },
  {
    id: 'p1-auth',
    code: 'AUTH-1..8',
    title: 'MPIN, Biometric Login & Credential Lifecycle',
    category: 'Authentication & Security',
    phase: 'phase1-built',
    statusLabel: 'Built in Mobile + API',
    summary:
      'Mobile/CNIC dual login, 6-digit MPIN rules, Face ID/Fingerprint modal, forgot-PIN recovery, change MPIN, and 5-attempt lockout timer.',
    details: [
      'Weak PIN blocklist (123456, 111111) enforced in validation',
      'Auth & devices NestJS modules + JWT/challenge endpoints',
      'Native RASP & Play Integrity/App Attest verification pending live keys',
    ],
    mobilePath: 'apps/mobile/src/features/auth',
    apiModule: 'apps/api/src/modules/auth',
  },
  {
    id: 'p1-pay',
    code: 'TRF-1..8',
    title: 'Raast, 1LINK IBFT, Intra-Bank & 1Bill',
    category: 'Payments & Transfers',
    phase: 'phase1-built',
    statusLabel: 'Built in Mobile + API',
    summary:
      'Full transfer flow with Title Fetch, 6h beneficiary cooling-off, SBP purpose codes, OTP step-up sheet, receipts, and 1Bill + mobile top-up.',
    details: [
      'FlatList 10-by-10 pagination for beneficiaries & history',
      'Idempotency & payment state machine in transfers & bills modules',
      'Partner core banking & Raast/1LINK live rail credentials pending',
    ],
    mobilePath: 'apps/mobile/src/features/transfers',
    apiModule: 'apps/api/src/modules/transfers',
  },
  {
    id: 'p1-cards',
    code: 'CRD-1..5',
    title: '3D Debit Card Visual & Real-Time Controls',
    category: 'Cards & Insights',
    phase: 'phase1-built',
    statusLabel: 'Built in Mobile + API',
    summary:
      'Interactive 3D Titanium card flip, sub-5s freeze/unfreeze, ATM/POS/E-Commerce limit sliders, Change PIN modal, Report Lost, and Spend Donut.',
    details: [
      'Zero PAN/CVV storage — masked last-4 digits only',
      'Biometric guard on unfreeze flow + replacement tracking banner',
      'Spend categorization donut & re-categorize modal built',
    ],
    mobilePath: 'apps/mobile/src/features/cards',
    apiModule: 'apps/api/src/modules/cards',
  },

  // Pre-Launch Production Hardening (Remaining before Prod)
  {
    id: 'pre-rls',
    code: 'SEC-DB',
    title: 'Supabase RLS Policies & KMS Column Encryption',
    category: 'Production Hardening',
    phase: 'prelaunch-remaining',
    statusLabel: 'Remaining · Blocker',
    summary:
      'Enable Row-Level Security policies on all 27 Supabase public tables and wire AWS KMS envelope encryption for CNIC, phone, and IBAN columns.',
    details: [
      '27 tables detected with RLS disabled during Supabase audit',
      'Configure strict service-role / customer-scoped policies',
      'Enable KMS data key rotation & HMAC lookup hashes in API',
    ],
  },
  {
    id: 'pre-adapters',
    code: 'INT-LIVE',
    title: 'Live Partner Bank, Raast, 1LINK & NADRA Adapters',
    category: 'Partner Integrations',
    phase: 'prelaunch-remaining',
    statusLabel: 'Remaining · Blocker',
    summary:
      'Replace local mock adapters with signed partner-bank APIs for core banking, Raast, 1LINK IBFT, NADRA Verisys, 1Bill aggregator, and card processor.',
    details: [
      'Depends on Partner Bank commercial agreement & sandbox access (Q1)',
      'Nightly core-to-ledger reconciliation & settlement jobs',
      'Nightly contract test suite in tests/contract/',
    ],
  },
  {
    id: 'pre-workers',
    code: 'INFRA-QA',
    title: 'BullMQ Workers, RASP Native Checks & Test Gates',
    category: 'Reliability & QA',
    phase: 'prelaunch-remaining',
    statusLabel: 'Remaining · Pre-Launch',
    summary:
      'Stand up dedicated worker.ts (BullMQ + outbox relay), Talsec freeRASP + TLS pinning, Testcontainers concurrency tests, Maestro E2E & pen-test.',
    details: [
      'Concurrent overspend & idempotent retry Postgres integration tests',
      'k6 load tests targeting 50 TPS sustained / 200 TPS peak',
      '4–6 week pre-launch penetration test & partner security audit',
    ],
  },

  // Phase 2: Engage (Remaining)
  {
    id: 'p2-push',
    code: 'AUTH-9..10 · SEC-1..4',
    title: 'In-App Push Approvals & Anti-Scam Shield',
    category: 'Passwordless Security',
    phase: 'phase2-remaining',
    statusLabel: 'Phase 2 · Planned',
    summary:
      'Replace SMS OTP with asymmetric cryptographic push approvals on the bound device, Trusted Devices revocation, Scam Holds, and "Is the bank calling?" banner.',
    details: [
      'Biometric-signed challengeId + payload hash (5-min expiry)',
      '4-hour high-risk payment hold with purpose-of-payment warnings',
      'Gambling MCC block with 48-hour cooling-off unlock delay',
    ],
  },
  {
    id: 'p2-pots',
    code: 'ACC-6..7 · INS-3..5',
    title: 'Savings Pots, Card Round-Ups & Payday Budgets',
    category: 'Daily Money Habits',
    phase: 'phase2-remaining',
    statusLabel: 'Phase 2 · Planned',
    summary:
      'Up to 10 isolated ledger Pots (Hajj, Rent, Emergency) with daily Islamic/conventional profit accrual, hourly Rs 10/50/100 round-ups, and category budgets.',
    details: [
      'Pot balances strictly excluded from Available to Spend',
      'Round-ups auto-skip if balance drops below Rs 500',
      '80% & 100% payday-aligned budget threshold alerts',
    ],
  },
  {
    id: 'p2-qr',
    code: 'TRF-9..12 · BIL-5..6',
    title: 'Raast QR Payments, Standing Orders & FBR PSID',
    category: 'Smart Payments',
    phase: 'phase2-remaining',
    statusLabel: 'Phase 2 · Planned',
    summary:
      'EMVCo/Raast QR scanner & dynamic My QR, 7-day Request Money links, scheduled recurring transfers, 1Bill Auto-Pay with Max Cap, and FBR PSID tax rails.',
    details: [
      'CRC validation on scanned QR codes & zero-fee P2M indicator',
      '09:00 scheduled jobs with 18:00 NSF retry & idempotency',
      '17-digit FBR/PRA/SRB government challan verification',
    ],
  },
  {
    id: 'p2-wealth',
    code: 'CRD-6..7 · WLT-1..2 · ONB-8..9',
    title: 'Virtual Cards, Video KYC, RDA & Term Deposits',
    category: 'Cards, KYC & Wealth',
    phase: 'phase2-remaining',
    statusLabel: 'Phase 2 · Planned',
    summary:
      'Instant virtual cards (Apple/Google Pay) with <1s JIT authorization webhook, Live Video KYC (Tier 2), Overseas RDA onboarding, Term Deposits & Mutual Funds.',
    details: [
      '24/7 authenticated in-app support chat with malware-scanned images',
      'Fraud/AML grouped case management with FMU STR exports',
      'Maker-checker remote feature flags & rail kill switches',
    ],
  },

  // Phase 3: Grow (Remaining)
  {
    id: 'p3-accounts',
    code: 'ONB-10..11 · ACC-8..10',
    title: 'Tier 0 Asaan, SME Maker-Checker, Joint & Teen Accounts',
    category: 'Inclusive & Multi-Entity',
    phase: 'phase3-remaining',
    statusLabel: 'Phase 3 · Roadmap',
    summary:
      'CNIC-only Tier 0 Asaan accounts, SECP-verified SME business workspaces with dual-control batch payroll, Joint accounts, Teen (13–17) cards & Multi-Currency wallets.',
    details: [
      'USD, GBP, EUR, AED & PKR wallets with 30-second FX quote lock',
      'Outward SWIFT/SEPA remittance & inward Home Remittance (PRIS)',
      'Data-driven kyc_tiers upgrades preserving account history',
    ],
  },
  {
    id: 'p3-ai',
    code: 'INS-6..7 · SUP-5',
    title: 'Bilingual AI Financial Copilot (English & Urdu)',
    category: 'AI Intelligence',
    phase: 'phase3-remaining',
    statusLabel: 'Phase 3 · Roadmap',
    summary:
      'Natural-language spending & FAQ assistant in English and Urdu (Noto Nastaliq RTL) using read-only grounded tools, masked PII, and 24/7 RAG support hand-off.',
    details: [
      'Zero hallucinated numbers — every figure comes from tool calls',
      'Money-moving intents always redirect to native confirmation UI',
      'Proactive daily insight cards capped at max 1 push per day',
    ],
  },
  {
    id: 'p3-credit',
    code: 'LND-1..3 · WLT-3 · CRD-8..10',
    title: 'e-CIB Loans, 1-Tap BNPL, Burner Cards & PSX Stocks',
    category: 'Lending & Capital Markets',
    phase: 'phase3-remaining',
    statusLabel: 'Phase 3 · Roadmap',
    summary:
      'SBP e-CIB credit score & instant personal loans, 3/6/12-month card BNPL, single-use disposable burner cards, social split bills, subscription blocker & PSX broker link.',
    details: [
      'Single-use virtual PAN auto-destructs after 1 transaction',
      'Subscription detector flags 3+ recurring charges with 1-tap block',
      'Opt-in location-based card security & merchant-level locks',
    ],
  },
  {
    id: 'p3-risk',
    code: 'AUTH-11 · ADM-8..10',
    title: 'ML Risk Engine, Behavioural Biometrics & Kafka Streaming',
    category: 'Data & RegTech',
    phase: 'phase3-remaining',
    statusLabel: 'Phase 3 · Roadmap',
    summary:
      'Python FastAPI risk-scoring service (150ms budget, <2% false step-up target), no-deploy compliance rules engine with dry-run, Kafka outbox streaming & SBP warehouse reports.',
    details: [
      'BioCatch-class behavioural biometrics integration',
      'Dry-run fraud rule testing on historical ledger data',
      'Automated SBP & FMU regulatory report reconciliation',
    ],
  },
];

