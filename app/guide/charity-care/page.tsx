import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Hospital Charity Care Guide | BillDefender',
  description: 'Learn how nonprofit hospitals must offer financial assistance programs. A family of 4 earning up to $120k may qualify. Step-by-step guide to apply.',
  keywords: ['charity care', 'hospital financial assistance', 'medical bill help', 'nonprofit hospital', 'free hospital care', 'medical debt relief'],
  openGraph: {
    title: 'Hospital Charity Care: Your Complete Guide | BillDefender',
    description: 'Discover how to get 50-100% off your hospital bills through charity care programs. Most people don\'t know they qualify.',
    type: 'article',
  },
};

export default function CharityCareGuidePage() {
  const requirements = [
    'Have a written Financial Assistance Policy (FAP)',
    'Make the policy widely available to patients',
    'Limit charges for eligible patients to amounts generally billed to insured patients',
    'Not use extraordinary collection actions before making reasonable efforts to determine eligibility',
  ];

  const steps = [
    {
      number: '01',
      title: 'Find the Financial Assistance Policy',
      description: 'Look on the hospital\'s website, call the billing department, or ask at the patient financial services office. They\'re legally required to provide this.',
    },
    {
      number: '02',
      title: 'Gather Your Documents',
      description: 'You\'ll typically need: recent pay stubs, tax returns, bank statements, and proof of household size.',
    },
    {
      number: '03',
      title: 'Complete the Application',
      description: 'Fill out the financial assistance application form. Be thorough and honest about your financial situation.',
    },
    {
      number: '04',
      title: 'Submit and Follow Up',
      description: 'Submit your application and request that collection activity be suspended while your application is reviewed. Get confirmation in writing.',
    },
  ];

  const tips = [
    'You can apply even if your bill is already in collections',
    'Some hospitals will apply assistance retroactively to bills from the past year',
    'If denied, you can appeal — many denials are due to incomplete applications',
    'Ask about payment plans for any remaining balance after assistance is applied',
    'Keep copies of everything you submit',
  ];

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Navigation - editorial style */}
      <nav className="border-b border-charcoal-100 bg-cream-50">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="flex items-center justify-between h-20">
            <Link href="/" className="font-display text-2xl text-charcoal-800 tracking-tight">
              BillDefender
            </Link>
            <Link
              href="/guide"
              className="flex items-center gap-2 text-sm text-charcoal-500 hover:text-charcoal-800 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              All Guides
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Hero - editorial style */}
        <section className="py-24 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1 flex items-start">
              <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
                <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                  Guide 01
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-px bg-sage-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-sage-600">Financial Assistance</span>
              </div>
              <h1 className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1.1] text-charcoal-800 tracking-tight">
                Hospital<br />
                <span className="italic">charity care</span>
              </h1>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-xl text-charcoal-500 leading-relaxed">
                Most people don't know that nonprofit hospitals are legally required to offer financial assistance.
                Learn how to check if you qualify and how to apply.
              </p>
            </div>
          </div>
        </section>

        {/* Key Stat - editorial callout */}
        <section className="py-16 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-11">
              <div className="border-l-2 border-sage-500 pl-8 md:pl-12">
                <span className="font-display text-6xl md:text-7xl text-charcoal-800">$120k</span>
                <p className="text-xl text-charcoal-500 mt-4 max-w-xl">
                  A family of 4 earning up to $120,000/year may qualify for significant discounts at many nonprofit hospitals.
                  Yet fewer than 25% of eligible patients ever apply.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* What is Charity Care */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-5">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Overview</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                What is<br />
                <span className="italic">charity care?</span>
              </h2>
            </div>
            <div className="lg:col-span-6 flex items-end">
              <p className="text-lg text-charcoal-500 leading-relaxed">
                Charity care (also called financial assistance) is a program that nonprofit hospitals must offer
                under IRS regulations. These programs can reduce your bill by 50-100% depending on your income
                and the hospital's policy.
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-11">
              <p className="text-charcoal-600 mb-8">
                Under the Affordable Care Act, all 501(c)(3) nonprofit hospitals are required to:
              </p>
              <div className="grid md:grid-cols-2 gap-px bg-charcoal-100">
                {requirements.map((item, i) => (
                  <div key={i} className="bg-white p-8 flex items-start gap-4">
                    <svg className="w-5 h-5 text-sage-500 flex-shrink-0 mt-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-charcoal-700">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Income Table */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-5">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">Eligibility</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                Who<br />
                <span className="italic">qualifies?</span>
              </h2>
            </div>
            <div className="lg:col-span-6 flex items-end">
              <p className="text-lg text-charcoal-500 leading-relaxed">
                Eligibility varies by hospital, but most programs use the Federal Poverty Level (FPL) as a guideline.
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-11">
              <div className="border border-charcoal-100 bg-white">
                <div className="grid grid-cols-3 border-b border-charcoal-100 bg-charcoal-50">
                  <div className="p-6 font-medium text-charcoal-700 text-sm uppercase tracking-wide">Income Level</div>
                  <div className="p-6 font-medium text-charcoal-700 text-sm uppercase tracking-wide">Typical Discount</div>
                  <div className="p-6 font-medium text-charcoal-700 text-sm uppercase tracking-wide">Family of 4</div>
                </div>
                <div className="grid grid-cols-3 border-b border-charcoal-100">
                  <div className="p-6 text-charcoal-600">0-200% FPL</div>
                  <div className="p-6 font-display text-xl text-sage-600">100% Free</div>
                  <div className="p-6 text-charcoal-500">Up to $62,400/year</div>
                </div>
                <div className="grid grid-cols-3 border-b border-charcoal-100">
                  <div className="p-6 text-charcoal-600">200-300% FPL</div>
                  <div className="p-6 font-display text-xl text-sage-600">75% Off</div>
                  <div className="p-6 text-charcoal-500">$62,400 - $93,600/year</div>
                </div>
                <div className="grid grid-cols-3 border-b border-charcoal-100">
                  <div className="p-6 text-charcoal-600">300-400% FPL</div>
                  <div className="p-6 font-display text-xl text-sage-600">50% Off</div>
                  <div className="p-6 text-charcoal-500">$93,600 - $124,800/year</div>
                </div>
                <div className="grid grid-cols-3">
                  <div className="p-6 text-charcoal-600">400%+ FPL</div>
                  <div className="p-6 text-charcoal-500">Varies</div>
                  <div className="p-6 text-charcoal-500">Above $124,800/year</div>
                </div>
              </div>
              <p className="mt-4 text-sm text-charcoal-400">
                * 2024 Federal Poverty Level guidelines. Some hospitals have more generous policies.
              </p>
            </div>
          </div>
        </section>

        {/* How to Apply */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-5">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-sage-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-sage-600">Process</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                How to<br />
                <span className="italic">apply</span>
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-px bg-charcoal-100">
            {steps.map((step) => (
              <div key={step.number} className="bg-white p-8">
                <span className="font-display text-5xl text-charcoal-100">{step.number}</span>
                <h3 className="font-display text-lg text-charcoal-800 mt-4 mb-3">{step.title}</h3>
                <p className="text-charcoal-500 text-sm leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pro Tips */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-4">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Tips</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                Pro<br />
                <span className="italic">tips</span>
              </h2>
            </div>
            <div className="lg:col-span-7">
              <div className="space-y-4">
                {tips.map((tip, i) => (
                  <div key={i} className="flex items-start gap-4 p-6 border-l-2 border-teal-500 bg-teal-50/50">
                    <svg className="w-5 h-5 text-teal-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-charcoal-700">{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">Next Step</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800 mb-6">
                Check your<br />
                <span className="italic">eligibility</span>
              </h2>
              <p className="text-lg text-charcoal-500 mb-8">
                Use our free calculator to see if you might qualify for charity care.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="/charity-calculator"
                  className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-charcoal-800 text-cream-50 font-medium hover:bg-charcoal-900 transition-colors"
                >
                  Check Eligibility
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </Link>
                <Link
                  href="/upload"
                  className="inline-flex items-center justify-center px-8 py-4 border border-charcoal-300 text-charcoal-700 font-medium hover:border-charcoal-500 transition-colors"
                >
                  Analyze My Bill
                </Link>
              </div>
            </div>
            <div className="text-right hidden lg:block">
              <span className="font-display text-[8rem] leading-none text-charcoal-100">01</span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer - minimal */}
      <footer className="border-t border-charcoal-100">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-8 text-center text-sm text-charcoal-400">
          This information is for educational purposes only and is not legal or financial advice.
        </div>
      </footer>
    </div>
  );
}
