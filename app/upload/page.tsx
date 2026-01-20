'use client';

// Bill Upload Page - Editorial Style
// Step 1: Upload bill -> Step 2: Add details -> Step 3: Payment -> Step 4: Processing

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { UploadDropzone } from '@/components/upload/UploadDropzone';
import { BillDetailsForm } from '@/components/upload/BillDetailsForm';
import { PaymentStep } from '@/components/upload/PaymentStep';
import { ProcessingStep } from '@/components/upload/ProcessingStep';

// ============================================================================
// TYPES
// ============================================================================

export interface UploadedFile {
  file: File;
  preview: string;
  id: string;
}

export interface BillDetails {
  hospitalName: string;
  dateOfService: string;
  totalBilled: string;
  hasInsurance: boolean;
  insuranceType?: string;
  householdSize: string;
  annualIncome: string;
  isEmergency: boolean;
  additionalNotes: string;
}

type Step = 'upload' | 'details' | 'payment' | 'processing';

// ============================================================================
// STEP INDICATOR - Editorial Style
// ============================================================================

function StepIndicator({ currentStep }: { currentStep: Step }) {
  const steps = [
    { id: 'upload', label: 'Upload', number: '01' },
    { id: 'details', label: 'Details', number: '02' },
    { id: 'payment', label: 'Payment', number: '03' },
    { id: 'processing', label: 'Analysis', number: '04' },
  ];

  const currentIndex = steps.findIndex((s) => s.id === currentStep);

  return (
    <div className="border-y border-charcoal-100 py-6 mb-12">
      <div className="flex items-center justify-center gap-4 sm:gap-8">
        {steps.map((step, index) => {
          const isActive = index === currentIndex;
          const isCompleted = index < currentIndex;

          return (
            <div key={step.id} className="flex items-center">
              <div className="flex flex-col items-center gap-1">
                <span
                  className={`font-display text-2xl transition-colors ${
                    isActive
                      ? 'text-coral-500'
                      : isCompleted
                      ? 'text-sage-500'
                      : 'text-charcoal-200'
                  }`}
                >
                  {step.number}
                </span>
                <span
                  className={`text-xs uppercase tracking-wide ${
                    isActive
                      ? 'text-charcoal-700'
                      : isCompleted
                      ? 'text-sage-600'
                      : 'text-charcoal-400'
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`w-8 sm:w-12 lg:w-16 h-px ml-4 sm:ml-8 ${
                    isCompleted ? 'bg-sage-400' : 'bg-charcoal-200'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// STEP HEADERS
// ============================================================================

const stepContent = {
  upload: {
    tag: 'Step 01',
    tagColor: 'coral',
    title: 'Upload your',
    titleItalic: 'bill',
    description: 'Drop your medical bill PDF or image to get started with our 5-point analysis.',
  },
  details: {
    tag: 'Step 02',
    tagColor: 'sage',
    title: 'Tell us about',
    titleItalic: 'your bill',
    description: 'A few details help us give you a more accurate analysis and find all savings opportunities.',
  },
  payment: {
    tag: 'Step 03',
    tagColor: 'teal',
    title: 'Complete your',
    titleItalic: 'order',
    description: 'One-time payment of $79 — no subscriptions, no hidden fees, money-back guarantee.',
  },
  processing: {
    tag: 'Step 04',
    tagColor: 'sage',
    title: 'Analyzing your',
    titleItalic: 'bill',
    description: 'Our system is checking your bill against our comprehensive 5-point analysis.',
  },
};

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================

export default function UploadPage() {
  const [currentStep, setCurrentStep] = useState<Step>('upload');
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [billDetails, setBillDetails] = useState<BillDetails | null>(null);
  const [analysisId, setAnalysisId] = useState<string | null>(null);

  const handleFilesUploaded = useCallback((files: UploadedFile[]) => {
    setUploadedFiles(files);
    setCurrentStep('details');
  }, []);

  const handleDetailsSubmit = useCallback((details: BillDetails) => {
    setBillDetails(details);
    setCurrentStep('payment');
  }, []);

  const handlePaymentComplete = useCallback((paymentId: string) => {
    // In production, this would create an analysis job
    setAnalysisId(`analysis_${Date.now()}`);
    setCurrentStep('processing');
  }, []);

  const handleBack = useCallback(() => {
    if (currentStep === 'details') setCurrentStep('upload');
    if (currentStep === 'payment') setCurrentStep('details');
  }, [currentStep]);

  const content = stepContent[currentStep];
  const tagColorClasses = {
    coral: 'bg-coral-500 text-coral-600',
    sage: 'bg-sage-500 text-sage-600',
    teal: 'bg-teal-500 text-teal-600',
  };
  const tagColor = tagColorClasses[content.tagColor as keyof typeof tagColorClasses];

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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Hero Header - editorial style */}
        <section className="py-16 border-b border-charcoal-100">
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-1 flex items-start">
              <div className="transform -rotate-180 hidden lg:block" style={{ writingMode: 'vertical-rl' }}>
                <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                  Bill Analysis
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="flex items-center gap-4 mb-6">
                <div className={`w-12 h-px ${tagColor.split(' ')[0]}`}></div>
                <span className={`text-[0.75rem] uppercase tracking-[0.2em] ${tagColor.split(' ')[1]}`}>
                  {content.tag}
                </span>
              </div>
              <h1 className="font-display text-[clamp(2rem,4vw,3.5rem)] leading-[1.1] text-charcoal-800 tracking-tight">
                {content.title}<br />
                <span className="italic">{content.titleItalic}</span>
              </h1>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <p className="text-lg text-charcoal-500 leading-relaxed">
                {content.description}
              </p>
            </div>
          </div>
        </section>

        {/* Step Indicator */}
        <StepIndicator currentStep={currentStep} />

        {/* Step Content */}
        <div className="max-w-3xl mx-auto pb-16">
          <div className="transition-all duration-300">
            {currentStep === 'upload' && (
              <UploadDropzone onFilesUploaded={handleFilesUploaded} existingFiles={uploadedFiles} />
            )}

            {currentStep === 'details' && (
              <BillDetailsForm
                onSubmit={handleDetailsSubmit}
                onBack={handleBack}
                initialData={billDetails}
                uploadedFiles={uploadedFiles}
              />
            )}

            {currentStep === 'payment' && (
              <PaymentStep
                onComplete={handlePaymentComplete}
                onBack={handleBack}
                billDetails={billDetails!}
              />
            )}

            {currentStep === 'processing' && (
              <ProcessingStep analysisId={analysisId!} />
            )}
          </div>

          {/* Free Care Refund Callout */}
          <div className="mt-12 border-l-2 border-sage-500 bg-sage-50/50 p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 border border-sage-300 flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-sage-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="font-display text-lg text-charcoal-800 mb-1">
                  Qualify for free care? <span className="italic text-sage-600">Get your $79 back.</span>
                </h3>
                <p className="text-sm text-charcoal-600 leading-relaxed">
                  If our analysis shows you qualify for 100% charity care (free treatment) based on your income,
                  we'll refund your full $79. You shouldn't pay us when your entire bill could be eliminated.
                </p>
              </div>
            </div>
          </div>

          {/* Trust Badges - editorial style */}
          <div className="mt-8 pt-8 border-t border-charcoal-100">
            <div className="grid grid-cols-3 gap-px bg-charcoal-100">
              <div className="bg-cream-50 p-6 text-center">
                <svg className="w-5 h-5 text-sage-500 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="text-sm text-charcoal-600">HIPAA Compliant</span>
              </div>
              <div className="bg-cream-50 p-6 text-center">
                <svg className="w-5 h-5 text-sage-500 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="text-sm text-charcoal-600">256-bit Encryption</span>
              </div>
              <div className="bg-cream-50 p-6 text-center">
                <svg className="w-5 h-5 text-sage-500 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="text-sm text-charcoal-600">Money-Back Guarantee</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer - minimal */}
      <footer className="border-t border-charcoal-100">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-8 text-center text-sm text-charcoal-400">
          Your data is encrypted and never shared.
        </div>
      </footer>
    </div>
  );
}
