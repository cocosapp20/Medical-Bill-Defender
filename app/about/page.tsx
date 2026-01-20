import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About Us | BillDefender - Fighting for Fair Medical Bills',
  description: 'Learn about BillDefender\'s mission to help everyday people understand and challenge unfair medical bills. Up to 80% of medical bills contain errors.',
  keywords: ['medical bill advocacy', 'healthcare billing', 'medical debt', 'bill errors', 'patient rights'],
  openGraph: {
    title: 'About BillDefender - Fighting for Fair Medical Bills',
    description: 'We believe no one should pay more than they owe for healthcare. Learn how BillDefender helps identify billing errors and savings.',
    type: 'website',
  },
};

export default function AboutPage() {
  const stats = [
    { number: '80%', label: 'of medical bills contain errors', source: 'Medical Billing Advocates of America' },
    { number: '$220B', label: 'in annual billing mistakes', source: 'Healthcare Financial Management Assoc.' },
    { number: '<25%', label: 'of eligible patients apply for charity care', source: 'Healthcare Financial Management' },
  ];

  const problemPoints = [
    {
      title: 'Billing Errors Are Rampant',
      description: 'Studies show that up to 80% of medical bills contain errors. These aren\'t just typos — they\'re duplicate charges, upcoding, unbundling, and services never rendered.',
    },
    {
      title: 'Prices Are Hidden',
      description: 'The same procedure can cost $500 at one hospital and $5,000 at another down the street. Until recently, hospitals weren\'t required to disclose prices at all.',
    },
    {
      title: 'Charity Care Goes Unclaimed',
      description: 'Most nonprofit hospitals are required to offer financial assistance, but they rarely tell patients about it. Billions in aid goes unclaimed every year.',
    },
    {
      title: 'The System Favors Complexity',
      description: 'Medical billing uses 70,000+ procedure codes. The complexity isn\'t accidental — it makes bills nearly impossible for patients to understand or challenge.',
    },
  ];

  const howWeHelp = [
    { number: '01', title: 'Analyze', description: 'We scan for duplicate charges, upcoding, unbundling, and other common billing mistakes using proven detection methods.' },
    { number: '02', title: 'Compare', description: 'We compare your charges against Medicare rates, hospital price lists, and regional averages to identify overcharges.' },
    { number: '03', title: 'Qualify', description: 'We check your eligibility for charity care and financial assistance programs that could reduce your bill by 50-100%.' },
    { number: '04', title: 'Dispute', description: 'We generate a customized dispute letter citing specific issues, relevant laws, and actionable next steps.' },
  ];

  const values = [
    {
      title: 'Transparency',
      description: '$79 for a complete analysis. No hidden fees, no subscriptions, no upsells. You know exactly what you\'re paying before you start.',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      ),
    },
    {
      title: 'Accessibility',
      description: 'Free tools for everyone. Our charity care calculator and price lookup are completely free because basic information shouldn\'t be behind a paywall.',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
    },
    {
      title: 'Privacy',
      description: 'Bank-level encryption protects your data. We never sell your information to third parties. Your medical bills are sensitive — we treat them that way.',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      ),
    },
    {
      title: 'Empowerment',
      description: 'We don\'t just tell you there\'s a problem — we give you the tools, knowledge, and templates to fix it yourself. You stay in control.',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
    },
  ];

  const timeline = [
    { year: '2023', event: 'Founded after personal experience with a $12,000 billing error' },
    { year: '2024', event: 'Launched free charity care calculator' },
    { year: '2024', event: 'Added price transparency lookup tools' },
    { year: '2025', event: 'Helped identify over $2M in potential patient savings' },
  ];

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Navigation */}
      <nav className="border-b border-charcoal-100 bg-cream-50">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="flex items-center justify-between h-20">
            <Link href="/" className="font-display text-2xl text-charcoal-800 tracking-tight">
              BillDefender
            </Link>
            <Link
              href="/"
              className="flex items-center gap-2 text-sm text-charcoal-500 hover:text-charcoal-800 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Hero Section */}
        <section className="py-24 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1 flex items-start">
              <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
                <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                  About Us
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-px bg-charcoal-300"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-charcoal-400">Our Mission</span>
              </div>
              <h1 className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1.1] text-charcoal-800 tracking-tight">
                Fighting for<br />
                <span className="italic">fair medical</span><br />
                bills
              </h1>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-xl text-charcoal-500 leading-relaxed">
                We believe no one should pay more than they owe for healthcare.
                Medical billing is broken — we're here to level the playing field.
              </p>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-16 border-b border-charcoal-100">
          <div className="grid md:grid-cols-3 gap-px bg-charcoal-100">
            {stats.map((stat, index) => (
              <div key={stat.number} className="bg-cream-50 p-8 md:p-10">
                <span className="font-display text-5xl md:text-6xl text-charcoal-800 block">{stat.number}</span>
                <span className="block text-charcoal-600 mt-3 mb-4">{stat.label}</span>
                <span className="text-xs text-charcoal-400 border-t border-charcoal-200 pt-4 block">
                  Source: {stat.source}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* The Problem Section */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-16">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">The Problem</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                Medical billing is<br />
                <span className="italic">broken by design</span>
              </h2>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-charcoal-500 leading-relaxed">
                The healthcare billing system wasn't built for patients. It was built for
                insurance companies, hospital administrators, and billing departments.
                The result? Confusion, errors, and overcharges that cost Americans billions.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {problemPoints.map((point, index) => (
              <div key={point.title} className="border border-charcoal-100 bg-white p-8">
                <div className="flex items-start gap-4">
                  <span className="font-display text-3xl text-charcoal-200">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className="font-display text-xl text-charcoal-800 mb-3">{point.title}</h3>
                    <p className="text-charcoal-500 text-sm leading-relaxed">{point.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How We Help Section */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-16">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-5">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-sage-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-sage-600">How We Help</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                Four ways we<br />
                <span className="italic">fight for you</span>
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-px bg-charcoal-100">
            {howWeHelp.map((item) => (
              <div key={item.number} className="bg-white p-8">
                <span className="font-display text-5xl text-charcoal-100">{item.number}</span>
                <h3 className="font-display text-xl text-charcoal-800 mt-4 mb-3">{item.title}</h3>
                <p className="text-charcoal-500 text-sm leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Our Story Section */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-5">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Our Story</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800 mb-8">
                Born from a<br />
                <span className="italic">$12,000 mistake</span>
              </h2>
              <div className="space-y-6 text-charcoal-600 leading-relaxed">
                <p>
                  BillDefender started the way many startups do — with a personal frustration
                  that turned into a mission.
                </p>
                <p>
                  After a routine ER visit, our founder received a bill for over $12,000.
                  Something felt wrong. After weeks of research, phone calls, and document
                  requests, it turned out the bill contained duplicate charges, an incorrect
                  procedure code, and charges for services that were never provided.
                </p>
                <p>
                  The final corrected amount? Under $3,000 — and most of that was covered
                  by insurance. But the process of finding and fighting those errors took
                  dozens of hours and required knowledge most people don't have.
                </p>
                <p className="font-medium text-charcoal-800">
                  We built BillDefender so that no one else has to go through that alone.
                </p>
              </div>
            </div>
            <div className="lg:col-span-5 lg:col-start-8">
              <div className="border-l-2 border-teal-500 bg-teal-50/50 p-8 mb-8">
                <span className="text-[0.65rem] uppercase tracking-wide text-teal-600 block mb-4">Timeline</span>
                <div className="space-y-6">
                  {timeline.map((item, index) => (
                    <div key={index} className="flex gap-4">
                      <span className="font-display text-lg text-teal-600 w-16 flex-shrink-0">{item.year}</span>
                      <p className="text-sm text-charcoal-600">{item.event}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-charcoal-100 bg-white p-8">
                <span className="font-display text-6xl text-sage-200 block mb-4">$2M+</span>
                <p className="text-charcoal-600">
                  In potential savings identified for patients through our bill analysis service.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-16">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-5">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-charcoal-400"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-charcoal-500">Our Values</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                What we<br />
                <span className="italic">stand for</span>
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {values.map((value, index) => (
              <div key={value.title} className="border border-charcoal-100 bg-white p-8">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 border border-charcoal-200 flex items-center justify-center text-charcoal-400 flex-shrink-0">
                    {value.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="font-display text-xl text-charcoal-200">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-display text-xl text-charcoal-800">{value.title}</h3>
                    </div>
                    <p className="text-charcoal-500 text-sm leading-relaxed">{value.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Guarantee Section */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-6">
              <div className="border-l-2 border-sage-500 pl-8">
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-sage-600 mb-4 block">
                  Our Guarantee
                </span>
                <h2 className="font-display text-3xl text-charcoal-800 mb-6">
                  If we don't find issues,<br />
                  <span className="italic text-sage-600">you get a full refund.</span>
                </h2>
                <p className="text-charcoal-500 leading-relaxed mb-6">
                  No questions asked. We're confident in our analysis, and we put our money
                  where our mouth is. If we don't find any billing errors, overcharges, or
                  savings opportunities, you get 100% of your $79 back.
                </p>
                <p className="text-charcoal-500 leading-relaxed">
                  You also keep 100% of any savings you achieve. We don't take a cut of your
                  refunds or negotiate on your behalf for a percentage. Your savings are yours.
                </p>
              </div>
            </div>
            <div className="lg:col-span-4 lg:col-start-9 flex items-center">
              <div className="w-full border border-sage-200 bg-sage-50/30 p-8 text-center">
                <span className="font-display text-6xl text-sage-300 block">100%</span>
                <span className="text-charcoal-600 block mt-2">Money-back guarantee</span>
              </div>
            </div>
          </div>
        </section>

        {/* Free Tools Section */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-11">
              <div className="flex items-center gap-4 mb-2">
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">Free Resources</span>
              </div>
              <h2 className="font-display text-2xl text-charcoal-800">Tools for everyone</h2>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Link href="/charity-calculator" className="group border border-charcoal-100 bg-white p-8 hover:border-charcoal-300 transition-colors">
              <span className="font-display text-3xl text-charcoal-200 block mb-4">01</span>
              <h3 className="font-display text-xl text-charcoal-800 mb-2 group-hover:text-coral-600 transition-colors">
                Charity Care Calculator
              </h3>
              <p className="text-sm text-charcoal-500 mb-4">
                Check if you qualify for financial assistance based on your income and household size.
              </p>
              <span className="text-sm text-coral-600 flex items-center gap-2">
                Try it free
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </span>
            </Link>

            <Link href="/price-check" className="group border border-charcoal-100 bg-white p-8 hover:border-charcoal-300 transition-colors">
              <span className="font-display text-3xl text-charcoal-200 block mb-4">02</span>
              <h3 className="font-display text-xl text-charcoal-800 mb-2 group-hover:text-coral-600 transition-colors">
                Price Lookup
              </h3>
              <p className="text-sm text-charcoal-500 mb-4">
                Compare procedure prices across hospitals and against Medicare rates.
              </p>
              <span className="text-sm text-coral-600 flex items-center gap-2">
                Try it free
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </span>
            </Link>

            <Link href="/guide" className="group border border-charcoal-100 bg-white p-8 hover:border-charcoal-300 transition-colors">
              <span className="font-display text-3xl text-charcoal-200 block mb-4">03</span>
              <h3 className="font-display text-xl text-charcoal-800 mb-2 group-hover:text-coral-600 transition-colors">
                Patient Guides
              </h3>
              <p className="text-sm text-charcoal-500 mb-4">
                Learn how to request itemized bills, apply for charity care, and dispute errors.
              </p>
              <span className="text-sm text-coral-600 flex items-center gap-2">
                Read guides
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </span>
            </Link>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-sage-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-sage-600">Get Started</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800 mb-6">
                Ready to fight<br />
                <span className="italic">your bill?</span>
              </h2>
              <p className="text-lg text-charcoal-500 mb-8">
                Upload your bill and see what we can find in minutes.
                If we don't find any issues, you get your money back.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="/upload"
                  className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-charcoal-800 text-cream-50 font-medium hover:bg-charcoal-900 transition-colors"
                >
                  Analyze My Bill
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center px-8 py-4 border border-charcoal-300 text-charcoal-700 font-medium hover:border-charcoal-500 transition-colors"
                >
                  Contact Us
                </Link>
              </div>
            </div>
            <div className="text-right hidden lg:block">
              <span className="font-display text-[8rem] leading-none text-charcoal-100">$79</span>
              <span className="block text-charcoal-400 mt-2">one-time fee, money-back guarantee</span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-charcoal-100 mt-12">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-12">
          <div className="grid md:grid-cols-4 gap-8 mb-12">
            <div className="md:col-span-2">
              <Link href="/" className="font-display text-2xl text-charcoal-800 tracking-tight">
                BillDefender
              </Link>
              <p className="text-charcoal-500 mt-4 max-w-sm">
                Fighting for fair medical bills. We help patients identify billing errors
                and save money on healthcare costs.
              </p>
            </div>
            <div>
              <span className="text-[0.65rem] uppercase tracking-wide text-charcoal-400 block mb-4">Resources</span>
              <div className="space-y-3">
                <Link href="/guide" className="block text-charcoal-600 hover:text-coral-600 transition-colors">Patient Guides</Link>
                <Link href="/charity-calculator" className="block text-charcoal-600 hover:text-coral-600 transition-colors">Charity Calculator</Link>
                <Link href="/price-check" className="block text-charcoal-600 hover:text-coral-600 transition-colors">Price Lookup</Link>
              </div>
            </div>
            <div>
              <span className="text-[0.65rem] uppercase tracking-wide text-charcoal-400 block mb-4">Company</span>
              <div className="space-y-3">
                <Link href="/about" className="block text-charcoal-600 hover:text-coral-600 transition-colors">About Us</Link>
                <Link href="/contact" className="block text-charcoal-600 hover:text-coral-600 transition-colors">Contact</Link>
                <Link href="/privacy" className="block text-charcoal-600 hover:text-coral-600 transition-colors">Privacy Policy</Link>
                <Link href="/terms" className="block text-charcoal-600 hover:text-coral-600 transition-colors">Terms of Service</Link>
              </div>
            </div>
          </div>
          <div className="border-t border-charcoal-100 pt-8 text-center text-sm text-charcoal-400">
            &copy; {new Date().getFullYear()} BillDefender. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
