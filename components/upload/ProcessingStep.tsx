'use client';

// Processing Step Component - Editorial Style
// Shows analysis progress with animated indicators

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface ProcessingStepProps {
  analysisId: string;
}

interface AnalysisStep {
  id: string;
  label: string;
  description: string;
  status: 'pending' | 'processing' | 'complete';
}

export function ProcessingStep({ analysisId }: ProcessingStepProps) {
  const [steps, setSteps] = useState<AnalysisStep[]>([
    { id: 'extract', label: 'Extracting Data', description: 'Reading your bill with OCR technology', status: 'processing' },
    { id: 'charity', label: 'Charity Care Check', description: 'Checking financial assistance eligibility', status: 'pending' },
    { id: 'coding', label: 'Coding Review', description: 'Detecting billing errors and duplicate charges', status: 'pending' },
    { id: 'pricing', label: 'Price Analysis', description: 'Comparing to fair market rates', status: 'pending' },
    { id: 'balance', label: 'Balance Billing Check', description: 'Checking No Surprises Act protections', status: 'pending' },
    { id: 'letter', label: 'Generating Letter', description: 'Creating your customized dispute letter', status: 'pending' },
  ]);

  const [isComplete, setIsComplete] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Simulate analysis progress
  useEffect(() => {
    const interval = setInterval(() => {
      setSteps((prev) => {
        const newSteps = [...prev];
        const processingIndex = newSteps.findIndex((s) => s.status === 'processing');

        if (processingIndex !== -1) {
          newSteps[processingIndex].status = 'complete';

          if (processingIndex < newSteps.length - 1) {
            newSteps[processingIndex + 1].status = 'processing';
            setCurrentStepIndex(processingIndex + 1);
          } else {
            setIsComplete(true);
            clearInterval(interval);
          }
        }

        return newSteps;
      });
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  const completedSteps = steps.filter((s) => s.status === 'complete').length;
  const progress = Math.round((completedSteps / steps.length) * 100);

  return (
    <div className="max-w-2xl mx-auto">
      {!isComplete ? (
        <>
          {/* Progress Header */}
          <div className="text-center mb-12">
            <span className="font-display text-7xl text-charcoal-800">{progress}%</span>
            <h3 className="font-display text-xl text-charcoal-800 mt-4">
              {steps[currentStepIndex]?.label}
            </h3>
            <p className="text-charcoal-500">{steps[currentStepIndex]?.description}</p>
          </div>

          {/* Progress Bar */}
          <div className="h-1 bg-charcoal-100 mb-12">
            <div
              className="h-full bg-gradient-to-r from-coral-500 to-sage-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Steps List */}
          <div className="space-y-3">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`flex items-center gap-4 p-4 border transition-all ${
                  step.status === 'complete'
                    ? 'border-sage-200 bg-sage-50/50'
                    : step.status === 'processing'
                    ? 'border-charcoal-200 bg-white'
                    : 'border-charcoal-100 bg-cream-50'
                }`}
              >
                {/* Number */}
                <span className={`font-display text-2xl ${
                  step.status === 'complete'
                    ? 'text-sage-500'
                    : step.status === 'processing'
                    ? 'text-coral-500'
                    : 'text-charcoal-200'
                }`}>
                  {String(index + 1).padStart(2, '0')}
                </span>

                {/* Status Icon */}
                <div className="flex-shrink-0">
                  {step.status === 'complete' ? (
                    <svg className="w-5 h-5 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  ) : step.status === 'processing' ? (
                    <svg className="w-5 h-5 text-coral-500 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  ) : (
                    <div className="w-5 h-5 border border-charcoal-200 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 bg-charcoal-200" />
                    </div>
                  )}
                </div>

                {/* Step Info */}
                <div className="flex-1">
                  <p className={`font-medium ${
                    step.status === 'complete'
                      ? 'text-sage-700'
                      : step.status === 'processing'
                      ? 'text-charcoal-800'
                      : 'text-charcoal-400'
                  }`}>
                    {step.label}
                  </p>
                  <p className="text-sm text-charcoal-400">{step.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Info */}
          <div className="mt-8 border-l-2 border-teal-500 bg-teal-50/50 p-4">
            <p className="text-sm text-charcoal-600">
              This usually takes 2-3 minutes. You can close this page — we'll email you when ready.
            </p>
          </div>
        </>
      ) : (
        /* Analysis Complete */
        <div className="text-center">
          {/* Success */}
          <div className="mb-8">
            <span className="font-display text-8xl text-sage-200 block">100%</span>
            <h2 className="font-display text-3xl text-charcoal-800 mt-4">Analysis Complete</h2>
            <p className="text-charcoal-500 mt-2">Your bill has been analyzed. Here's what we found.</p>
          </div>

          {/* Summary Card */}
          <div className="border border-charcoal-100 bg-white p-8 mb-8 text-left">
            <h3 className="font-display text-xl text-charcoal-800 mb-6">Quick Summary</h3>

            <div className="grid grid-cols-2 gap-px bg-charcoal-100 mb-6">
              <div className="bg-sage-50 p-6">
                <p className="text-[0.65rem] uppercase tracking-wide text-sage-600 mb-1">Potential Savings</p>
                <p className="font-display text-3xl text-charcoal-800">$3,450</p>
              </div>
              <div className="bg-coral-50 p-6">
                <p className="text-[0.65rem] uppercase tracking-wide text-coral-600 mb-1">Issues Found</p>
                <p className="font-display text-3xl text-charcoal-800">4</p>
              </div>
            </div>

            <ul className="space-y-3">
              {[
                'You may qualify for charity care (50% discount)',
                'Found 2 coding errors (duplicate charges)',
                '3 items priced above fair market rate',
                'Custom dispute letter generated',
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-sm text-charcoal-600">
                  <svg className="w-4 h-4 text-sage-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          <div className="space-y-4">
            <Link
              href={`/report/${analysisId}`}
              className="block w-full py-4 bg-charcoal-800 text-cream-50 font-medium hover:bg-charcoal-900 transition-all text-center"
            >
              View Full Report
              <svg className="w-4 h-4 inline-block ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>

            <Link
              href={`/letter/${analysisId}`}
              className="block w-full py-4 border border-charcoal-200 text-charcoal-700 font-medium hover:border-charcoal-400 transition-colors text-center"
            >
              Download Dispute Letter
            </Link>
          </div>

          {/* Email Confirmation */}
          <p className="mt-6 text-sm text-charcoal-400">
            We've also sent these results to your email.
          </p>
        </div>
      )}
    </div>
  );
}
