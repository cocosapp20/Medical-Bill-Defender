'use client';

// How It Works Section - Editorial Style
// Magazine-like grid with dramatic numbers and clean typography

import Link from 'next/link';

export function HowItWorks() {
  const steps = [
    {
      number: '01',
      title: 'Upload',
      subtitle: 'Your medical bill',
      description: 'Snap a photo or upload your PDF. We handle itemized bills, EOBs, and hospital statements.',
      note: 'HIPAA compliant. Encrypted end-to-end.',
    },
    {
      number: '02',
      title: 'Analyze',
      subtitle: 'The charges',
      description: 'Our system scans for errors, compares prices, checks charity eligibility, and identifies illegal balance billing.',
      note: 'Complete in under 5 minutes.',
    },
    {
      number: '03',
      title: 'Review',
      subtitle: 'Your report',
      description: 'Get a detailed breakdown in plain English. We explain every issue we found and what it means for you.',
      note: 'No legal jargon. No confusion.',
    },
    {
      number: '04',
      title: 'Send',
      subtitle: 'The letter',
      description: 'We generate a custom dispute letter citing specific legal protections. Print, sign, and send.',
      note: 'Keep 100% of whatever you save.',
    },
  ];

  return (
    <section id="how-it-works" className="relative py-24 bg-white">
      {/* Subtle grid background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 w-px h-full bg-charcoal-100 opacity-20"></div>
      </div>

      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Section header - editorial style */}
        <div className="grid lg:grid-cols-12 gap-8 mb-20">
          <div className="lg:col-span-1 flex items-start">
            <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
              <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                The Process
              </span>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-px bg-charcoal-300"></div>
              <span className="text-editorial-sm uppercase tracking-[0.2em] text-charcoal-400">How It Works</span>
            </div>
            <h2 className="font-display text-editorial-lg text-charcoal-800">
              Four steps to<br />
              <span className="italic">fair billing</span>
            </h2>
          </div>
          <div className="lg:col-span-6 flex items-end">
            <p className="text-lg text-charcoal-500 max-w-md">
              No phone trees. No hold music. No confusing medical codes.
              Upload your bill, get your answers.
            </p>
          </div>
        </div>

        {/* Steps grid - editorial layout */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-px bg-charcoal-100">
          {steps.map((step, index) => (
            <div
              key={step.number}
              className="bg-white p-8 md:p-10 group hover:bg-cream-50 transition-colors"
            >
              {/* Large step number */}
              <span className="font-display text-6xl text-charcoal-100 group-hover:text-coral-200 transition-colors">
                {step.number}
              </span>

              {/* Title */}
              <h3 className="font-display text-2xl text-charcoal-800 mt-4 mb-1">
                {step.title}
              </h3>
              <span className="text-sm text-coral-500 uppercase tracking-wider">
                {step.subtitle}
              </span>

              {/* Description */}
              <p className="text-charcoal-500 mt-4 mb-6 leading-relaxed">
                {step.description}
              </p>

              {/* Note */}
              <div className="pt-4 border-t border-charcoal-100">
                <span className="text-xs uppercase tracking-wider text-charcoal-400">
                  {step.note}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Comparison bar - editorial style */}
        <div className="mt-20 border-t border-b border-charcoal-100 py-12">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div className="md:col-span-1">
              <span className="text-sm uppercase tracking-wider text-charcoal-400 block mb-4">Compare</span>
            </div>
            <div className="md:col-span-1">
              <span className="block text-charcoal-400 text-sm mb-2">DIY Research</span>
              <span className="font-display text-xl text-charcoal-600 line-through decoration-coral-400">
                10-40 hours
              </span>
            </div>
            <div className="md:col-span-1">
              <span className="block text-charcoal-400 text-sm mb-2">Patient Advocate</span>
              <span className="font-display text-xl text-charcoal-600 line-through decoration-coral-400">
                $200-500+
              </span>
            </div>
            <div className="md:col-span-1">
              <span className="block text-sage-600 text-sm mb-2 font-medium">BillDefender</span>
              <span className="font-display text-xl text-charcoal-800">
                $79 flat
              </span>
            </div>
          </div>
        </div>

        {/* CTA - minimal */}
        <div className="mt-12 flex justify-center">
          <Link
            href="/upload"
            className="group inline-flex items-center gap-6 text-charcoal-800 hover:text-coral-600 transition-colors"
          >
            <span className="font-display text-2xl">Start your analysis</span>
            <svg className="w-6 h-6 transition-transform group-hover:translate-x-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
