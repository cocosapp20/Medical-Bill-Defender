'use client';

// Free Tools Section - Editorial Style
// Clean grid with minimal cards

import Link from 'next/link';

const tools = [
  {
    title: 'Charity Calculator',
    description: 'Check financial assistance eligibility at nonprofit hospitals.',
    href: '/charity-calculator',
  },
  {
    title: 'Price Check',
    description: 'Compare your charges to typical prices for common procedures.',
    href: '/price-check',
  },
  {
    title: 'Charity Care Guide',
    description: 'Learn how 501(c)(3) hospitals must offer financial assistance.',
    href: '/guide/charity-care',
  },
  {
    title: 'Itemized Bill Guide',
    description: 'Your right to see exactly what you\'re being charged for.',
    href: '/guide/itemized-bill',
  },
];

export function FreeTools() {
  return (
    <section className="py-24 bg-cream-50">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Section header - editorial style */}
        <div className="grid lg:grid-cols-12 gap-8 mb-16">
          <div className="lg:col-span-1 flex items-start">
            <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
              <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                Resources
              </span>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-px bg-teal-500"></div>
              <span className="text-editorial-sm uppercase tracking-[0.2em] text-teal-600">Free Tools</span>
            </div>
            <h2 className="font-display text-editorial-lg text-charcoal-800">
              Start here.<br />
              <span className="italic">No signup required.</span>
            </h2>
          </div>
          <div className="lg:col-span-6 flex items-end">
            <p className="text-lg text-charcoal-500 max-w-md">
              Understand your options before deciding if you need our full analysis.
              Everyone deserves access to this information.
            </p>
          </div>
        </div>

        {/* Tools grid - editorial minimal */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-px bg-charcoal-100">
          {tools.map((tool, index) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="bg-white p-8 group hover:bg-cream-50 transition-colors"
            >
              <span className="font-display text-5xl text-charcoal-100 group-hover:text-teal-200 transition-colors">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="font-display text-xl text-charcoal-800 mt-4 mb-3 group-hover:text-charcoal-900">
                {tool.title}
              </h3>
              <p className="text-charcoal-500 text-sm mb-6 leading-relaxed">
                {tool.description}
              </p>
              <div className="flex items-center gap-2 text-sm text-charcoal-600 group-hover:text-teal-600 transition-colors">
                <span>Use free</span>
                <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
