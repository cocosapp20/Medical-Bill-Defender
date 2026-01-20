'use client';

// Dispute Letter Page - Editorial Style
// Dedicated page for viewing, editing, and downloading dispute letters

import { useState, useRef } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

// ============================================================================
// TYPES
// ============================================================================

interface LetterSection {
  id: string;
  title: string;
  content: string;
  isEditable: boolean;
}

// ============================================================================
// MAIN PAGE
// ============================================================================

export default function LetterPage() {
  const params = useParams();
  const letterId = params.id as string;
  const letterRef = useRef<HTMLDivElement>(null);

  // Mock data - would come from API in production
  const [letterData, setLetterData] = useState({
    hospital: 'Memorial Regional Hospital',
    hospitalAddress: '123 Medical Center Drive\nAnytown, ST 12345',
    patientName: '[Your Name]',
    accountNumber: '[Account Number]',
    dateOfService: '2024-01-15',
    totalBilled: 12450,
    potentialSavings: 8250,
  });

  const [sections, setSections] = useState<LetterSection[]>([
    {
      id: 'intro',
      title: 'Introduction',
      content: `I am writing to formally dispute and request a review of my medical bill for services rendered on ${new Date(letterData.dateOfService).toLocaleDateString()}. The total amount billed is $${letterData.totalBilled.toLocaleString()}, which I believe contains errors and may not reflect appropriate charges.`,
      isEditable: true,
    },
    {
      id: 'financial',
      title: 'Financial Assistance Request',
      content: `As a 501(c)(3) nonprofit organization, your facility is required under IRS regulations (Section 501(r)) to maintain a Financial Assistance Policy (FAP) and make it reasonably available to patients. I am requesting a copy of your FAP and an application for financial assistance.

Based on my household income and size, I believe I may qualify for assistance under your program. I request that you:
• Provide me with a Financial Assistance Application within 10 business days
• Suspend any collection activity while my application is under review
• Apply any eligible discount retroactively to this account`,
      isEditable: true,
    },
    {
      id: 'coding',
      title: 'Billing Code Concerns',
      content: `Upon reviewing my itemized statement, I have identified potential billing errors that require your attention:

1. Evaluation and Management Coding (CPT 99285): The high-level emergency visit code was billed. Please verify this level is supported by the medical documentation and meets the requirements for this code level.

2. Laboratory Panel Unbundling: Certain laboratory tests appear to have been billed separately in addition to a comprehensive panel, which may constitute improper unbundling. Please review and correct if applicable.

I request an audit of these charges against my medical records to ensure accuracy.`,
      isEditable: true,
    },
    {
      id: 'pricing',
      title: 'Price Transparency Concerns',
      content: `Under the Hospital Price Transparency Rule (45 CFR 180), hospitals are required to make standard charges publicly available. My review indicates that several charges on this bill exceed:

• Your facility's published cash/self-pay rates
• The regional average for comparable services
• Medicare reimbursement rates by more than 300%

I request that you provide the following:
• Your facility's chargemaster rate for each service billed
• The Medicare rate for each service
• Your facility's cash/self-pay rate for uninsured patients`,
      isEditable: true,
    },
    {
      id: 'closing',
      title: 'Closing',
      content: `I am acting in good faith to resolve this matter and pay a fair amount for the services I received. I request a written response within 30 calendar days addressing each of the concerns outlined above.

Please direct all correspondence regarding this matter to my address below. I reserve all rights under applicable state and federal consumer protection laws.

Thank you for your prompt attention to this matter.`,
      isEditable: true,
    },
  ]);

  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSectionEdit = (id: string, newContent: string) => {
    setSections(prev => prev.map(s =>
      s.id === id ? { ...s, content: newContent } : s
    ));
  };

  const handleCopyText = async () => {
    const fullLetter = generateFullLetter();
    await navigator.clipboard.writeText(fullLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generateFullLetter = () => {
    const today = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    return `${today}

Patient Accounts Department
${letterData.hospital}
${letterData.hospitalAddress}

Re: Formal Dispute and Account Review Request
Account Number: ${letterData.accountNumber}
Date of Service: ${new Date(letterData.dateOfService).toLocaleDateString()}

To Whom It May Concern,

${sections.map(s => s.content).join('\n\n')}

Sincerely,

${letterData.patientName}
[Your Address]
[City, State ZIP]
[Phone Number]
[Email Address]`;
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Navigation */}
      <nav className="border-b border-charcoal-100 bg-cream-50 print:hidden">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="flex items-center justify-between h-20">
            <Link href="/" className="font-display text-2xl text-charcoal-800 tracking-tight">
              BillDefender
            </Link>
            <Link
              href={`/report/${letterId}`}
              className="text-sm text-charcoal-500 hover:text-charcoal-800 transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Report
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Page Header */}
        <section className="py-16 border-b border-charcoal-100 print:py-8 print:border-0">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1 flex items-start print:hidden">
              <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
                <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                  Dispute Letter
                </span>
              </div>
            </div>
            <div className="lg:col-span-7">
              <div className="flex items-center gap-4 mb-4 print:hidden">
                <div className="w-12 h-px bg-coral-500"></div>
                <span className="text-[0.75rem] uppercase tracking-[0.2em] text-coral-600">
                  Letter #{letterId?.slice(-8)}
                </span>
              </div>
              <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.1] text-charcoal-800 tracking-tight mb-4">
                Your Dispute Letter
              </h1>
              <p className="text-charcoal-500 print:hidden">
                Customized for {letterData.hospital} &middot; {new Date(letterData.dateOfService).toLocaleDateString()}
              </p>
            </div>
            <div className="lg:col-span-4 flex items-end print:hidden">
              <div className="w-full border-l-2 border-sage-500 bg-sage-50/50 p-6">
                <span className="text-[0.65rem] uppercase tracking-wide text-sage-600 block mb-2">
                  Potential Savings
                </span>
                <span className="font-display text-3xl text-charcoal-800">
                  ${letterData.potentialSavings.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Action Bar */}
        <section className="py-6 border-b border-charcoal-100 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-[0.65rem] uppercase tracking-wide text-charcoal-400">Actions</span>
              <div className="w-8 h-px bg-charcoal-200"></div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleCopyText}
                className="px-5 py-2.5 text-sm text-charcoal-600 border border-charcoal-200 hover:border-charcoal-400 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                {copied ? 'Copied!' : 'Copy Text'}
              </button>
              <button
                onClick={handlePrint}
                className="px-5 py-2.5 text-sm text-charcoal-600 border border-charcoal-200 hover:border-charcoal-400 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print
              </button>
              <button className="px-5 py-2.5 text-sm font-medium bg-charcoal-800 text-cream-50 hover:bg-charcoal-900 transition-colors flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download PDF
              </button>
            </div>
          </div>
        </section>

        {/* Letter Content */}
        <section className="py-12 print:py-0">
          <div className="grid lg:grid-cols-12 gap-12 print:block">
            {/* Letter Preview */}
            <div className="lg:col-span-8 print:col-span-12">
              <div
                ref={letterRef}
                className="border border-charcoal-100 bg-white shadow-sm print:border-0 print:shadow-none"
              >
                {/* Letter Header */}
                <div className="p-8 md:p-12 border-b border-charcoal-100 print:border-0">
                  <p className="text-charcoal-600 mb-8">
                    {new Date().toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>

                  <div className="space-y-1 text-charcoal-700 mb-8">
                    <p>Patient Accounts Department</p>
                    <p className="font-medium">{letterData.hospital}</p>
                    <p className="whitespace-pre-line text-sm text-charcoal-500">{letterData.hospitalAddress}</p>
                  </div>

                  <div className="space-y-1 text-sm text-charcoal-600">
                    <p><span className="font-medium">Re:</span> Formal Dispute and Account Review Request</p>
                    <p><span className="font-medium">Account Number:</span> {letterData.accountNumber}</p>
                    <p><span className="font-medium">Date of Service:</span> {new Date(letterData.dateOfService).toLocaleDateString()}</p>
                  </div>
                </div>

                {/* Letter Body */}
                <div className="p-8 md:p-12">
                  <p className="text-charcoal-700 mb-8">To Whom It May Concern,</p>

                  {/* Editable Sections */}
                  <div className="space-y-8">
                    {sections.map((section, index) => (
                      <div
                        key={section.id}
                        className={`group relative transition-all print:border-0 ${
                          activeSection === section.id ? 'bg-sage-50/30' : ''
                        }`}
                        onMouseEnter={() => setActiveSection(section.id)}
                        onMouseLeave={() => setActiveSection(null)}
                      >
                        {/* Section Number - Editorial Style */}
                        <div className="flex items-start gap-4 print:block">
                          <span className="font-display text-2xl text-charcoal-200 print:hidden">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <div className="flex-1">
                            {editingSection === section.id ? (
                              <div className="space-y-3">
                                <textarea
                                  value={section.content}
                                  onChange={(e) => handleSectionEdit(section.id, e.target.value)}
                                  className="w-full p-4 border border-charcoal-200 bg-white text-charcoal-700 leading-relaxed focus:border-charcoal-400 focus:ring-0 focus:outline-none resize-y min-h-[150px]"
                                  rows={8}
                                />
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => setEditingSection(null)}
                                    className="px-4 py-2 text-sm font-medium bg-charcoal-800 text-cream-50 hover:bg-charcoal-900 transition-colors"
                                  >
                                    Save Changes
                                  </button>
                                  <button
                                    onClick={() => setEditingSection(null)}
                                    className="px-4 py-2 text-sm text-charcoal-500 hover:text-charcoal-700 transition-colors"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <p className="text-charcoal-700 leading-relaxed whitespace-pre-line">
                                  {section.content}
                                </p>
                                {section.isEditable && (
                                  <button
                                    onClick={() => setEditingSection(section.id)}
                                    className="mt-3 text-xs text-charcoal-400 hover:text-coral-600 transition-colors opacity-0 group-hover:opacity-100 flex items-center gap-1 print:hidden"
                                  >
                                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                    </svg>
                                    Edit this section
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Signature Block */}
                  <div className="mt-12 pt-8 border-t border-charcoal-100 print:border-charcoal-300">
                    <p className="text-charcoal-700 mb-8">Sincerely,</p>
                    <div className="space-y-1 text-charcoal-600">
                      <p className="font-medium">{letterData.patientName}</p>
                      <p className="text-sm text-charcoal-400">[Your Address]</p>
                      <p className="text-sm text-charcoal-400">[City, State ZIP]</p>
                      <p className="text-sm text-charcoal-400">[Phone Number]</p>
                      <p className="text-sm text-charcoal-400">[Email Address]</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-4 space-y-6 print:hidden">
              {/* Tips Card */}
              <div className="border border-charcoal-100 bg-white p-6">
                <h3 className="font-display text-lg text-charcoal-800 mb-4">Before You Send</h3>
                <div className="space-y-4">
                  {[
                    { num: '01', text: 'Replace all bracketed fields with your actual information' },
                    { num: '02', text: 'Verify the hospital address is correct' },
                    { num: '03', text: 'Keep a copy for your records' },
                    { num: '04', text: 'Send via certified mail with return receipt' },
                  ].map((tip) => (
                    <div key={tip.num} className="flex gap-3">
                      <span className="font-display text-xl text-charcoal-200">{tip.num}</span>
                      <p className="text-sm text-charcoal-600 pt-0.5">{tip.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* What's Included */}
              <div className="border-l-2 border-teal-500 bg-teal-50/50 p-6">
                <h3 className="font-display text-lg text-charcoal-800 mb-3">What's Included</h3>
                <ul className="space-y-2">
                  {[
                    'Financial assistance request',
                    'Billing code dispute',
                    'Price transparency inquiry',
                    'Legal references',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2 text-sm text-charcoal-600">
                      <svg className="w-4 h-4 text-teal-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Timeline */}
              <div className="border border-charcoal-100 bg-white p-6">
                <h3 className="font-display text-lg text-charcoal-800 mb-4">Expected Timeline</h3>
                <div className="space-y-4">
                  {[
                    { label: 'Send letter', time: 'Today' },
                    { label: 'Hospital acknowledgment', time: '5-10 days' },
                    { label: 'Full response', time: '30 days' },
                    { label: 'Resolution', time: '60-90 days' },
                  ].map((step, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="text-charcoal-600">{step.label}</span>
                      <span className="text-charcoal-400">{step.time}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Help */}
              <div className="border-l-2 border-coral-500 bg-coral-50/50 p-6">
                <h3 className="font-display text-lg text-charcoal-800 mb-2">Need Help?</h3>
                <p className="text-sm text-charcoal-600 mb-4">
                  If you don't receive a response within 30 days, or need additional assistance, we're here to help.
                </p>
                <Link
                  href="/contact"
                  className="text-sm font-medium text-coral-600 hover:text-coral-700 transition-colors"
                >
                  Contact Support &rarr;
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Disclaimer */}
        <section className="py-8 border-t border-charcoal-100 print:hidden">
          <p className="text-xs text-charcoal-400">
            <strong>Disclaimer:</strong> This letter template is provided for informational purposes only and does not constitute legal advice.
            You should review and customize this letter based on your specific situation. For complex disputes or large amounts,
            consider consulting with a healthcare billing advocate or attorney.
          </p>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-charcoal-100 print:hidden">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-8 text-center text-sm text-charcoal-400">
          &copy; {new Date().getFullYear()} BillDefender. All rights reserved.
        </div>
      </footer>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }
          .print\\:hidden {
            display: none !important;
          }
          .print\\:border-0 {
            border: none !important;
          }
          .print\\:shadow-none {
            box-shadow: none !important;
          }
          .print\\:py-0 {
            padding-top: 0 !important;
            padding-bottom: 0 !important;
          }
          .print\\:py-8 {
            padding-top: 2rem !important;
            padding-bottom: 2rem !important;
          }
          .print\\:block {
            display: block !important;
          }
          .print\\:col-span-12 {
            grid-column: span 12 / span 12 !important;
          }
        }
      `}</style>
    </div>
  );
}
