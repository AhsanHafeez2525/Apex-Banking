'use client';

import React, { useState } from 'react';

type ScreenKey = 'home' | 'transfer' | 'cards' | 'onboarding';

const SCREEN_TABS: { key: ScreenKey; label: string; badge: string }[] = [
  { key: 'home', label: 'Home', badge: 'Screen 07' },
  { key: 'transfer', label: 'Transfer', badge: 'Screen 09' },
  { key: 'cards', label: 'Cards', badge: 'Screen 13' },
  { key: 'onboarding', label: 'eKYC', badge: 'Screen 02' },
];

export function PhoneShowcase() {
  const [activeScreen, setActiveScreen] = useState<ScreenKey>('home');
  const [balanceHidden, setBalanceHidden] = useState(false);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [selectedRail, setSelectedRail] = useState<'Raast' | 'IBFT' | 'Intra'>('Raast');

  return (
    <div className="relative flex flex-col items-center">
      {/* Ambient Radial Aura behind iPhone */}
      <div
        aria-hidden="true"
        className="animate-aura-pulse pointer-events-none absolute -top-10 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.22)_0%,rgba(56,189,248,0.14)_45%,transparent_72%)] blur-2xl"
      />

      {/* Screen Switcher Bar */}
      <div
        role="tablist"
        aria-label="Mobile app screen preview switcher"
        className="glass-panel relative z-10 mb-4 flex flex-wrap items-center justify-center gap-1.5 rounded-2xl p-1.5"
      >
        {SCREEN_TABS.map((tab) => {
          const active = activeScreen === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveScreen(tab.key)}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                active
                  ? 'bg-[#F59E0B] text-[#080D1A] shadow-sm'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* iPhone 15 Pro Frame */}
      <div className="animate-float-slow relative z-10 w-full max-w-[330px] rounded-[44px] border-[3px] border-white/15 bg-[#04070F] p-2.5 shadow-[0_28px_70px_-15px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.06)]">
        <div className="relative overflow-hidden rounded-[36px] bg-[#080D1A] text-white">
          {/* Dynamic Island + Status Bar */}
          <div className="flex items-center justify-between px-6 pt-3 pb-2 text-[11px] font-semibold text-slate-200">
            <span className="tnum">10:44</span>
            <div className="h-5 w-24 rounded-full bg-black border border-white/10" />
            <div className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full bg-[#10B981]" />
              <span className="text-[10px] text-slate-400">5G</span>
            </div>
          </div>

          {/* Screen Body */}
          <div className="min-h-[480px] px-4 pb-5 pt-1">
            {activeScreen === 'home' && (
              <div className="animate-fade-slide space-y-3.5">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#38BDF8] to-[#0284C7] text-xs font-extrabold text-[#080D1A]">
                      HT
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Good morning</div>
                      <div className="text-sm font-bold text-white">Hamza</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-xs text-slate-200">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                      </svg>
                      <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#EF4444] ring-2 ring-[#080D1A]" />
                    </div>
                  </div>
                </div>

                {/* Hero Balance Card */}
                <div className="rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_85%_15%,rgba(245,158,11,0.16),transparent_50%),linear-gradient(135deg,rgba(20,32,54,0.92),rgba(12,19,34,0.96))] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold tracking-wider text-slate-400">
                      AVAILABLE BALANCE
                    </span>
                    <button
                      type="button"
                      onClick={() => setBalanceHidden((v) => !v)}
                      className="cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-semibold text-[#38BDF8] hover:bg-white/5"
                    >
                      {balanceHidden ? 'Show' : 'Hide'}
                    </button>
                  </div>
                  <div className="tnum mt-2 text-2xl font-extrabold tracking-tight text-white">
                    {balanceHidden ? 'Rs ••••••••' : 'Rs 1,849,250.00'}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="tnum">PK36 SCBL •••• 6702</span>
                    <span className="rounded bg-[#10B981]/15 px-1.5 py-0.5 font-semibold text-[#10B981]">
                      Tier 1 Verified
                    </span>
                  </div>
                </div>

                {/* 4 Quick Actions */}
                <div className="grid grid-cols-4 gap-2 pt-1 text-center">
                  {['Send', 'Bills', 'Top-Up', 'Payees'].map((item, idx) => (
                    <div key={item} className="flex flex-col items-center gap-1.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#111A2E] text-[#38BDF8]">
                        <span className="text-xs font-bold">{idx === 0 ? 'Rs' : idx === 1 ? '1B' : idx === 2 ? '4G' : 'ID'}</span>
                      </div>
                      <span className="text-[10px] font-medium text-slate-300">{item}</span>
                    </div>
                  ))}
                </div>

                {/* Recent Ledger */}
                <div className="rounded-2xl border border-white/10 bg-[#142036]/70 p-3">
                  <div className="mb-2 flex items-center justify-between text-[10px] font-bold text-slate-300">
                    <span>RECENT LEDGER</span>
                    <span className="text-[#38BDF8]">Live Sync</span>
                  </div>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-white">LESCO Electricity</div>
                        <div className="text-[10px] text-slate-400">1Bill Switch</div>
                      </div>
                      <span className="tnum font-bold text-[#EF4444]">- Rs 18,450.00</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-white">Salary Credit</div>
                        <div className="text-[10px] text-slate-400">Systems Ltd · Raast</div>
                      </div>
                      <span className="tnum font-bold text-[#10B981]">+ Rs 350,000.00</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-white">Al-Fatah POS</div>
                        <div className="text-[10px] text-slate-400">Groceries</div>
                      </div>
                      <span className="tnum font-bold text-[#EF4444]">- Rs 14,280.00</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeScreen === 'transfer' && (
              <div className="animate-fade-slide space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-base font-extrabold text-white">Transfer &amp; Pay</div>
                    <div className="text-[10px] text-slate-400">Raast, 1LINK IBFT &amp; Apex Intra</div>
                  </div>
                  <span className="rounded-lg bg-[#0284C7] px-2.5 py-1 text-[10px] font-bold text-white">
                    ADD PAYEE
                  </span>
                </div>

                {/* Rail Switcher */}
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#142036]/75 p-1">
                  {(['Raast', 'IBFT', 'Intra'] as const).map((rail) => (
                    <button
                      key={rail}
                      type="button"
                      onClick={() => setSelectedRail(rail)}
                      className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-bold transition ${
                        selectedRail === rail
                          ? 'bg-[#38BDF8] text-[#080D1A]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {rail}
                    </button>
                  ))}
                </div>

                {/* Payees List */}
                <div className="space-y-2">
                  {[
                    {
                      init: 'FZ',
                      name: 'Fatima SCB',
                      rail: 'IBFT',
                      bank: 'Standard Chartered · •••• 8912',
                      cooling: false,
                    },
                    {
                      init: 'AR',
                      name: 'Ali Bhai',
                      rail: 'RAAST',
                      bank: 'Meezan Bank · 0321 •••• 567',
                      cooling: false,
                    },
                    {
                      init: 'UK',
                      name: 'Usman Khan',
                      rail: 'RAAST',
                      bank: 'HBL · 0300 •••• 543',
                      cooling: true,
                    },
                  ].map((p) => (
                    <div
                      key={p.name}
                      className="rounded-xl border border-white/10 bg-[#142036]/70 p-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0284C7] text-[10px] font-bold text-white">
                          {p.init}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white">{p.name}</span>
                            <span className="rounded bg-[#38BDF8]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#38BDF8]">
                              {p.rail}
                            </span>
                          </div>
                          <div className="truncate text-[10px] text-slate-400">{p.bank}</div>
                          {p.cooling && (
                            <div className="mt-1 inline-block rounded border border-[#F59E0B]/30 bg-[#F59E0B]/15 px-1.5 py-0.5 text-[9px] font-semibold text-[#F59E0B]">
                              New Payee · Max Rs 25k limit
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-2.5 text-[10px] text-[#10B981]">
                  Idempotency-Key + Title Fetch active on {selectedRail} rail
                </div>
              </div>
            )}

            {activeScreen === 'cards' && (
              <div className="animate-fade-slide space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-base font-extrabold text-white">Card Management</div>
                    <div className="text-[10px] text-slate-400">Sub-5s freeze &amp; hardware limits</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCardFlipped((v) => !v)}
                    className="cursor-pointer rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2.5 py-1 text-[10px] font-bold text-[#38BDF8]"
                  >
                    {cardFlipped ? 'Show Front' : 'Flip 3D'}
                  </button>
                </div>

                {/* Titanium Debit Card */}
                <div className="rounded-2xl border border-white/15 bg-[radial-gradient(circle_at_85%_15%,rgba(245,158,11,0.22),transparent_45%),linear-gradient(135deg,#131D31_0%,#1A2A46_50%,#0D1526_100%)] p-4 shadow-lg">
                  {!cardFlipped ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold tracking-wider text-white">
                          APEX TITANIUM
                        </span>
                        <span className="rounded border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#38BDF8]">
                          DEBIT · 1LINK
                        </span>
                      </div>
                      <div className="my-3 h-6 w-8 rounded bg-gradient-to-br from-[#F59E0B] to-[#D97706]" />
                      <div className="tnum text-sm font-bold tracking-[0.18em] text-white">
                        •••• •••• •••• 4829
                      </div>
                      <div className="mt-3 flex items-end justify-between text-[10px]">
                        <div>
                          <div className="text-[8px] text-slate-400">CARDHOLDER</div>
                          <div className="font-bold text-white">HAMZA TARIQ</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[8px] text-slate-400">EXPIRES</div>
                          <div className="tnum font-bold text-white">09/29</div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3 py-1">
                      <div className="h-6 w-full rounded bg-black/75" />
                      <div className="flex items-center justify-between rounded bg-slate-200 px-2.5 py-1.5 text-[10px] font-semibold italic text-slate-800">
                        <span>HAMZA TARIQ</span>
                        <span className="tnum not-italic font-bold text-slate-900">CVV •••</span>
                      </div>
                      <div className="flex items-center justify-between text-[9px] text-slate-400">
                        <span>24/7 HELPLINE: 021-111-222-333</span>
                        <span className="font-bold text-[#F59E0B]">1LINK · PAYPAK</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Controls */}
                <div className="space-y-2 rounded-2xl border border-white/10 bg-[#142036]/75 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">Instant Card Freeze</span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                      Biometric Unlock
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">E-Commerce &amp; 3DS</span>
                    <span className="rounded-full bg-[#10B981]/20 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
                      Enabled
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-300">Daily ATM Limit</span>
                      <span className="tnum font-bold text-white">Rs 100,000</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div className="h-full w-1/2 rounded-full bg-[#F59E0B]" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeScreen === 'onboarding' && (
              <div className="animate-fade-slide space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400">Digital eKYC</span>
                  <span className="rounded-full border border-[#38BDF8]/35 bg-[#0284C7]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#38BDF8]">
                    STEP 1 OF 5
                  </span>
                </div>

                <div className="text-lg font-extrabold leading-snug text-white">
                  What&apos;s your mobile number?
                </div>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  6-digit SMS verification + CNIC OCR + selfie liveness + NADRA Verisys in under 10 minutes.
                </p>

                <div className="rounded-xl border border-[#38BDF8]/50 bg-[#142036]/80 p-3">
                  <div className="text-[9px] font-bold tracking-wider text-slate-400">
                    MOBILE PHONE NUMBER
                  </div>
                  <div className="tnum mt-1 text-sm font-bold text-white">
                    PK +92 &nbsp; 300 1234567
                  </div>
                </div>

                <div className="rounded-xl border border-[#38BDF8]/25 bg-[#101A2E]/75 p-2.5 text-[10px] leading-relaxed text-slate-300">
                  <strong className="text-white">Device Security:</strong> Hardware-backed keypair bound to 1 active device.
                </div>

                <div className="space-y-1.5 text-[10px] text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded border border-[#38BDF8] bg-[#38BDF8]/20 text-[9px] font-bold text-[#38BDF8]">
                      ✓
                    </span>
                    <span>Terms of Service &amp; Privacy Notice</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded border border-[#38BDF8] bg-[#38BDF8]/20 text-[9px] font-bold text-[#38BDF8]">
                      ✓
                    </span>
                    <span>NADRA Verisys &amp; Sanctions Consent</span>
                  </div>
                </div>

                <div className="rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#38BDF8] py-2.5 text-center text-[11px] font-extrabold tracking-wide text-[#080D1A]">
                  ACCEPT &amp; SEND VERIFICATION CODE
                </div>
              </div>
            )}
          </div>

          {/* Bottom Tab Dock */}
          <div className="grid grid-cols-5 border-t border-white/10 bg-[#0B1220]/95 px-2 py-2.5 text-center text-[9px] font-semibold">
            <span className={activeScreen === 'home' ? 'text-[#F59E0B]' : 'text-slate-400'}>Home</span>
            <span className={activeScreen === 'transfer' ? 'text-[#F59E0B]' : 'text-slate-400'}>Transfer</span>
            <span className={activeScreen === 'cards' ? 'text-[#F59E0B]' : 'text-slate-400'}>Cards</span>
            <span className="text-slate-400">Insights</span>
            <span className={activeScreen === 'onboarding' ? 'text-[#F59E0B]' : 'text-slate-400'}>eKYC</span>
          </div>
        </div>
      </div>

      {/* Interactive Hint */}
      <p className="mt-3 text-center text-xs text-slate-400">
        Interactive preview of the built Expo 52 client &mdash; tap tabs, Hide/Show, or Flip 3D.
      </p>
    </div>
  );
}

