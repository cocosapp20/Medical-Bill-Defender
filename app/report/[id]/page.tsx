'use client';

// Analysis Report Page - Editorial Style
// Shows detailed bill analysis results

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

// ============================================================================
// TYPES
// ============================================================================

interface AnalysisSection {
  id: string;
  title: string;
  status: 'success' | 'warning' | 'error' | 'info';
  summary: string;
  details: string[];
  savings?: number;
}

// ============================================================================
// STATUS BADGE - Editorial Style
// ============================================================================

function StatusBadge({ status }: { status: string }) {
  const styles = {
    success: 'bg-sage-500 text-white',
    warning: 'bg-coral-500 text-white',
    error: 'bg-red-500 text-white',
    info: 'bg-charcoal-200 text-charcoal-600',
  };

  const labels = {
    success: 'Issue Found',
    warning: 'Review Needed',
    error: 'Action Required',
    info: 'No Issues',
  };

  return (
    <span className={`px-2 py-0.5 text-[0.65rem] uppercase tracking-wide font-medium ${styles[status as keyof typeof styles]}`}>
      {labels[status as keyof typeof labels]}
    </span>
  );
}

// ============================================================================
// SECTION CARD - Editorial Style
// ============================================================================

function SectionCard({ section, isExpanded, onToggle }: {
  section: AnalysisSection;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const borderColors = {
    success: 'border-l-sage-500',
    warning: 'border-l-coral-500',
    error: 'border-l-red-500',
    info: 'border-l-charcoal-200',
  };

  return (
    <div className={`border border-charcoal-100 border-l-2 ${borderColors[section.status]} bg-white transition-colors`}>
      <button
        onClick={onToggle}
        className="w-full p-6 text-left flex items-start justify-between gap-4"
      >
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="font-display text-lg text-charcoal-800">{section.title}</h3>
            <StatusBadge status={section.status} />
          </div>
          <p className="text-charcoal-500 text-sm">{section.summary}</p>
        </div>

        <div className="flex items-center gap-6">
          {section.savings && section.savings > 0 && (
            <div className="text-right">
              <div className="font-display text-2xl text-sage-600">
                ${section.savings.toLocaleString()}
              </div>
              <div className="text-[0.65rem] uppercase tracking-wide text-charcoal-400">potential savings</div>
            </div>
          )}
          <svg
            className={`w-5 h-5 text-charcoal-400 transition-transform ${isExpanded ? 'rotate-45' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
          </svg>
        </div>
      </button>

      {isExpanded && (
        <div className="px-6 pb-6 border-t border-charcoal-100">
          <ul className="mt-4 space-y-3">
            {section.details.map((detail, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-charcoal-600">
                <span className="font-display text-lg text-charcoal-200">{String(i + 1).padStart(2, '0')}</span>
                <span className="pt-0.5">{detail}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MAIN PAGE
// ============================================================================

export default function ReportPage() {
  const params = useParams();
  const reportId = params.id as string;

  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['charity']));
  const [activeTab, setActiveTab] = useState<'summary' | 'details' | 'letter'>('summary');

  // This would come from API in production
  const report = {
    id: reportId,
    createdAt: new Date().toISOString(),
    hospital: 'Memorial Regional Hospital',
    dateOfService: '2024-01-15',
    originalAmount: 12450,
    estimatedFairValue: 4200,
    potentialSavings: {
      low: 3200,
      high: 8250,
    },
    sections: [
      {
        id: 'charity',
        title: 'Financial Assistance Eligibility',
        status: 'success' as const,
        summary: 'Based on your income, you may qualify for a significant discount under the hospital\'s charity care program.',
        savings: 6225,
        details: [
          'Your household income places you at approximately 215% of the Federal Poverty Level.',
          'Memorial Regional Hospital is a 501(c)(3) nonprofit and must offer financial assistance under IRS regulations.',
          'Their published policy shows discounts of 50-75% for patients at your income level.',
          'You\'ll need to complete their financial assistance application (included in your letter packet).',
        ],
      },
      {
        id: 'coding',
        title: 'Billing Code Review',
        status: 'warning' as const,
        summary: 'We identified 2 potential coding issues that should be reviewed by the billing department.',
        savings: 890,
        details: [
          'CPT code 99285 (high-level ER visit) was billed, but documentation typically supports 99284 for similar cases.',
          'Lab panel 80053 appears to include tests also billed separately (potential unbundling).',
          'These findings should be reviewed with your medical records for confirmation.',
        ],
      },
      {
        id: 'pricing',
        title: 'Price Comparison',
        status: 'warning' as const,
        summary: 'Several charges exceed typical rates for your region.',
        savings: 1135,
        details: [
          'CT scan billed at $3,200 vs. regional average of $1,800-$2,400.',
          'IV supplies charged at $450 vs. typical range of $150-$250.',
          'The hospital\'s own cash price (from their published price list) is 40% lower than what you were billed.',
        ],
      },
      {
        id: 'nsa',
        title: 'No Surprises Act Review',
        status: 'info' as const,
        summary: 'No apparent balance billing violations detected based on the information provided.',
        details: [
          'All providers appear to be in-network based on facility billing.',
          'This was not classified as emergency care, so standard network rules apply.',
          'If any providers were out-of-network without your consent, additional protections may apply.',
        ],
      },
    ] as AnalysisSection[],
  };

  const toggleSection = (id: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const totalPotentialSavings = report.sections.reduce((sum, s) => sum + (s.savings || 0), 0);

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Navigation - editorial style */}
      <nav className="border-b border-charcoal-100 bg-cream-50">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="flex items-center justify-between h-20">
            <Link href="/" className="font-display text-2xl text-charcoal-800 tracking-tight">
              BillDefender
            </Link>
            <div className="flex items-center gap-4">
              <button className="text-sm text-charcoal-500 hover:text-charcoal-800 transition-colors">
                Download PDF
              </button>
              <button className="px-6 py-2 bg-charcoal-800 text-cream-50 text-sm font-medium hover:bg-charcoal-900 transition-colors">
                Get Dispute Letter
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Report Header - editorial style */}
        <section className="py-16 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1 flex items-start">
              <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
                <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                  Analysis
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-px bg-sage-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-sage-600">Report #{reportId?.slice(-8)}</span>
              </div>
              <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.1] text-charcoal-800 tracking-tight mb-4">
                {report.hospital}
              </h1>
              <p className="text-charcoal-500">
                Service date: {new Date(report.dateOfService).toLocaleDateString()} &middot; Generated {new Date().toLocaleDateString()}
              </p>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <div className="w-full">
                <div className="border-l-2 border-sage-500 bg-sage-50/50 p-6">
                  <span className="text-[0.65rem] uppercase tracking-wide text-sage-600 block mb-2">Potential Savings</span>
                  <span className="font-display text-4xl text-charcoal-800">
                    ${report.potentialSavings.low.toLocaleString()} - ${report.potentialSavings.high.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Summary Stats */}
        <section className="py-8 border-b border-charcoal-100">
          <div className="grid grid-cols-3 gap-px bg-charcoal-100">
            <div className="bg-cream-50 p-6">
              <span className="text-[0.65rem] uppercase tracking-wide text-charcoal-400 block mb-2">Amount Billed</span>
              <span className="font-display text-3xl text-charcoal-800">${report.originalAmount.toLocaleString()}</span>
            </div>
            <div className="bg-cream-50 p-6">
              <span className="text-[0.65rem] uppercase tracking-wide text-charcoal-400 block mb-2">Estimated Fair Value</span>
              <span className="font-display text-3xl text-teal-600">${report.estimatedFairValue.toLocaleString()}</span>
            </div>
            <div className="bg-cream-50 p-6">
              <span className="text-[0.65rem] uppercase tracking-wide text-charcoal-400 block mb-2">You May Be Overpaying</span>
              <span className="font-display text-3xl text-coral-600">${(report.originalAmount - report.estimatedFairValue).toLocaleString()}</span>
            </div>
          </div>
        </section>

        {/* Tabs - editorial style */}
        <section className="py-8 border-b border-charcoal-100">
          <div className="flex gap-8">
            {[
              { id: 'summary', label: 'Summary' },
              { id: 'details', label: 'Full Analysis' },
              { id: 'letter', label: 'Dispute Letter' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`pb-2 text-sm font-medium transition-colors border-b-2 ${
                  activeTab === tab.id
                    ? 'border-charcoal-800 text-charcoal-800'
                    : 'border-transparent text-charcoal-400 hover:text-charcoal-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </section>

        {/* Tab Content */}
        <section className="py-12">
          {activeTab === 'summary' && (
            <div className="grid lg:grid-cols-12 gap-12">
              <div className="lg:col-span-7 space-y-8">
                {/* Key Findings */}
                <div>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-px bg-coral-500"></div>
                    <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">Key Findings</span>
                  </div>
                  <div className="space-y-4">
                    {report.sections.filter(s => s.status !== 'info').map((section, i) => (
                      <div key={section.id} className="flex items-start gap-4">
                        <span className="font-display text-2xl text-charcoal-200">{String(i + 1).padStart(2, '0')}</span>
                        <div className="flex-1 border-l-2 border-charcoal-100 pl-4">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-display text-lg text-charcoal-800">{section.title}</span>
                            {section.savings && (
                              <span className="text-sage-600 text-sm font-medium">+${section.savings.toLocaleString()}</span>
                            )}
                          </div>
                          <p className="text-sm text-charcoal-500">{section.summary}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                {/* Recommended Actions */}
                <div className="border border-charcoal-100 bg-white p-8">
                  <h3 className="font-display text-xl text-charcoal-800 mb-6">Next Steps</h3>
                  <div className="space-y-6">
                    {[
                      { title: 'Apply for Financial Assistance', desc: 'Submit the charity care application. This has the highest potential impact.' },
                      { title: 'Request an Itemized Bill Review', desc: 'Send the dispute letter requesting review of the coding issues.' },
                      { title: 'Negotiate Based on Fair Pricing', desc: 'Use our pricing data to negotiate a fair rate.' },
                    ].map((step, i) => (
                      <div key={i} className="flex gap-4">
                        <span className="font-display text-2xl text-coral-200">{String(i + 1).padStart(2, '0')}</span>
                        <div>
                          <div className="font-medium text-charcoal-800">{step.title}</div>
                          <div className="text-sm text-charcoal-500">{step.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'details' && (
            <div className="space-y-4">
              {report.sections.map((section) => (
                <SectionCard
                  key={section.id}
                  section={section}
                  isExpanded={expandedSections.has(section.id)}
                  onToggle={() => toggleSection(section.id)}
                />
              ))}
            </div>
          )}

          {activeTab === 'letter' && (
            <div className="grid lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8">
                <div className="border border-charcoal-100 bg-white">
                  <div className="flex items-center justify-between p-6 border-b border-charcoal-100">
                    <h2 className="font-display text-xl text-charcoal-800">Your Dispute Letter</h2>
                    <div className="flex gap-3">
                      <button className="px-4 py-2 text-sm text-charcoal-600 border border-charcoal-200 hover:border-charcoal-400 transition-colors">
                        Copy Text
                      </button>
                      <button className="px-4 py-2 text-sm font-medium bg-charcoal-800 text-cream-50 hover:bg-charcoal-900 transition-colors">
                        Download PDF
                      </button>
                    </div>
                  </div>

                  <div className="p-8 font-serif text-charcoal-700 leading-relaxed">
                    <p className="mb-6">{new Date().toLocaleDateString()}</p>

                    <p className="mb-6">
                      Patient Accounts Department<br />
                      {report.hospital}<br />
                      [Hospital Address]
                    </p>

                    <p className="mb-6">Re: Account Review Request</p>

                    <p className="mb-6">To Whom It May Concern,</p>

                    <p className="mb-6">
                      I am writing to request a review of my account for services rendered on {new Date(report.dateOfService).toLocaleDateString()}.
                      After reviewing my itemized statement, I have identified several concerns that I believe warrant your attention.
                    </p>

                    <p className="mb-2 font-semibold">Financial Assistance Request:</p>
                    <p className="mb-6">
                      As a 501(c)(3) nonprofit organization, your facility is required under IRS regulations to maintain a Financial Assistance Policy
                      and make it available to patients. Based on my household income, I believe I may qualify for assistance under your program.
                      Please provide me with an application and suspend any collection activity while my application is under review.
                    </p>

                    <p className="mb-2 font-semibold">Billing Concerns:</p>
                    <p className="mb-4">
                      I have also identified the following items that I request be reviewed:
                    </p>
                    <ul className="list-disc ml-6 mb-6 space-y-1">
                      <li>Evaluation and Management code level (CPT 99285) - please verify this is supported by documentation</li>
                      <li>Laboratory charges that appear to overlap with comprehensive panel</li>
                      <li>Charges that exceed your facility's published cash prices</li>
                    </ul>

                    <p className="mb-6">
                      I request a written response within 30 days addressing these concerns. Please send all correspondence to the address above.
                    </p>

                    <p className="mb-6">Thank you for your attention to this matter.</p>

                    <p>
                      Sincerely,<br />
                      [Your Name]
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4">
                <div className="border-l-2 border-coral-500 bg-coral-50/50 p-6">
                  <h3 className="font-display text-lg text-charcoal-800 mb-3">Before Sending</h3>
                  <p className="text-sm text-charcoal-600">
                    Review this letter and customize it with your specific details.
                    Add the hospital's address, your account number, and your contact information.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Disclaimer */}
        <section className="py-8 border-t border-charcoal-100">
          <p className="text-xs text-charcoal-400">
            <strong>Disclaimer:</strong> This analysis is based on the information you provided and publicly available data.
            It is not legal or medical advice. Results may vary based on your specific circumstances, medical records,
            and the hospital's policies. We recommend consulting with a healthcare billing advocate or attorney for complex disputes.
          </p>
        </section>
      </main>

      {/* Footer - minimal */}
      <footer className="border-t border-charcoal-100">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-8 text-center text-sm text-charcoal-400">
          &copy; {new Date().getFullYear()} BillDefender. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
