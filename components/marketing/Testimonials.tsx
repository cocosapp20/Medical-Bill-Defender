'use client';

// Methodology Section - Editorial Style
// Shows data sources and approach with magazine-style layout

const dataSources = [
  {
    name: 'CMS Medicare Data',
    description: 'Federal benchmark for medical pricing',
    source: 'cms.gov',
  },
  {
    name: 'Hospital Price Files',
    description: 'Published prices (required since 2021)',
    source: 'CMS mandate',
  },
  {
    name: 'NCCI Edits Database',
    description: 'Billing code validation rules',
    source: 'CMS NCCI',
  },
  {
    name: 'IRS 501(r) Rules',
    description: 'Charity care requirements',
    source: 'IRS.gov',
  },
];

export function Testimonials() {
  return (
    <section className="relative py-24 bg-sage-50">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Section header - editorial style */}
        <div className="grid lg:grid-cols-12 gap-8 mb-20">
          <div className="lg:col-span-1 flex items-start">
            <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
              <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                Methodology
              </span>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-px bg-sage-500"></div>
              <span className="text-editorial-sm uppercase tracking-[0.2em] text-sage-600">Our Approach</span>
            </div>
            <h2 className="font-display text-editorial-lg text-charcoal-800">
              Real data.<br />
              <span className="italic">Real regulations.</span>
            </h2>
          </div>
          <div className="lg:col-span-6 flex items-end">
            <p className="text-lg text-charcoal-500 max-w-md">
              We don't guess. Every analysis is backed by federal databases,
              hospital pricing data, and healthcare regulations.
            </p>
          </div>
        </div>

        {/* Stats row - editorial style */}
        <div className="grid md:grid-cols-3 gap-px bg-charcoal-100 mb-20">
          <div className="bg-white p-10">
            <span className="font-display text-5xl text-charcoal-800">30-80%</span>
            <span className="block text-charcoal-500 mt-3 mb-4">of bills contain errors</span>
            <span className="text-xs text-charcoal-400 border-t border-charcoal-100 pt-4 block">
              Medical Billing Advocates of America
            </span>
          </div>
          <div className="bg-white p-10">
            <span className="font-display text-5xl text-charcoal-800">$500-10k</span>
            <span className="block text-charcoal-500 mt-3 mb-4">typical dispute range</span>
            <span className="text-xs text-charcoal-400 border-t border-charcoal-100 pt-4 block">
              Patient advocacy reports
            </span>
          </div>
          <div className="bg-white p-10">
            <span className="font-display text-5xl text-charcoal-800">501(c)(3)</span>
            <span className="block text-charcoal-500 mt-3 mb-4">nonprofits must offer charity care</span>
            <span className="text-xs text-charcoal-400 border-t border-charcoal-100 pt-4 block">
              IRS Section 501(r), since 2014
            </span>
          </div>
        </div>

        {/* Data sources - minimal list */}
        <div className="border-t border-charcoal-200 pt-12">
          <span className="text-editorial-sm uppercase tracking-[0.2em] text-charcoal-400 mb-8 block">
            Data Sources
          </span>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {dataSources.map((source) => (
              <div key={source.name}>
                <h4 className="font-display text-lg text-charcoal-800 mb-2">{source.name}</h4>
                <p className="text-sm text-charcoal-500 mb-2">{source.description}</p>
                <span className="text-xs uppercase tracking-wider text-charcoal-400">{source.source}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Trust indicators - minimal */}
        <div className="flex flex-wrap items-center justify-center gap-8 mt-16 pt-12 border-t border-charcoal-200 text-sm text-charcoal-500">
          <span className="flex items-center gap-2">
            <svg className="w-4 h-4 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            HIPAA Compliant
          </span>
          <span className="flex items-center gap-2">
            <svg className="w-4 h-4 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
            </svg>
            256-bit Encrypted
          </span>
          <span className="flex items-center gap-2">
            <svg className="w-4 h-4 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            Files Deleted After Analysis
          </span>
        </div>
      </div>
    </section>
  );
}
