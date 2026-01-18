'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  CreditCard,
  FileSignature,
  Shield,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Loader2,
  Rocket
} from 'lucide-react';
import { CardOnFileForm } from '@/components/payments/CardOnFileForm';
import { SignaturePad } from '@/components/signature/SignaturePad';
import { POADocument } from '@/components/legal/POADocument';
import { useAuth } from '@/hooks/useAuth';
import type { BillDetail } from '@/lib/types';

interface ActivateDefenseModalProps {
  bill: BillDetail;
  isOpen: boolean;
  onClose: () => void;
  onActivated: (activation: any) => void;
}

type Step = 'card' | 'poa' | 'review' | 'processing' | 'success';

const STEPS: { id: Step; title: string; icon: typeof CreditCard }[] = [
  { id: 'card', title: 'Payment Method', icon: CreditCard },
  { id: 'poa', title: 'Authorization', icon: FileSignature },
  { id: 'review', title: 'Confirm', icon: Shield },
];

export function ActivateDefenseModal({
  bill,
  isOpen,
  onClose,
  onActivated
}: ActivateDefenseModalProps) {
  const { token } = useAuth();
  const [currentStep, setCurrentStep] = useState<Step>('card');
  const [paymentMethodId, setPaymentMethodId] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientAddress, setPatientAddress] = useState('');
  const [authorizedFee, setAuthorizedFee] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Fee configuration
  const depositAmount = 49;
  const feePercent = 25;
  const maxFee = 2000;
  const potentialSavings = bill.analysis?.potential_savings_high || bill.analysis?.potential_savings_low || 0;
  const estimatedFee = Math.min(potentialSavings * (feePercent / 100), maxFee);

  const handleCardSuccess = (pmId: string) => {
    setPaymentMethodId(pmId);
    setCurrentStep('poa');
    setError(null);
  };

  const handleCardError = (err: string) => {
    setError(err);
  };

  const handleSignatureChange = (dataUrl: string | null) => {
    setSignature(dataUrl);
  };

  const handleActivate = async () => {
    if (!token || !paymentMethodId || !signature || !patientName || !authorizedFee) {
      setError('Please complete all required fields');
      return;
    }

    setIsProcessing(true);
    setCurrentStep('processing');
    setError(null);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/cases/bills/${bill.id}/activate`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            payment_method_id: paymentMethodId,
            poa_signature: signature,
            patient_name: patientName,
            patient_address: patientAddress || null,
            authorize_fee: authorizedFee,
          }),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to activate case');
      }

      const activation = await response.json();
      setCurrentStep('success');
      setTimeout(() => {
        onActivated(activation);
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Activation failed');
      setCurrentStep('review');
    } finally {
      setIsProcessing(false);
    }
  };

  const canProceedToReview = signature && patientName.trim().length > 0;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
              <Rocket className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Activate Defense Team</h2>
              <p className="text-sm text-slate-400">
                {bill.provider_name || 'Medical Bill'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="p-2 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {/* Progress Steps */}
        {currentStep !== 'processing' && currentStep !== 'success' && (
          <div className="flex items-center justify-center gap-4 p-4 bg-slate-800/50">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isPast = STEPS.findIndex(s => s.id === currentStep) > index;

              return (
                <div key={step.id} className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      isActive
                        ? 'bg-cyan-500 text-white'
                        : isPast
                        ? 'bg-green-500 text-white'
                        : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {isPast ? <CheckCircle className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      isActive ? 'text-white' : 'text-slate-400'
                    }`}
                  >
                    {step.title}
                  </span>
                  {index < STEPS.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-slate-600 mx-2" />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          <AnimatePresence mode="wait">
            {/* Step 1: Card on File */}
            {currentStep === 'card' && (
              <motion.div
                key="card"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-white mb-2">
                    Add Payment Method
                  </h3>
                  <p className="text-sm text-slate-400">
                    Your card will only be charged if we successfully reduce your bill.
                    A ${depositAmount} refundable deposit will be charged to activate your case.
                  </p>
                </div>
                <CardOnFileForm
                  onSuccess={handleCardSuccess}
                  onError={handleCardError}
                />
              </motion.div>
            )}

            {/* Step 2: POA + Signature */}
            {currentStep === 'poa' && (
              <motion.div
                key="poa"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                {/* Patient Info */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white">Your Information</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">
                        Full Legal Name <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">
                        Address (Optional)
                      </label>
                      <input
                        type="text"
                        value={patientAddress}
                        onChange={(e) => setPatientAddress(e.target.value)}
                        placeholder="123 Main St, City, State"
                        className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>
                </div>

                {/* POA Document */}
                <POADocument
                  providerName={bill.provider_name || 'Healthcare Provider'}
                  providerAddress={bill.provider_address ?? undefined}
                  accountNumber={bill.account_number ?? undefined}
                  patientName={patientName || '[Your Name]'}
                  feePercent={feePercent}
                  maxFee={maxFee}
                  depositAmount={depositAmount}
                />

                {/* Signature */}
                <SignaturePad
                  onSignatureChange={handleSignatureChange}
                  width={Math.min(520, window.innerWidth - 80)}
                  height={150}
                />
              </motion.div>
            )}

            {/* Step 3: Review */}
            {currentStep === 'review' && (
              <motion.div
                key="review"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <h3 className="text-lg font-semibold text-white">Review & Confirm</h3>

                {/* Summary Card */}
                <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Patient</span>
                    <span className="text-white font-medium">{patientName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Provider</span>
                    <span className="text-white font-medium">{bill.provider_name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Original Bill</span>
                    <span className="text-white font-medium">
                      ${(bill.patient_responsibility || bill.total_billed || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Potential Savings</span>
                    <span className="text-green-400 font-bold">
                      Up to ${potentialSavings.toLocaleString()}
                    </span>
                  </div>
                  <div className="border-t border-slate-700 pt-4">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Refundable Deposit (Today)</span>
                      <span className="text-cyan-400 font-bold">${depositAmount}</span>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-slate-400">Success Fee (if we save you money)</span>
                      <span className="text-slate-300">
                        {feePercent}% (est. ${estimatedFee.toLocaleString()})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Authorization Checkbox */}
                <label className="flex items-start gap-3 p-4 bg-slate-800/30 rounded-xl border border-slate-700 cursor-pointer hover:border-cyan-500/50 transition-colors">
                  <input
                    type="checkbox"
                    checked={authorizedFee}
                    onChange={(e) => setAuthorizedFee(e.target.checked)}
                    className="mt-1 w-5 h-5 rounded border-slate-600 bg-slate-800 text-cyan-500 focus:ring-cyan-500"
                  />
                  <div className="text-sm">
                    <span className="text-white font-medium">
                      I authorize the ${depositAmount} deposit and agree to pay {feePercent}% of confirmed savings
                    </span>
                    <p className="text-slate-400 mt-1">
                      The deposit is fully refundable if we don't save you money.
                      The success fee is capped at ${maxFee.toLocaleString()}.
                    </p>
                  </div>
                </label>

                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    <span className="text-sm text-red-400">{error}</span>
                  </div>
                )}
              </motion.div>
            )}

            {/* Processing */}
            {currentStep === 'processing' && (
              <motion.div
                key="processing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-12"
              >
                <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">
                  Activating Your Case
                </h3>
                <p className="text-slate-400 text-center">
                  Processing payment and setting up your defense team...
                </p>
              </motion.div>
            )}

            {/* Success */}
            {currentStep === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-12"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', delay: 0.2 }}
                  className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mb-4"
                >
                  <CheckCircle className="w-10 h-10 text-green-400" />
                </motion.div>
                <h3 className="text-xl font-bold text-white mb-2">
                  Defense Team Activated!
                </h3>
                <p className="text-slate-400 text-center max-w-md">
                  We're now fighting for your bill reduction. You'll receive updates
                  as we negotiate with {bill.provider_name || 'the provider'}.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        {currentStep !== 'processing' && currentStep !== 'success' && (
          <div className="flex items-center justify-between p-4 border-t border-slate-700 bg-slate-800/50">
            <button
              onClick={() => {
                if (currentStep === 'poa') setCurrentStep('card');
                else if (currentStep === 'review') setCurrentStep('poa');
                else onClose();
              }}
              disabled={isProcessing}
              className="flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-white transition-colors disabled:opacity-50"
            >
              <ArrowLeft className="w-4 h-4" />
              {currentStep === 'card' ? 'Cancel' : 'Back'}
            </button>

            {currentStep === 'poa' && (
              <button
                onClick={() => setCurrentStep('review')}
                disabled={!canProceedToReview}
                className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:from-slate-600 disabled:to-slate-700 text-white font-semibold rounded-xl transition-all"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {currentStep === 'review' && (
              <button
                onClick={handleActivate}
                disabled={!authorizedFee || isProcessing}
                className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 disabled:from-slate-600 disabled:to-slate-700 text-white font-semibold rounded-xl transition-all"
              >
                <Shield className="w-4 h-4" />
                Pay ${depositAmount} & Activate
              </button>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
