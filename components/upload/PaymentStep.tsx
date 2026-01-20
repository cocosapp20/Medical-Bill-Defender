'use client';

// Payment Step Component - Editorial Style
// Mock payment UI (would integrate with Stripe in production)

import { useState } from 'react';

interface BillDetails {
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

interface PaymentStepProps {
  onComplete: (paymentId: string) => void;
  onBack: () => void;
  billDetails: BillDetails;
}

export function PaymentStep({ onComplete, onBack, billDetails }: PaymentStepProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    // Simulate payment processing
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // In production, this would call Stripe API
    const mockPaymentId = `pi_${Date.now()}`;
    onComplete(mockPaymentId);
  };

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length) {
      return parts.join(' ');
    } else {
      return value;
    }
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (v.length >= 2) {
      return `${v.substring(0, 2)}/${v.substring(2, 4)}`;
    }
    return v;
  };

  const includedItems = [
    'Complete 5-point analysis',
    'Charity care eligibility check',
    'Price comparison report',
    'Coding error detection',
    'Custom dispute letter',
    'Settlement strategy',
  ];

  return (
    <div className="grid lg:grid-cols-12 gap-8">
      {/* Order Summary - Left */}
      <div className="lg:col-span-5">
        <div className="border border-charcoal-100 bg-white p-6 sticky top-24">
          <h3 className="font-display text-xl text-charcoal-800 mb-6">Order Summary</h3>

          <div className="space-y-3 pb-6 border-b border-charcoal-100">
            <div className="flex justify-between">
              <span className="text-charcoal-500">Bill Analysis</span>
              <span className="font-display text-lg text-charcoal-800">$79</span>
            </div>
            <div className="text-sm text-charcoal-400">
              <p>Hospital: {billDetails.hospitalName}</p>
              <p>Bill Amount: ${parseFloat(billDetails.totalBilled).toLocaleString()}</p>
            </div>
          </div>

          <div className="py-4 border-b border-charcoal-100">
            <div className="flex justify-between">
              <span className="font-medium text-charcoal-800">Total</span>
              <span className="font-display text-2xl text-charcoal-800">$79</span>
            </div>
          </div>

          {/* What's Included */}
          <div className="pt-6">
            <p className="text-[0.65rem] uppercase tracking-wide text-charcoal-400 mb-4">What's Included</p>
            <ul className="space-y-2">
              {includedItems.map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-charcoal-600">
                  <svg className="w-4 h-4 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Guarantee */}
          <div className="mt-6 border-l-2 border-sage-500 bg-sage-50/50 p-4">
            <p className="text-sm font-medium text-charcoal-800">Money-Back Guarantee</p>
            <p className="text-sm text-charcoal-500">
              If we don't find any issues or savings opportunities, we'll refund your full $79.
            </p>
          </div>
        </div>
      </div>

      {/* Payment Form - Right */}
      <div className="lg:col-span-7">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="border border-charcoal-100 bg-white p-6">
            <h3 className="font-display text-xl text-charcoal-800 mb-6">Payment Details</h3>

            <div className="space-y-6">
              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                />
                <p className="mt-2 text-xs text-charcoal-400">We'll send your analysis report here</p>
              </div>

              {/* Name on Card */}
              <div>
                <label htmlFor="name" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                  Name on Card
                </label>
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Smith"
                  required
                  className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                />
              </div>

              {/* Card Number */}
              <div>
                <label htmlFor="cardNumber" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                  Card Number
                </label>
                <input
                  type="text"
                  id="cardNumber"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  placeholder="4242 4242 4242 4242"
                  maxLength={19}
                  required
                  className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                />
              </div>

              {/* Expiry and CVC */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label htmlFor="expiry" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                    Expiry Date
                  </label>
                  <input
                    type="text"
                    id="expiry"
                    value={expiry}
                    onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                    placeholder="MM/YY"
                    maxLength={5}
                    required
                    className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="cvc" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                    CVC
                  </label>
                  <input
                    type="text"
                    id="cvc"
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value.replace(/[^0-9]/g, '').substring(0, 4))}
                    placeholder="123"
                    maxLength={4}
                    required
                    className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Security Badges */}
          <div className="flex items-center justify-center gap-8 py-4 text-sm text-charcoal-400">
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              SSL Encrypted
            </span>
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4 text-sage-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              PCI Compliant
            </span>
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={onBack}
              disabled={isProcessing}
              className="px-6 py-3 font-medium text-charcoal-600 border border-charcoal-200 hover:border-charcoal-400 transition-colors disabled:opacity-50"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="flex-1 py-4 bg-charcoal-800 text-cream-50 font-medium hover:bg-charcoal-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              {isProcessing ? (
                <>
                  <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </>
              ) : (
                <>
                  Pay $79 & Start Analysis
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
