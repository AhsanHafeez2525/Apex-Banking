'use client';

import React, { useMemo, useState } from 'react';
import { FeaturePhase, ROADMAP_FEATURES } from '../data/roadmap';

type FilterTab = 'all' | FeaturePhase;

const TABS: { key: FilterTab; label: string; count: number }[] = [
  { key: 'all', label: 'All Capabilities', count: ROADMAP_FEATURES.length },
  {
    key: 'phase1-built',
    label: 'Built · Phase 1 MVP',
    count: ROADMAP_FEATURES.filter((f) => f.phase === 'phase1-built').length,
  },
  {
    key: 'prelaunch-remaining',
    label: 'Remaining · Pre-Launch',
    count: ROADMAP_FEATURES.filter((f) => f.phase === 'prelaunch-remaining').length,
  },
  {
    key: 'phase2-remaining',
    label: 'Remaining · Phase 2 Engage',
    count: ROADMAP_FEATURES.filter((f) => f.phase === 'phase2-remaining').length,
  },
  {
    key: 'phase3-remaining',
    label: 'Remaining · Phase 3 Grow',
    count: ROADMAP_FEATURES.filter((f) => f.phase === 'phase3-remaining').length,
  },
];

function getPhaseStyle(phase: FeaturePhase) {
  switch (phase) {
    case 'phase1-built':
      return {
        badge: 'border-[#10B981]/35 bg-[#10B981]/15 text-[#34D399]',
        dot: 'bg-[#10B981]',
        accent: 'hover:border-[#10B981]/40',
      };
    case 'prelaunch-remaining':
      return {
        badge: 'border-[#EF4444]/35 bg-[#EF4444]/15 text-[#FCA5A5]',
        dot: 'bg-[#EF4444]',
        accent: 'hover:border-[#EF4444]/40',
      };
    case 'phase2-remaining':
      return {
        badge: 'border-[#F59E0B]/35 bg-[#F59E0B]/15 text-[#FCD34D]',
        dot: 'bg-[#F59E0B]',
        accent: 'hover:border-[#F59E0B]/40',
      };
    case 'phase3-remaining':
      return {
        badge: 'border-[#38BDF8]/35 bg-[#38BDF8]/15 text-[#7DD3FC]',
        dot: 'bg-[#38BDF8]',
        accent: 'hover:border-[#38BDF8]/40',
      };
  }
}

export function RoadmapExplorer() {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ROADMAP_FEATURES.filter((item) => {
      if (activeTab !== 'all' && item.phase !== activeTab) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.details.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [activeTab, query]);

  return (
    <div className="space-y-6">
      {/* Filter Controls & Search */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter roadmap by build status"
          className="flex flex-wrap gap-2"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                  active
                    ? 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-[#FCD34D]'
                    : 'border-white/10 bg-[#0F172A]/75 text-slate-300 hover:border-white/20 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className="tnum ml-2 rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] text-slate-200">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-72">
          <label htmlFor="roadmap-search" className="sr-only">
            Search features or requirement IDs
          </label>
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
            />
          </svg>
          <input
            id="roadmap-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Raast, Pots, AI, RLS..."
            className="w-full rounded-xl border border-white/10 bg-[#0F172A]/90 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8]/60 focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/25"
          />
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center">
          <p className="text-sm font-medium text-slate-300">
            No roadmap items match &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveTab('all');
            }}
            className="mt-4 cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((item) => {
            const st = getPhaseStyle(item.phase);
            return (
              <article
                key={item.id}
                className={`glass-panel animate-fade-slide flex min-w-0 flex-col justify-between rounded-2xl p-6 transition-all duration-200 ${st.accent}`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      {item.code}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                      {item.statusLabel}
                    </span>
                  </div>

                  <h3 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#38BDF8]">
                    {item.category}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                    {item.summary}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-white/8 pt-4">
                    {item.details.map((detail) => (
                      <li
                        key={detail}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-300"
                      >
                        <svg
                          aria-hidden="true"
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38BDF8]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M4.5 12.75l6 6 9-13.5"
                          />
                        </svg>
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {(item.mobilePath || item.apiModule) && (
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-white/8 pt-3.5 font-mono text-[11px] text-slate-400">
                    {item.mobilePath && (
                      <span className="max-w-full break-all rounded-md bg-white/5 px-2 py-1">
                        {item.mobilePath}
                      </span>
                    )}
                    {item.apiModule && (
                      <span className="max-w-full break-all rounded-md bg-white/5 px-2 py-1">
                        {item.apiModule}
                      </span>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

