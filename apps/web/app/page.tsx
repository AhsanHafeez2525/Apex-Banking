import React from 'react';
import Link from 'next/link';
import { PhoneShowcase } from './components/PhoneShowcase';
import { RoadmapExplorer } from './components/RoadmapExplorer';
import { BUILT_MOBILE_MODULES, STACK_LAYERS } from './data/roadmap';

const INVARIANTS = [
  {
    num: '01',
    title: 'Zero Float Money',
    desc: 'NUMERIC(19,4) + CHAR(3) currency in Postgres; minor units only in app code.',
  },
  {
    num: '02',
    title: 'Double-Entry Ledger',
    desc: 'Balances change exclusively via balanced journal entries summing to zero.',
  },
  {
    num: '03',
    title: 'Idempotent Writes',
    desc: 'Every money-moving request requires an Idempotency-Key with UNIQUE constraint.',
  },
  {
    num: '04',
    title: 'Zero PAN / CVV Stored',
    desc: 'Only issuer token and masked last-4 digits stored; PCI-DSS scope minimized.',
  },
  {
    num: '05',
    title: 'Device-Bound Keys',
    desc: 'Hardware Secure Enclave / Keystore signing with 1 active device in Phase 1.',
  },
  {
    num: '06',
    title: 'Append-Only Audit',
    desc: 'UPDATE and DELETE revoked on audit_logs; all PII reveals are logged.',
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#060A14] text-[#F8FAFC]">
      {/* Top Ambient Mesh */}
      <div
        aria-hidden="true"
        className="hero-dot-grid pointer-events-none absolute inset-x-0 top-0 h-[680px] opacity-65 [mask-image:linear-gradient(to_bottom,black_30%,transparent)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-180px] left-1/2 h-[480px] w-full max-w-[780px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.14)_0%,rgba(245,158,11,0.08)_45%,transparent_75%)] blur-3xl"
      />

      {/* Sticky Glass Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#060A14]/82 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15">
              <svg
                aria-hidden="true"
                className="h-4 w-4 text-[#F59E0B]"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <polygon points="12,3 22,20 2,20" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <span className="block truncate font-[family-name:var(--font-display)] text-base font-extrabold tracking-tight text-white">
                Apex Banking
              </span>
              <span className="block truncate text-[11px] font-medium text-slate-400">
                Mobile Platform &amp; Delivery Tracker
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex"
          >
            <a href="#stack" className="transition hover:text-white">
              Architecture
            </a>
            <a href="#built" className="transition hover:text-white">
              Built Modules
            </a>
            <a href="#roadmap" className="transition hover:text-white">
              Built vs Remaining
            </a>
            <a href="#invariants" className="transition hover:text-white">
              Security Rules
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="cursor-pointer whitespace-nowrap rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#38BDF8] px-3.5 py-2 text-xs font-extrabold tracking-wide text-[#060A14] shadow-[0_6px_20px_-4px_rgba(56,189,248,0.4)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] sm:px-4"
            >
              <span className="sm:hidden">Admin Portal</span>
              <span className="hidden sm:inline">Open Back-Office Portal</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* ==================== HERO SECTION ==================== */}
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy & KPIs */}
            <div className="animate-fade-slide min-w-0 lg:col-span-7">
              <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-2xl border border-[#10B981]/35 bg-[#10B981]/10 px-3.5 py-1.5 text-xs font-semibold text-[#34D399] sm:rounded-full">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#10B981]" />
                <span className="min-w-0 break-words">Phase 1 MVP Built &amp; Running on Expo 52 + NestJS 12 + Supabase</span>
              </div>

              <h1 className="mt-5 font-[family-name:var(--font-display)] text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[54px]">
                Full-Stack Pakistani Retail Banking, From eKYC to Double-Entry Ledger.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Built on a Licensed Partner Bank architecture combining global neobank UX with
                local Raast, 1LINK IBFT, 1Bill, and NADRA Verisys rails. Inspect every mobile
                feature already running today alongside what remains for production launch, Phase 2
                engagement, and Phase 3 AI &amp; lending scale.
              </p>

              {/* Action Buttons (No Arrow Icons) */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#roadmap"
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#38BDF8] px-6 py-3.5 text-sm font-extrabold text-[#060A14] shadow-[0_10px_28px_-6px_rgba(56,189,248,0.45)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                >
                  Inspect Built vs Remaining
                </a>
                <a
                  href="#built"
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                >
                  Browse Built Mobile Modules
                </a>
              </div>

              {/* Key Metrics Strip */}
              <div className="mt-10 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                <div className="glass-panel rounded-2xl p-4">
                  <div className="tnum font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#10B981]">
                    13
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-300">
                    Mobile Features Built
                  </div>
                </div>
                <div className="glass-panel rounded-2xl p-4">
                  <div className="tnum font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#38BDF8]">
                    17
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-300">
                    NestJS API Modules
                  </div>
                </div>
                <div className="glass-panel rounded-2xl p-4">
                  <div className="tnum font-[family-name:var(--font-display)] text-2xl font-extrabold text-white">
                    27
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-300">
                    Supabase Ledger Tables
                  </div>
                </div>
                <div className="glass-panel rounded-2xl p-4">
                  <div className="tnum font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#F59E0B]">
                    24+
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-300">
                    Phase 2–3 Planned Items
                  </div>
                </div>
              </div>
            </div>

            {/* Right Interactive Phone Showcase */}
            <div className="min-w-0 lg:col-span-5">
              <PhoneShowcase />
            </div>
          </div>
        </section>

        {/* ==================== DELIVERY PROGRESS BAR & STACK ==================== */}
        <section id="stack" className="border-y border-white/8 bg-[#0B1222]/60 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  Current Build Coverage Across All 4 Workspace Layers
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                  Phase 1 core banking flows are implemented end-to-end across mobile, API, database,
                  and admin web. Production hardening and Phases 2–3 remain on the roadmap.
                </p>
              </div>

              {/* Overall Progress Summary */}
              <div className="glass-panel w-full max-w-md rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-300">Phase 1 MVP Core Implementation</span>
                  <span className="tnum text-[#10B981]">100% Built (Mock Rails)</span>
                </div>
                <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[42%] bg-[#10B981]" title="Phase 1 Built" />
                  <div className="h-full w-[16%] bg-[#EF4444]/80" title="Pre-Launch Hardening" />
                  <div className="h-full w-[22%] bg-[#F59E0B]/80" title="Phase 2 Engage" />
                  <div className="h-full w-[20%] bg-[#38BDF8]/80" title="Phase 3 Grow" />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#10B981]" /> Built (Phase 1)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#EF4444]" /> Pre-Launch
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> Phase 2
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#38BDF8]" /> Phase 3
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STACK_LAYERS.map((layer) => (
                <div
                  key={layer.name}
                  className="glass-panel rounded-2xl p-5 transition hover:border-white/20"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#38BDF8]">{layer.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        layer.tone === 'emerald'
                          ? 'bg-[#10B981]/15 text-[#34D399]'
                          : 'bg-[#38BDF8]/15 text-[#7DD3FC]'
                      }`}
                    >
                      {layer.status}
                    </span>
                  </div>
                  <div className="tnum mt-3 font-[family-name:var(--font-display)] text-xl font-extrabold text-white">
                    {layer.metric}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">{layer.tech}</div>
                  <ul className="mt-4 space-y-2 border-t border-white/8 pt-3.5">
                    {layer.highlights.map((h) => (
                      <li key={h} className="text-xs leading-relaxed text-slate-300">
                        &bull; {h}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== BUILT MOBILE MODULES BENTO ==================== */}
        <section id="built" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Entire Mobile App Currently Built
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                Every core retail banking journey from Phase 1 MVP is implemented in{' '}
                <code className="rounded bg-white/8 px-1.5 py-0.5 font-mono text-xs text-[#38BDF8]">
                  apps/mobile/src
                </code>{' '}
                and verified on Expo SDK 52 with NativeWind v5 styling.
              </p>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-1 text-xs font-semibold text-[#34D399]">
              12 Core Flows Active
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {BUILT_MOBILE_MODULES.map((mod) => (
              <div
                key={mod.slug}
                className="glass-panel flex flex-col justify-between rounded-2xl p-5 transition duration-200 hover:border-[#10B981]/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#38BDF8]">
                      {mod.codes}
                    </span>
                    <span className="rounded-full bg-[#10B981]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#34D399]">
                      {mod.status}
                    </span>
                  </div>
                  <h3 className="mt-3 font-[family-name:var(--font-display)] text-base font-bold text-white">
                    {mod.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {mod.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-3 text-[11px] text-slate-400">
                  <span className="font-mono">features/{mod.slug}</span>
                  <span>{mod.screens}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ==================== BUILT VS REMAINING EXPLORER ==================== */}
        <section
          id="roadmap"
          className="border-t border-white/8 bg-[#0B1222]/55 py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Built vs. Remaining Roadmap (Pre-Launch, Phase 2 &amp; Phase 3)
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
                Filter between what is already built today and what remains before public launch,
                Phase 2 (&ldquo;Engage&rdquo;), and Phase 3 (&ldquo;Grow&rdquo;).
              </p>
            </div>

            <RoadmapExplorer />
          </div>
        </section>

        {/* ==================== NON-NEGOTIABLE INVARIANTS ==================== */}
        <section id="invariants" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="glass-panel-elevated rounded-3xl p-6 sm:p-10">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-white">
                  Non-Negotiable Financial &amp; Security Guardrails
                </h2>
                <p className="mt-1.5 text-sm text-slate-300">
                  Architectural rules enforced across mobile, API, and PostgreSQL double-entry ledger.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#F59E0B]">
                MASVS L2+R · ASVS L2/L3 · SBP Ready
              </span>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {INVARIANTS.map((rule) => (
                <div
                  key={rule.num}
                  className="rounded-2xl border border-white/10 bg-[#080D1A]/75 p-5"
                >
                  <span className="font-mono text-xs font-bold text-[#F59E0B]">
                    {rule.num}
                  </span>
                  <h3 className="mt-2 font-[family-name:var(--font-display)] text-base font-bold text-white">
                    {rule.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {rule.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/8 bg-[#050811] py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <span className="font-semibold text-white">Apex Mobile Banking</span> &mdash; Partner
            Bank Digital Platform (Pakistan-First · ADR-0006).
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#built" className="hover:text-white">
              Built Features
            </a>
            <a href="#roadmap" className="hover:text-white">
              Remaining Roadmap
            </a>
            <Link href="/admin" className="font-semibold text-[#38BDF8] hover:text-white">
              Back-Office Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
