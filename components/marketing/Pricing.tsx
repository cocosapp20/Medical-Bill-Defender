'use client';

// Pricing Section - Editorial Style
// Clean, minimal pricing display

import Link from 'next/link';

const features = [
  'Complete 5-point analysis',
  'Charity care eligibility',
  'Price comparison to fair rates',
  'Coding error detection',
  'No Surprises Act check',
  'Custom dispute letter',
  'Settlement strategy',
];

export function Pricing() {
  return (
    <section id="pricing" className="relative py-24 bg-cream-50">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Section header - editorial style */}
        <div className="grid lg:grid-cols-12 gap-8 mb-20">
          <div className="lg:col-span-1 flex items-start">
            <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
              <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                Investment
              </span>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-px bg-gold-500"></div>
              <span className="text-editorial-sm uppercase tracking-[0.2em] text-gold-600">Pricing</span>
            </div>
            <h2 className="font-display text-editorial-lg text-charcoal-800">
              One bill.<br />
              <span className="italic">One price.</span>
            </h2>
          </div>
          <div className="lg:col-span-6 flex items-end">
            <p className="text-lg text-charcoal-500 max-w-md">
              No subscriptions. No hidden fees. No percentage of savings.
              A flat fee that pays for itself.
            </p>
          </div>
        </div>

        {/* Pricing card - editorial minimal */}
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Price */}
          <div className="text-center lg:text-left">
            <div className="inline-flex items-baseline">
              <span className="text-charcoal-400 text-3xl">$</span>
              <span className="font-display text-[8rem] leading-none text-charcoal-800">79</span>
            </div>
            <span className="block text-charcoal-500 mt-4">per bill analysis</span>
            <div className="mt-8 pt-8 border-t border-charcoal-200">
              <span className="text-sm text-charcoal-400">
                Money-back guarantee if we find no issues
              </span>
            </div>
          </div>

          {/* Features */}
          <div className="bg-white border border-charcoal-100 p-10">
            <span className="text-editorial-sm uppercase tracking-[0.2em] text-charcoal-400 mb-6 block">
              What's Included
            </span>
            <ul className="space-y-4">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-sage-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  <span className="text-charcoal-600">{feature}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/upload"
              className="block w-full mt-8 py-4 bg-charcoal-800 text-cream-50 text-center font-medium hover:bg-charcoal-900 transition-colors"
            >
              Upload Your Bill
            </Link>
          </div>
        </div>

        {/* Refund Guarantees */}
        <div className="mt-20 grid md:grid-cols-2 gap-6">
          {/* Why this price */}
          <div className="border-l-2 border-charcoal-200 pl-8">
            <span className="text-editorial-sm uppercase tracking-[0.2em] text-charcoal-400 mb-4 block">
              Why $79?
            </span>
            <p className="text-charcoal-500 leading-relaxed">
              Low enough that almost anyone can afford it. High enough to cover
              our costs and keep improving. We don't take a percentage because
              your win should be 100% yours.
            </p>
          </div>

          {/* Free Care Refund */}
          <div className="border-l-2 border-sage-500 bg-sage-50/50 pl-8 pr-6 py-6">
            <span className="text-editorial-sm uppercase tracking-[0.2em] text-sage-600 mb-4 block">
              Free Care Guarantee
            </span>
            <h3 className="font-display text-xl text-charcoal-800 mb-2">
              Qualify for 100% free care? <span className="italic text-sage-600">Get your $79 back.</span>
            </h3>
            <p className="text-charcoal-500 leading-relaxed text-sm">
              If our analysis shows you qualify for complete charity care based on your income,
              we'll refund your full payment. You shouldn't pay us when your entire bill could be eliminated.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
