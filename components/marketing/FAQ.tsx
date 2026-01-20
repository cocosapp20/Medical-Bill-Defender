'use client';

// FAQ Section - Editorial Style
// Clean accordion with minimal design

import { useState } from 'react';

const faqs = [
  {
    question: 'What types of bills can you analyze?',
    answer: 'Any itemized medical bill, hospital statement, or EOB with procedure codes. If you only have a summary, request an itemized statement from billing first.',
  },
  {
    question: 'How long does the analysis take?',
    answer: 'Most analyses complete in 10-15 minutes. We extract data, run 5-point analysis, and generate your dispute letter. Email notification when ready.',
  },
  {
    question: 'What if you don\'t find any issues?',
    answer: 'Full refund guaranteed. If we find no errors, overcharges, or savings opportunities, you get your $79 back.',
  },
  {
    question: 'Do you send the dispute letter for me?',
    answer: 'No. We generate a customized letter citing specific issues, but you send it. This keeps you in control and avoids legal complications.',
  },
  {
    question: 'What is charity care?',
    answer: 'Financial assistance that nonprofit hospitals must offer under IRS 501(r). If income is below certain thresholds, you may qualify for 50-100% off.',
  },
  {
    question: 'What is the No Surprises Act?',
    answer: 'Federal law (effective 2022) protecting patients from surprise bills in emergencies and certain out-of-network situations.',
  },
  {
    question: 'How do you protect my data?',
    answer: 'Encrypted in transit and at rest. HIPAA-compliant infrastructure. Never shared with third parties. Deleted after analysis.',
  },
  {
    question: 'Can I use this for bills in collections?',
    answer: 'Yes. We identify errors to strengthen your negotiating position. Settlement strategy feature is particularly helpful here.',
  },
];

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="relative py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Section header - editorial style */}
        <div className="grid lg:grid-cols-12 gap-8 mb-16">
          <div className="lg:col-span-1 flex items-start">
            <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
              <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                Support
              </span>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-px bg-coral-500"></div>
              <span className="text-editorial-sm uppercase tracking-[0.2em] text-coral-600">FAQ</span>
            </div>
            <h2 className="font-display text-editorial-lg text-charcoal-800">
              Common<br />
              <span className="italic">questions</span>
            </h2>
          </div>
          <div className="lg:col-span-6 flex items-end">
            <p className="text-lg text-charcoal-500 max-w-md">
              Everything you need to know about fighting your medical bill.
            </p>
          </div>
        </div>

        {/* FAQ list - editorial accordion */}
        <div className="max-w-3xl mx-auto border-t border-charcoal-100">
          {faqs.map((faq, index) => (
            <div key={faq.question} className="border-b border-charcoal-100">
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="w-full py-6 flex items-start justify-between text-left group"
              >
                <span className={`font-display text-lg transition-colors ${openIndex === index ? 'text-coral-600' : 'text-charcoal-800 group-hover:text-charcoal-600'}`}>
                  {faq.question}
                </span>
                <svg
                  className={`w-5 h-5 flex-shrink-0 ml-4 transition-transform ${openIndex === index ? 'rotate-45 text-coral-500' : 'text-charcoal-400'}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                </svg>
              </button>
              {openIndex === index && (
                <div className="pb-6">
                  <p className="text-charcoal-500 leading-relaxed">{faq.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Contact */}
        <div className="mt-16 text-center">
          <span className="text-charcoal-500 block mb-4">Still have questions?</span>
          <a
            href="mailto:support@billdefender.com"
            className="inline-flex items-center gap-2 text-charcoal-800 hover:text-coral-600 transition-colors"
          >
            <span className="font-display text-xl">Contact support</span>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
