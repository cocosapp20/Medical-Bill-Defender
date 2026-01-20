'use client';

import { useState } from 'react';
import Link from 'next/link';

// 2024 Federal Poverty Level Guidelines
const FPL_2024 = {
  1: 15060,
  2: 20440,
  3: 25820,
  4: 31200,
  5: 36580,
  6: 41960,
  7: 47340,
  8: 52720,
};

export default function CharityCalculator() {
  const [householdSize, setHouseholdSize] = useState<number>(1);
  const [annualIncome, setAnnualIncome] = useState<string>('');
  const [showResults, setShowResults] = useState(false);

  const calculateEligibility = () => {
    const income = parseFloat(annualIncome) || 0;
    const fpl = FPL_2024[householdSize as keyof typeof FPL_2024] || FPL_2024[8];
    const fplPercentage = (income / fpl) * 100;

    let eligibility: 'full' | 'high' | 'medium' | 'low' | 'unlikely';
    let discountRange: string;
    let description: string;

    if (fplPercentage <= 200) {
      eligibility = 'full';
      discountRange = '100%';
      description = 'You likely qualify for FREE care at most nonprofit hospitals.';
    } else if (fplPercentage <= 300) {
      eligibility = 'high';
      discountRange = '50-75%';
      description = 'You likely qualify for significant discounts at most nonprofit hospitals.';
    } else if (fplPercentage <= 400) {
      eligibility = 'medium';
      discountRange = '25-50%';
      description = 'You may qualify for partial discounts at many nonprofit hospitals.';
    } else if (fplPercentage <= 500) {
      eligibility = 'low';
      discountRange = '10-25%';
      description = 'Some hospitals offer assistance at this income level. It\'s worth applying.';
    } else {
      eligibility = 'unlikely';
      discountRange = 'Varies';
      description = 'You may not qualify for standard charity care, but other options exist.';
    }

    return { fplPercentage, eligibility, discountRange, description, fpl };
  };

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    setShowResults(true);
  };

  const result = calculateEligibility();

  const eligibilityColors = {
    full: { bg: 'bg-sage-50', border: 'border-sage-500', text: 'text-sage-700', accent: 'text-sage-600' },
    high: { bg: 'bg-sage-50', border: 'border-sage-500', text: 'text-sage-700', accent: 'text-sage-600' },
    medium: { bg: 'bg-teal-50', border: 'border-teal-500', text: 'text-teal-700', accent: 'text-teal-600' },
    low: { bg: 'bg-coral-50', border: 'border-coral-500', text: 'text-coral-700', accent: 'text-coral-600' },
    unlikely: { bg: 'bg-charcoal-50', border: 'border-charcoal-300', text: 'text-charcoal-600', accent: 'text-charcoal-500' },
  };

  const nextSteps = [
    'Request the hospital\'s Financial Assistance Policy',
    'Gather income documentation (pay stubs, tax returns)',
    'Submit a financial assistance application',
  ];

  const notes = [
    'This calculator provides estimates only. Each hospital sets its own eligibility criteria.',
    'Many hospitals offer assistance above 400% FPL — it\'s always worth asking.',
    'Eligibility is typically based on income at the time of service, not current income.',
    'Assets are sometimes considered, but many hospitals only look at income.',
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
        <section className="py-20 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1 flex items-start">
              <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
                <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                  Free Tool
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-sage-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-sage-600">Calculator</span>
              </div>
              <h1 className="font-display text-[clamp(2rem,4vw,3.5rem)] leading-[1.1] text-charcoal-800 tracking-tight">
                Charity care<br />
                <span className="italic">eligibility</span>
              </h1>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-lg text-charcoal-500 leading-relaxed">
                Check if you might qualify for hospital financial assistance based on federal poverty guidelines.
              </p>
            </div>
          </div>
        </section>

        {/* Calculator Section */}
        <section className="py-16">
          <div className="grid lg:grid-cols-12 gap-12">
            {/* Calculator Form - Left */}
            <div className="lg:col-span-5">
              <div className="border border-charcoal-100 bg-white p-8 md:p-10">
                <form onSubmit={handleCalculate} className="space-y-8">
                  {/* Household Size */}
                  <div>
                    <label htmlFor="householdSize" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                      Household Size
                    </label>
                    <select
                      id="householdSize"
                      value={householdSize}
                      onChange={(e) => {
                        setHouseholdSize(parseInt(e.target.value));
                        setShowResults(false);
                      }}
                      className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                        <option key={num} value={num}>
                          {num} {num === 1 ? 'person' : 'people'}
                        </option>
                      ))}
                    </select>
                    <p className="mt-2 text-xs text-charcoal-400">
                      Include yourself, spouse, and dependents
                    </p>
                  </div>

                  {/* Annual Income */}
                  <div>
                    <label htmlFor="annualIncome" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                      Annual Household Income
                    </label>
                    <div className="relative">
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 text-charcoal-400">$</span>
                      <input
                        type="number"
                        id="annualIncome"
                        value={annualIncome}
                        onChange={(e) => {
                          setAnnualIncome(e.target.value);
                          setShowResults(false);
                        }}
                        placeholder="0"
                        className="w-full px-0 py-3 pl-4 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                      />
                    </div>
                    <p className="mt-2 text-xs text-charcoal-400">
                      Total income before taxes from all sources
                    </p>
                  </div>

                  {/* Calculate Button */}
                  <button
                    type="submit"
                    className="w-full py-4 bg-charcoal-800 text-cream-50 font-medium hover:bg-charcoal-900 transition-colors flex items-center justify-center gap-3"
                  >
                    Check Eligibility
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </button>
                </form>
              </div>
            </div>

            {/* Results - Right */}
            <div className="lg:col-span-7">
              {showResults && annualIncome ? (
                <div className="space-y-8">
                  {/* Result Card */}
                  <div className={`border-l-2 ${eligibilityColors[result.eligibility].border} ${eligibilityColors[result.eligibility].bg} p-8 md:p-10`}>
                    <span className={`text-[0.75rem] uppercase tracking-[0.2em] ${eligibilityColors[result.eligibility].accent} block mb-4`}>
                      {result.fplPercentage.toFixed(0)}% of Federal Poverty Level
                    </span>
                    <div className="font-display text-5xl md:text-6xl text-charcoal-800 mb-4">
                      {result.discountRange}
                    </div>
                    <p className={`text-lg ${eligibilityColors[result.eligibility].text}`}>
                      {result.description}
                    </p>

                    {/* Income Details */}
                    <div className="grid grid-cols-2 gap-px bg-charcoal-100 mt-8">
                      <div className="bg-white p-6">
                        <span className="text-xs uppercase tracking-wide text-charcoal-400 block mb-1">Your Income</span>
                        <span className="font-display text-2xl text-charcoal-800">
                          ${parseFloat(annualIncome).toLocaleString()}
                        </span>
                      </div>
                      <div className="bg-white p-6">
                        <span className="text-xs uppercase tracking-wide text-charcoal-400 block mb-1">FPL ({householdSize} {householdSize === 1 ? 'person' : 'people'})</span>
                        <span className="font-display text-2xl text-charcoal-800">
                          ${result.fpl.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Next Steps */}
                  <div className="border border-charcoal-100 bg-white p-8">
                    <h3 className="font-display text-xl text-charcoal-800 mb-6">Recommended next steps</h3>
                    <div className="space-y-4">
                      {nextSteps.map((step, i) => (
                        <div key={i} className="flex items-start gap-4">
                          <span className="font-display text-2xl text-charcoal-200">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span className="text-charcoal-600 pt-1">{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center border border-dashed border-charcoal-200 p-12 text-center">
                  <div>
                    <span className="font-display text-6xl text-charcoal-100 block mb-4">?</span>
                    <p className="text-charcoal-400">Enter your information to see your estimated eligibility</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* FPL Reference Table */}
        <section className="py-16 border-t border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-5">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Reference</span>
              </div>
              <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] text-charcoal-800">
                2024 Federal<br />
                <span className="italic">Poverty Level</span>
              </h2>
            </div>
          </div>

          <div className="border border-charcoal-100 bg-white">
            <div className="grid grid-cols-4 border-b border-charcoal-100 bg-charcoal-50">
              <div className="p-4 md:p-6 font-medium text-charcoal-700 text-sm uppercase tracking-wide">Size</div>
              <div className="p-4 md:p-6 font-medium text-charcoal-700 text-sm uppercase tracking-wide text-right">100% FPL</div>
              <div className="p-4 md:p-6 font-medium text-charcoal-700 text-sm uppercase tracking-wide text-right">200% FPL</div>
              <div className="p-4 md:p-6 font-medium text-charcoal-700 text-sm uppercase tracking-wide text-right">400% FPL</div>
            </div>
            {Object.entries(FPL_2024).map(([size, amount]) => (
              <div key={size} className="grid grid-cols-4 border-b border-charcoal-100 last:border-b-0">
                <div className="p-4 md:p-6 text-charcoal-600">{size} {parseInt(size) === 1 ? 'person' : 'people'}</div>
                <div className="p-4 md:p-6 text-right text-charcoal-600">${amount.toLocaleString()}</div>
                <div className="p-4 md:p-6 text-right text-charcoal-600">${(amount * 2).toLocaleString()}</div>
                <div className="p-4 md:p-6 text-right text-charcoal-600">${(amount * 4).toLocaleString()}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-charcoal-400">
            Source: U.S. Department of Health & Human Services. For the 48 contiguous states.
          </p>
        </section>

        {/* Important Notes */}
        <section className="py-16 border-t border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-4">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">Notes</span>
              </div>
              <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] text-charcoal-800">
                Important<br />
                <span className="italic">information</span>
              </h2>
            </div>
            <div className="lg:col-span-7">
              <div className="space-y-4">
                {notes.map((note, i) => (
                  <div key={i} className="flex items-start gap-4 p-6 border-l-2 border-teal-500 bg-teal-50/50">
                    <svg className="w-5 h-5 text-teal-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                    <span className="text-charcoal-700">{note}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 border-t border-charcoal-100">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">Full Analysis</span>
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] text-charcoal-800 mb-6">
                Ready to fight<br />
                <span className="italic">your bill?</span>
              </h2>
              <p className="text-lg text-charcoal-500 mb-8">
                Our full analysis checks charity care eligibility plus 4 other ways to reduce your bill.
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
                  href="/guide/charity-care"
                  className="inline-flex items-center justify-center px-8 py-4 border border-charcoal-300 text-charcoal-700 font-medium hover:border-charcoal-500 transition-colors"
                >
                  Learn More
                </Link>
              </div>
            </div>
            <div className="text-right hidden lg:block">
              <span className="font-display text-[8rem] leading-none text-charcoal-100">$79</span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer - minimal */}
      <footer className="border-t border-charcoal-100">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-8 text-center text-sm text-charcoal-400">
          This calculator is for educational purposes only and is not financial advice.
        </div>
      </footer>
    </div>
  );
}
