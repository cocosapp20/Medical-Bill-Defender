import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'How to Request an Itemized Medical Bill | BillDefender',
  description: 'Learn how to request an itemized bill from any hospital. Up to 80% of medical bills contain errors. Find out what to look for and your legal rights.',
  keywords: ['itemized medical bill', 'hospital bill errors', 'medical billing', 'CPT codes', 'dispute medical bill', 'patient rights'],
  openGraph: {
    title: 'How to Get an Itemized Medical Bill | BillDefender',
    description: 'Your legal right to an itemized statement and how to use it to find billing errors.',
    type: 'article',
  },
};

export default function ItemizedBillGuidePage() {
  const summaryPoints = [
    'Shows only totals by department',
    'Example: "Emergency Room: $5,200"',
    'No way to verify individual charges',
    'Can\'t identify errors or duplicates',
  ];

  const itemizedPoints = [
    'Lists every single charge with codes',
    'Example: "CPT 99285 - ER Visit Level 5: $890"',
    'Shows quantities and unit prices',
    'Reveals errors, duplicates, and overcharges',
  ];

  const steps = [
    {
      number: '01',
      title: 'Call the Billing Department',
      description: 'Find the phone number on your bill or the hospital website. Ask specifically for an "itemized statement" or "itemized bill with CPT/HCPCS codes."',
    },
    {
      number: '02',
      title: 'Be Specific About What You Need',
      description: 'Ask for: procedure codes (CPT), diagnosis codes (ICD-10), quantities, unit prices, and dates of service for each item.',
    },
    {
      number: '03',
      title: 'Put It in Writing',
      description: 'Follow up your call with a written request. Send via certified mail or patient portal to create a paper trail.',
    },
    {
      number: '04',
      title: 'Request Payment Delay',
      description: 'While waiting for the itemized bill, ask that no collection action be taken. You have the right to review your bill before paying.',
    },
  ];

  const rights = [
    'You have the legal right to an itemized bill — hospitals must provide one upon request',
    'Under HIPAA, you can request your complete medical records to verify services rendered',
    'Hospitals cannot send you to collections while you\'re actively disputing a bill in good faith',
    'Many states have additional protections requiring price transparency',
    'If a hospital refuses, you can file a complaint with your state\'s Attorney General or Health Department',
  ];

  const lookFor = [
    { title: 'Duplicate Charges', desc: 'Same item billed twice on the same day' },
    { title: 'Unbundling', desc: 'Tests billed separately that should be bundled' },
    { title: 'Upcoding', desc: 'Higher-level service codes than what was provided' },
    { title: 'Phantom Charges', desc: 'Services or supplies you never received' },
    { title: 'Inflated Prices', desc: 'Charges far above typical rates for your area' },
    { title: 'Wrong Quantities', desc: 'Billed for 10 units when you received 1' },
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
                  Guide 02
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">Know Your Rights</span>
              </div>
              <h1 className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1.1] text-charcoal-800 tracking-tight">
                Get an<br />
                <span className="italic">itemized bill</span>
              </h1>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-xl text-charcoal-500 leading-relaxed">
                A summary bill only shows totals. An itemized bill shows every single charge —
                and that's where you can find errors and overcharges.
              </p>
            </div>
          </div>
        </section>

        {/* Key Stat - editorial callout */}
        <section className="py-16 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-11">
              <div className="border-l-2 border-coral-500 pl-8 md:pl-12">
                <span className="font-display text-6xl md:text-7xl text-charcoal-800">80%</span>
                <p className="text-xl text-charcoal-500 mt-4 max-w-xl">
                  Studies show that up to 80% of medical bills contain errors. Without an itemized bill,
                  you can't verify what you're being charged for — or catch duplicate charges, services
                  you never received, or inflated prices.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Summary vs Itemized */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-5">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Comparison</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                Summary vs.<br />
                <span className="italic">itemized</span>
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-px bg-charcoal-100">
            <div className="bg-charcoal-50 p-10">
              <div className="flex items-center gap-3 mb-6">
                <svg className="w-6 h-6 text-charcoal-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                <h3 className="font-display text-xl text-charcoal-700">Summary Bill</h3>
              </div>
              <ul className="space-y-3">
                {summaryPoints.map((point, i) => (
                  <li key={i} className="text-charcoal-600 pl-4 border-l border-charcoal-200">
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-sage-50 p-10">
              <div className="flex items-center gap-3 mb-6">
                <svg className="w-6 h-6 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <h3 className="font-display text-xl text-sage-700">Itemized Bill</h3>
              </div>
              <ul className="space-y-3">
                {itemizedPoints.map((point, i) => (
                  <li key={i} className="text-sage-700 pl-4 border-l border-sage-300">
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* How to Request */}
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
                <span className="italic">request</span>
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

        {/* Sample Script */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-4">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">Script</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                What to<br />
                <span className="italic">say</span>
              </h2>
            </div>
            <div className="lg:col-span-7">
              <div className="border-l-2 border-charcoal-200 pl-8 space-y-6 text-charcoal-700">
                <p className="italic">
                  "Hello, I received a bill for my visit on [DATE] and I'd like to request a fully itemized statement."
                </p>
                <p className="italic">
                  "Specifically, I need a statement that shows each individual charge with the CPT or HCPCS procedure code,
                  the quantity, unit price, and date of service."
                </p>
                <p className="italic">
                  "I'd also like the diagnosis codes (ICD-10) that were used for billing."
                </p>
                <p className="italic">
                  "While I'm waiting for this itemized bill, please note that I'm disputing this bill and request that
                  no collection action be taken until I've had a chance to review the charges."
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Your Rights */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-4">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Legal</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                Know your<br />
                <span className="italic">rights</span>
              </h2>
            </div>
            <div className="lg:col-span-7">
              <div className="space-y-4">
                {rights.map((right, i) => (
                  <div key={i} className="flex items-start gap-4 p-6 border-l-2 border-teal-500 bg-teal-50/50">
                    <svg className="w-5 h-5 text-teal-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-charcoal-700">{right}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* What to Look For */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-5">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-sage-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-sage-600">Red Flags</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                What to<br />
                <span className="italic">look for</span>
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-px bg-charcoal-100">
            {lookFor.map((item, i) => (
              <div key={i} className="bg-white p-8">
                <span className="font-display text-4xl text-charcoal-100">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display text-lg text-charcoal-800 mt-4 mb-2">{item.title}</h3>
                <p className="text-charcoal-500 text-sm">{item.desc}</p>
              </div>
            ))}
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
                Have your<br />
                <span className="italic">itemized bill?</span>
              </h2>
              <p className="text-lg text-charcoal-500 mb-8">
                Upload it and we'll analyze it for errors, overcharges, and savings opportunities.
              </p>
              <Link
                href="/upload"
                className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-charcoal-800 text-cream-50 font-medium hover:bg-charcoal-900 transition-colors"
              >
                Analyze My Bill
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>
            <div className="text-right hidden lg:block">
              <span className="font-display text-[8rem] leading-none text-charcoal-100">02</span>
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
