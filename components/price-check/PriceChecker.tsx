'use client';

import { useState } from 'react';
import Link from 'next/link';

// Sample procedure database
const PROCEDURES = [
  { code: '99213', name: 'Office Visit - Established Patient (Level 3)', lowPrice: 75, avgPrice: 130, highPrice: 250 },
  { code: '99214', name: 'Office Visit - Established Patient (Level 4)', lowPrice: 100, avgPrice: 175, highPrice: 350 },
  { code: '99283', name: 'Emergency Room Visit (Level 3)', lowPrice: 250, avgPrice: 450, highPrice: 900 },
  { code: '99284', name: 'Emergency Room Visit (Level 4)', lowPrice: 400, avgPrice: 700, highPrice: 1400 },
  { code: '99285', name: 'Emergency Room Visit (Level 5)', lowPrice: 600, avgPrice: 1100, highPrice: 2200 },
  { code: '70553', name: 'MRI Brain with Contrast', lowPrice: 400, avgPrice: 1200, highPrice: 3500 },
  { code: '71250', name: 'CT Chest without Contrast', lowPrice: 200, avgPrice: 600, highPrice: 2000 },
  { code: '71260', name: 'CT Chest with Contrast', lowPrice: 300, avgPrice: 800, highPrice: 2500 },
  { code: '74177', name: 'CT Abdomen/Pelvis with Contrast', lowPrice: 400, avgPrice: 1000, highPrice: 3000 },
  { code: '73721', name: 'MRI Lower Extremity Joint', lowPrice: 300, avgPrice: 900, highPrice: 2500 },
  { code: '80053', name: 'Comprehensive Metabolic Panel', lowPrice: 15, avgPrice: 45, highPrice: 200 },
  { code: '85025', name: 'Complete Blood Count (CBC)', lowPrice: 10, avgPrice: 30, highPrice: 150 },
  { code: '36415', name: 'Blood Draw (Venipuncture)', lowPrice: 5, avgPrice: 25, highPrice: 75 },
  { code: '93000', name: 'EKG/ECG', lowPrice: 25, avgPrice: 75, highPrice: 250 },
  { code: '43239', name: 'Upper GI Endoscopy with Biopsy', lowPrice: 800, avgPrice: 2500, highPrice: 6000 },
  { code: '45380', name: 'Colonoscopy with Biopsy', lowPrice: 1000, avgPrice: 3000, highPrice: 7000 },
  { code: '27447', name: 'Total Knee Replacement', lowPrice: 15000, avgPrice: 35000, highPrice: 70000 },
  { code: '27130', name: 'Total Hip Replacement', lowPrice: 15000, avgPrice: 32000, highPrice: 65000 },
  { code: '59400', name: 'Vaginal Delivery (Global)', lowPrice: 3000, avgPrice: 8000, highPrice: 15000 },
  { code: '59510', name: 'C-Section Delivery (Global)', lowPrice: 5000, avgPrice: 12000, highPrice: 25000 },
];

export default function PriceChecker() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProcedure, setSelectedProcedure] = useState<typeof PROCEDURES[0] | null>(null);
  const [yourPrice, setYourPrice] = useState('');

  const filteredProcedures = searchTerm.length >= 2
    ? PROCEDURES.filter(
        (p) =>
          p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.code.includes(searchTerm)
      )
    : [];

  const getPriceComparison = () => {
    if (!selectedProcedure || !yourPrice) return null;
    const price = parseFloat(yourPrice);
    const { lowPrice, avgPrice, highPrice } = selectedProcedure;

    if (price <= lowPrice) {
      return { status: 'excellent', message: 'Your price is excellent — below the typical low range.', color: 'sage' };
    } else if (price <= avgPrice) {
      return { status: 'fair', message: 'Your price is fair — within the normal range.', color: 'teal' };
    } else if (price <= highPrice) {
      return { status: 'high', message: 'Your price is on the high end. You may be able to negotiate.', color: 'coral' };
    } else {
      return { status: 'excessive', message: 'Your price appears excessive. This is worth disputing.', color: 'coral' };
    }
  };

  const comparison = getPriceComparison();

  const comparisonColors = {
    sage: { bg: 'bg-sage-50', border: 'border-sage-500', text: 'text-sage-700', accent: 'text-sage-600' },
    teal: { bg: 'bg-teal-50', border: 'border-teal-500', text: 'text-teal-700', accent: 'text-teal-600' },
    coral: { bg: 'bg-coral-50', border: 'border-coral-500', text: 'text-coral-700', accent: 'text-coral-600' },
  };

  const infoNotes = [
    'Prices shown are typical US ranges and vary by location, facility type, and insurance status.',
    'Hospital prices are often 2-5x higher than outpatient surgery centers or clinics.',
    'Cash/self-pay prices are often significantly lower than billed charges.',
    'This tool is for educational purposes — your actual fair price may vary.',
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
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Price Check</span>
              </div>
              <h1 className="font-display text-[clamp(2rem,4vw,3.5rem)] leading-[1.1] text-charcoal-800 tracking-tight">
                Medical price<br />
                <span className="italic">comparison</span>
              </h1>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-lg text-charcoal-500 leading-relaxed">
                Compare your medical bill charges to typical prices in the US. Identify potential overcharges.
              </p>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <section className="py-16">
          <div className="grid lg:grid-cols-12 gap-12">
            {/* Search & Form - Left */}
            <div className="lg:col-span-5">
              {/* Search Box */}
              <div className="border border-charcoal-100 bg-white p-8 md:p-10 mb-6">
                <label htmlFor="search" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                  Search for a Procedure
                </label>
                <div className="relative">
                  <svg className="absolute left-0 top-1/2 -translate-y-1/2 w-5 h-5 text-charcoal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    id="search"
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setSelectedProcedure(null);
                    }}
                    placeholder="Name or CPT code (e.g., 'MRI' or '70553')"
                    className="w-full px-0 py-3 pl-8 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                  />
                </div>

                {/* Search Results */}
                {filteredProcedures.length > 0 && !selectedProcedure && (
                  <div className="mt-6 border-t border-charcoal-100 pt-4 space-y-2">
                    {filteredProcedures.map((procedure) => (
                      <button
                        key={procedure.code}
                        onClick={() => {
                          setSelectedProcedure(procedure);
                          setSearchTerm(procedure.name);
                        }}
                        className="w-full p-4 text-left hover:bg-cream-50 border border-charcoal-100 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-mono text-charcoal-400 bg-charcoal-50 px-2 py-0.5 mr-2">
                              {procedure.code}
                            </span>
                            <span className="text-charcoal-700 text-sm">{procedure.name}</span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {searchTerm.length >= 2 && filteredProcedures.length === 0 && !selectedProcedure && (
                  <p className="mt-6 text-sm text-charcoal-400 text-center py-4 border-t border-charcoal-100">
                    No procedures found. Try a different search term.
                  </p>
                )}
              </div>

              {/* Common Procedures */}
              <div className="border border-charcoal-100 bg-white">
                <div className="p-6 border-b border-charcoal-100">
                  <h3 className="font-display text-lg text-charcoal-800">Common Procedures</h3>
                </div>
                <div className="divide-y divide-charcoal-100">
                  {PROCEDURES.slice(0, 6).map((procedure) => (
                    <button
                      key={procedure.code}
                      onClick={() => {
                        setSelectedProcedure(procedure);
                        setSearchTerm(procedure.name);
                      }}
                      className="w-full p-4 text-left hover:bg-cream-50 transition-colors flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono text-charcoal-400 bg-charcoal-50 px-2 py-0.5">
                          {procedure.code}
                        </span>
                        <span className="text-sm text-charcoal-700">{procedure.name}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Results - Right */}
            <div className="lg:col-span-7">
              {selectedProcedure ? (
                <div className="space-y-6">
                  {/* Selected Procedure Header */}
                  <div className="flex items-start justify-between border-b border-charcoal-100 pb-6">
                    <div>
                      <span className="text-xs font-mono text-charcoal-400 bg-charcoal-50 px-2 py-1">
                        CPT {selectedProcedure.code}
                      </span>
                      <h2 className="font-display text-2xl text-charcoal-800 mt-3">{selectedProcedure.name}</h2>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedProcedure(null);
                        setSearchTerm('');
                        setYourPrice('');
                      }}
                      className="text-charcoal-400 hover:text-charcoal-600 p-2"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

                  {/* Price Range Grid */}
                  <div className="grid grid-cols-3 gap-px bg-charcoal-100">
                    <div className="bg-sage-50 p-6 text-center">
                      <span className="text-[0.65rem] uppercase tracking-wide text-sage-600 block mb-2">Low</span>
                      <span className="font-display text-3xl text-charcoal-800">${selectedProcedure.lowPrice.toLocaleString()}</span>
                    </div>
                    <div className="bg-teal-50 p-6 text-center">
                      <span className="text-[0.65rem] uppercase tracking-wide text-teal-600 block mb-2">Average</span>
                      <span className="font-display text-3xl text-charcoal-800">${selectedProcedure.avgPrice.toLocaleString()}</span>
                    </div>
                    <div className="bg-coral-50 p-6 text-center">
                      <span className="text-[0.65rem] uppercase tracking-wide text-coral-600 block mb-2">High</span>
                      <span className="font-display text-3xl text-charcoal-800">${selectedProcedure.highPrice.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Compare Your Price */}
                  <div className="border border-charcoal-100 bg-white p-8">
                    <h3 className="font-display text-xl text-charcoal-800 mb-6">Compare your price</h3>
                    <div className="relative">
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 text-charcoal-400 text-lg">$</span>
                      <input
                        type="number"
                        value={yourPrice}
                        onChange={(e) => setYourPrice(e.target.value)}
                        placeholder="Enter the amount you were charged"
                        className="w-full px-0 py-3 pl-6 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 text-xl placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                      />
                    </div>

                    {/* Comparison Result */}
                    {comparison && (
                      <div className={`mt-8 border-l-2 ${comparisonColors[comparison.color as keyof typeof comparisonColors].border} ${comparisonColors[comparison.color as keyof typeof comparisonColors].bg} p-6`}>
                        <p className={`font-medium text-lg ${comparisonColors[comparison.color as keyof typeof comparisonColors].text}`}>
                          {comparison.message}
                        </p>
                        {comparison.status === 'excessive' && (
                          <p className="text-coral-600 mt-3">
                            You were charged ${parseFloat(yourPrice).toLocaleString()}, which is{' '}
                            <strong>
                              {((parseFloat(yourPrice) / selectedProcedure.avgPrice - 1) * 100).toFixed(0)}% above average
                            </strong>.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center border border-dashed border-charcoal-200 p-12 text-center min-h-[400px]">
                  <div>
                    <span className="font-display text-6xl text-charcoal-100 block mb-4">$?</span>
                    <p className="text-charcoal-400">Search for a procedure or select from the list to see price ranges</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* About This Data */}
        <section className="py-16 border-t border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1"></div>
            <div className="lg:col-span-4">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-px bg-teal-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-teal-600">Data</span>
              </div>
              <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] text-charcoal-800">
                About this<br />
                <span className="italic">information</span>
              </h2>
            </div>
            <div className="lg:col-span-7">
              <div className="space-y-4">
                {infoNotes.map((note, i) => (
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
                Get a complete<br />
                <span className="italic">bill analysis</span>
              </h2>
              <p className="text-lg text-charcoal-500 mb-8">
                Our full analysis compares every charge on your bill and identifies all savings opportunities.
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
            </div>
          </div>
        </section>
      </main>

      {/* Footer - minimal */}
      <footer className="border-t border-charcoal-100">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-8 text-center text-sm text-charcoal-400">
          Pricing data is for educational purposes only. Actual prices vary by location and provider.
        </div>
      </footer>
    </div>
  );
}
