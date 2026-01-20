import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Free Guides & Tools | BillDefender',
  description: 'Free resources to help you fight medical bills: charity care eligibility calculator, price comparison tool, and step-by-step guides.',
  keywords: ['medical bill guides', 'charity care', 'hospital financial assistance', 'medical bill help', 'free tools'],
  openGraph: {
    title: 'Free Medical Bill Guides & Tools | BillDefender',
    description: 'Access free calculators, price comparison tools, and guides to help reduce your medical bills.',
    type: 'website',
  },
};

const guides = [
  {
    number: '01',
    slug: 'charity-care',
    title: 'Hospital Charity Care',
    description: 'Learn how nonprofit hospitals must offer financial assistance and how to apply for 50-100% off.',
  },
  {
    number: '02',
    slug: 'itemized-bill',
    title: 'Get an Itemized Bill',
    description: 'Your right to see every charge and how to request one from any hospital.',
  },
];

const tools = [
  {
    number: '01',
    href: '/charity-calculator',
    title: 'Charity Calculator',
    description: 'Check if you might qualify for hospital financial assistance programs.',
  },
  {
    number: '02',
    href: '/price-check',
    title: 'Price Check',
    description: 'Compare your charges to typical prices for common procedures.',
  },
];

export default function GuidesPage() {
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
        {/* Hero - editorial style */}
        <section className="py-24 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1 flex items-start">
              <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
                <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                  Resources
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Free Access</span>
              </div>
              <h1 className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1.1] text-charcoal-800 tracking-tight">
                Guides &<br />
                <span className="italic">resources</span>
              </h1>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-xl text-charcoal-500 leading-relaxed">
                Free educational content to help you understand and fight unfair medical bills.
                No signup required.
              </p>
            </div>
          </div>
        </section>

        {/* Guides Section */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-5">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-sage-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-sage-600">Guides</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                Educational<br />
                <span className="italic">guides</span>
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-px bg-charcoal-100">
            {guides.map((guide) => (
              <Link
                key={guide.slug}
                href={`/guide/${guide.slug}`}
                className="bg-white p-10 group hover:bg-cream-50 transition-colors"
              >
                <span className="font-display text-5xl text-charcoal-100 group-hover:text-sage-200 transition-colors">
                  {guide.number}
                </span>
                <h3 className="font-display text-xl text-charcoal-800 mt-4 mb-3 group-hover:text-charcoal-900">
                  {guide.title}
                </h3>
                <p className="text-charcoal-500 mb-6 leading-relaxed">
                  {guide.description}
                </p>
                <div className="flex items-center gap-2 text-sm text-charcoal-600 group-hover:text-sage-600 transition-colors">
                  <span>Read guide</span>
                  <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Tools Section */}
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-5">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Tools</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800">
                Free<br />
                <span className="italic">calculators</span>
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-px bg-charcoal-100">
            {tools.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="bg-white p-10 group hover:bg-cream-50 transition-colors"
              >
                <span className="font-display text-5xl text-charcoal-100 group-hover:text-teal-200 transition-colors">
                  {tool.number}
                </span>
                <h3 className="font-display text-xl text-charcoal-800 mt-4 mb-3 group-hover:text-charcoal-900">
                  {tool.title}
                </h3>
                <p className="text-charcoal-500 mb-6 leading-relaxed">
                  {tool.description}
                </p>
                <div className="flex items-center gap-2 text-sm text-charcoal-600 group-hover:text-teal-600 transition-colors">
                  <span>Use tool</span>
                  <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">Full Analysis</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800 mb-6">
                Ready for a<br />
                <span className="italic">complete review?</span>
              </h2>
              <p className="text-lg text-charcoal-500 mb-8">
                Upload your bill and we'll check for charity care eligibility,
                coding errors, price gouging, and more.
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
              <span className="font-display text-[8rem] leading-none text-charcoal-100">$79</span>
              <span className="block text-charcoal-400 mt-2">one-time fee</span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer - minimal */}
      <footer className="border-t border-charcoal-100">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-8 text-center text-sm text-charcoal-400">
          All content is for educational purposes only.
        </div>
      </footer>
    </div>
  );
}
