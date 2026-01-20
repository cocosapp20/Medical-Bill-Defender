'use client';

// Final CTA Section - Editorial Style
// Clean, dramatic final call to action

import Link from 'next/link';

export function FinalCTA() {
  return (
    <section className="relative py-32 bg-charcoal-800 text-white overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-px h-full bg-charcoal-700 opacity-50"></div>
        <div className="absolute top-0 right-1/4 w-px h-full bg-charcoal-700 opacity-50"></div>
      </div>

      <div className="relative max-w-7xl mx-auto px-6 md:px-12">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left - Headline */}
          <div className="lg:col-span-7">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-px bg-coral-500"></div>
              <span className="text-editorial-sm uppercase tracking-[0.2em] text-coral-400">Get Started</span>
            </div>
            <h2 className="font-display text-display-hero text-white">
              Ready to see<br />
              <span className="italic text-coral-400">what you</span><br />
              really owe?
            </h2>
          </div>

          {/* Right - CTA */}
          <div className="lg:col-span-5">
            <div className="bg-charcoal-700/50 border border-charcoal-600 p-10">
              <p className="text-charcoal-300 mb-8 leading-relaxed">
                Upload your bill. Get analysis in minutes.
                Receive a dispute letter ready to send.
              </p>

              <Link
                href="/upload"
                className="group flex items-center justify-between w-full py-4 px-6 bg-coral-500 text-white font-medium hover:bg-coral-600 transition-colors mb-6"
              >
                <span>Analyze Your Bill</span>
                <span className="flex items-center gap-2">
                  <span className="text-coral-200">$79</span>
                  <svg className="w-5 h-5 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </span>
              </Link>

              {/* Trust signals */}
              <div className="grid grid-cols-2 gap-4 text-sm text-charcoal-400">
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  One-time fee
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Keep 100% savings
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Money-back guarantee
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  HIPAA compliant
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
