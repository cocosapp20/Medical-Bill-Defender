'use client';

// Five Filters Section - Editorial Style
// Clean grid with large numbers and minimal design

import { useState } from 'react';

const filters = [
  {
    id: 'charity',
    number: '01',
    title: 'Financial Assistance',
    question: 'Do you qualify for charity care?',
    description: 'We calculate eligibility based on income, Federal Poverty Level, and the hospital\'s own assistance policy.',
    checks: [
      'Federal Poverty Level calculation',
      'Hospital financial assistance lookup',
      'IRS 501(r) nonprofit requirements',
    ],
  },
  {
    id: 'coding',
    number: '02',
    title: 'Billing Codes',
    question: 'Are there errors on your bill?',
    description: 'We check for duplicates, unbundling violations, and upcoding against the CMS NCCI database.',
    checks: [
      'Duplicate charge detection',
      'Unbundling violation scan',
      'Upcoding flag analysis',
    ],
  },
  {
    id: 'pricing',
    number: '03',
    title: 'Price Comparison',
    question: 'Is the price fair?',
    description: 'We compare charges to Medicare rates and published hospital prices to find overcharges.',
    checks: [
      'Medicare rate comparison',
      'Published price check',
      'Regional average analysis',
    ],
  },
  {
    id: 'nsa',
    number: '04',
    title: 'Balance Billing',
    question: 'Does federal law protect you?',
    description: 'We check if the No Surprises Act shields you from out-of-network and emergency charges.',
    checks: [
      'No Surprises Act violations',
      'Emergency service protections',
      'State balance billing laws',
    ],
  },
  {
    id: 'strategy',
    number: '05',
    title: 'Negotiation Strategy',
    question: 'What should you ask for?',
    description: 'Based on findings, we suggest the best approach — assistance, dispute, or settlement.',
    checks: [
      'Action prioritization',
      'Settlement range suggestions',
      'Clear next steps',
    ],
  },
];

export function FiveFilters() {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section className="relative py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Section header - editorial style */}
        <div className="grid lg:grid-cols-12 gap-8 mb-20">
          <div className="lg:col-span-1 flex items-start">
            <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
              <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                Analysis
              </span>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-px bg-charcoal-300"></div>
              <span className="text-editorial-sm uppercase tracking-[0.2em] text-charcoal-400">What We Check</span>
            </div>
            <h2 className="font-display text-editorial-lg text-charcoal-800">
              Five-point<br />
              <span className="italic">analysis</span>
            </h2>
          </div>
          <div className="lg:col-span-6 flex items-end">
            <p className="text-lg text-charcoal-500 max-w-md">
              Every bill goes through the same comprehensive review.
              All five checks included. No tiers. No upsells.
            </p>
          </div>
        </div>

        {/* Filters list - editorial style */}
        <div className="border-t border-charcoal-100">
          {filters.map((filter) => (
            <div
              key={filter.id}
              className="border-b border-charcoal-100"
            >
              <button
                onClick={() => setExpandedId(expandedId === filter.id ? null : filter.id)}
                className="w-full py-8 flex items-start gap-8 text-left group"
              >
                {/* Number */}
                <span className="font-display text-4xl text-charcoal-200 group-hover:text-coral-300 transition-colors w-16 flex-shrink-0">
                  {filter.number}
                </span>

                {/* Content */}
                <div className="flex-1 grid md:grid-cols-2 gap-4 items-start">
                  <div>
                    <h3 className="font-display text-xl text-charcoal-800 mb-1">
                      {filter.title}
                    </h3>
                    <span className="text-coral-500 text-sm">
                      {filter.question}
                    </span>
                  </div>
                  <p className="text-charcoal-500 text-sm">
                    {filter.description}
                  </p>
                </div>

                {/* Expand icon */}
                <svg
                  className={`w-5 h-5 text-charcoal-400 transition-transform flex-shrink-0 ${
                    expandedId === filter.id ? 'rotate-45' : ''
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                </svg>
              </button>

              {/* Expanded content */}
              {expandedId === filter.id && (
                <div className="pb-8 pl-24 pr-12">
                  <div className="grid md:grid-cols-3 gap-6">
                    {filter.checks.map((check, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <svg className="w-4 h-4 text-sage-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        <span className="text-sm text-charcoal-600">{check}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
