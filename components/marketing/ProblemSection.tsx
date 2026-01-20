'use client';

// Problem Section - Editorial Style
// Magazine-style layout with dramatic typography

export function ProblemSection() {
  const problems = [
    {
      number: '01',
      title: 'Incomprehensible',
      description: 'CPT codes, EOBs, "facility fees" — medical bills read like another language. That\'s not an accident.',
    },
    {
      number: '02',
      title: 'Unpredictable',
      description: 'An MRI costs $400 or $4,000 depending on where you go. Same machine. Same results. Wildly different bills.',
    },
    {
      number: '03',
      title: 'Hidden Help',
      description: 'Nonprofit hospitals must offer financial assistance. Most don\'t advertise it. Millions who qualify never apply.',
    },
    {
      number: '04',
      title: 'Unknown Rights',
      description: 'The No Surprises Act protects you from surprise bills. But you have to know to cite it — and how.',
    },
  ];

  return (
    <section className="relative py-24 bg-cream-50">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Section header - editorial style */}
        <div className="grid lg:grid-cols-12 gap-8 mb-20">
          <div className="lg:col-span-1 flex items-start">
            <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
              <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                The Problem
              </span>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-px bg-coral-500"></div>
              <span className="text-editorial-sm uppercase tracking-[0.2em] text-coral-600">Issue No. 02</span>
            </div>
            <h2 className="font-display text-editorial-lg text-charcoal-800">
              Medical billing<br />
              <span className="italic">wasn't built</span><br />
              to be fair to you
            </h2>
          </div>
          <div className="lg:col-span-5 flex items-end">
            <p className="text-lg text-charcoal-500 max-w-md leading-relaxed">
              Hospitals have entire departments — lawyers, billing specialists,
              collection agencies — working to maximize what you pay.
              You have a confusing piece of paper.
            </p>
          </div>
        </div>

        {/* Problems grid - editorial style */}
        <div className="grid md:grid-cols-2 gap-px bg-charcoal-100 mb-20">
          {problems.map((problem) => (
            <div
              key={problem.number}
              className="bg-cream-50 p-10 group hover:bg-white transition-colors"
            >
              <span className="font-display text-6xl text-charcoal-100 group-hover:text-coral-200 transition-colors">
                {problem.number}
              </span>
              <h3 className="font-display text-2xl text-charcoal-800 mt-4 mb-4">
                {problem.title}
              </h3>
              <p className="text-charcoal-500 leading-relaxed">
                {problem.description}
              </p>
            </div>
          ))}
        </div>

        {/* Hope section - editorial callout */}
        <div className="relative border-l-2 border-sage-500 pl-8 md:pl-12 py-8">
          <span className="text-editorial-sm uppercase tracking-[0.2em] text-sage-600 mb-4 block">
            What most people don't know
          </span>
          <h3 className="font-display text-3xl md:text-4xl text-charcoal-800 mb-6">
            Disputes work.<br />
            <span className="italic text-sage-600">More often than you'd think.</span>
          </h3>
          <p className="text-lg text-charcoal-500 max-w-2xl leading-relaxed">
            When patients challenge bills with documented evidence — citing specific errors,
            referencing fair pricing data, or requesting financial assistance —
            hospitals routinely reduce charges. The key is knowing what to ask for.
          </p>
        </div>
      </div>
    </section>
  );
}
