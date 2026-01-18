'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Loader2,
  AlertCircle,
  FileText,
  Calendar,
  Building2,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  TrendingDown,
  RefreshCw,
  X,
  Download,
  Copy,
  ChevronDown,
  ChevronRight,
  Scale,
  Shield,
  Phone,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import {
  getBillDetail,
  generateDisputeLetter,
  getDisputeLetters,
  getAppealGuidance,
  type DisputeLetter,
  type DisputeLetterRequest,
  type AppealGuidance,
} from '@/lib/api';
import { UploadProgress } from '@/components/upload';
import { BillAutopsyTimeline } from '@/components/bills/BillAutopsyTimeline';
import { ActivateDefenseModal } from '@/components/cases/ActivateDefenseModal';
import type { BillDetailResponse, BillDetail, BillInfo, ExtractedCharge, CaseActivation } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Header } from '@/components/common/Header';

export default function BillDetailPage() {
  const router = useRouter();
  const params = useParams();
  const billId = params.id as string;
  const { isAuthenticated, isLoading: authLoading, token } = useAuth();
  const [billDetail, setBillDetail] = useState<BillDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Negotiation toolkit state
  const [showLetterModal, setShowLetterModal] = useState(false);
  const [letterType, setLetterType] = useState<DisputeLetterRequest['letter_type']>('overcharge');
  const [letterFormData, setLetterFormData] = useState<Partial<DisputeLetterRequest>>({});
  const [generatedLetter, setGeneratedLetter] = useState<DisputeLetter | null>(null);
  const [existingLetters, setExistingLetters] = useState<DisputeLetter[]>([]);
  const [guidance, setGuidance] = useState<AppealGuidance | null>(null);
  const [showGuidance, setShowGuidance] = useState(false);
  const [expandedStep, setExpandedStep] = useState<number | null>(1);
  const [generatingLetter, setGeneratingLetter] = useState(false);
  const [loadingGuidance, setLoadingGuidance] = useState(false);
  const [copied, setCopied] = useState(false);

  // Case activation state
  const [showActivationModal, setShowActivationModal] = useState(false);
  const [caseActivation, setCaseActivation] = useState<CaseActivation | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    async function fetchBillDetail() {
      if (!token || !billId) return;

      try {
        const data = await getBillDetail(token, billId);
        setBillDetail(data);
        // Set case activation if present
        if (data.case_activation) {
          setCaseActivation(data.case_activation);
        }
      } catch (err) {
        setError('Failed to load bill details');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    if (isAuthenticated && token) {
      fetchBillDetail();
    }
  }, [isAuthenticated, token, billId]);

  // Handle case activation success
  const handleActivationSuccess = (activation: CaseActivation) => {
    setCaseActivation(activation);
    setShowActivationModal(false);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getSeverityColor = (severity: string | null) => {
    switch (severity) {
      case 'critical':
        return 'text-red-400 bg-red-500/10 border-red-500/30';
      case 'warning':
        return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
      default:
        return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
    }
  };

  // Fetch existing letters and guidance
  const fetchToolkitData = async () => {
    if (!token || !billId) return;
    try {
      const [letters, guidanceData] = await Promise.all([
        getDisputeLetters(token, billId),
        getAppealGuidance(token, billId),
      ]);
      setExistingLetters(letters);
      setGuidance(guidanceData);
    } catch (err) {
      console.error('Failed to fetch toolkit data:', err);
    }
  };

  // Generate dispute letter
  const handleGenerateLetter = async () => {
    if (!token || !billId) return;
    setGeneratingLetter(true);
    try {
      const request: DisputeLetterRequest = {
        letter_type: letterType,
        ...letterFormData,
      };
      const letter = await generateDisputeLetter(token, billId, request);
      setGeneratedLetter(letter);
      setExistingLetters((prev) => [letter, ...prev]);
    } catch (err) {
      console.error('Failed to generate letter:', err);
    } finally {
      setGeneratingLetter(false);
    }
  };

  // Load guidance
  const handleShowGuidance = async () => {
    if (guidance) {
      setShowGuidance(true);
      return;
    }
    if (!token || !billId) return;
    setLoadingGuidance(true);
    try {
      const data = await getAppealGuidance(token, billId);
      setGuidance(data);
      setShowGuidance(true);
    } catch (err) {
      console.error('Failed to fetch guidance:', err);
    } finally {
      setLoadingGuidance(false);
    }
  };

  // Copy letter to clipboard
  const handleCopyLetter = () => {
    if (generatedLetter) {
      navigator.clipboard.writeText(generatedLetter.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Download letter as text file
  const handleDownloadLetter = () => {
    if (generatedLetter) {
      const blob = new Blob([generatedLetter.content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dispute-letter-${letterType}-${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  // Load toolkit data when bill is loaded
  useEffect(() => {
    if (billDetail && billDetail.bill.analysis_status === 'completed') {
      fetchToolkitData();
    }
  }, [billDetail]);

  if (authLoading || (!isAuthenticated && !authLoading) || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
      </div>
    );
  }

  if (error || !billDetail) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-12">
        <Header />
        <div className="glass rounded-xl p-8 text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <p className="text-red-400">{error || 'Bill not found'}</p>
          <Link
            href="/bills"
            className="inline-block mt-4 text-cyan-400 hover:text-cyan-300"
          >
            Back to Bills
          </Link>
        </div>
      </div>
    );
  }

  const { bill, charges, analysis } = billDetail;
  const isProcessing =
    bill.ocr_status === 'processing' || bill.analysis_status === 'processing';
  const isPending =
    bill.ocr_status === 'pending' || bill.analysis_status === 'pending';
  const isComplete = bill.analysis_status === 'completed';

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <Header />

      {/* Page Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {bill.provider_name || bill.filename}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Uploaded {formatDate(bill.created_at)}
          </p>
        </div>
        {(isProcessing || isPending) && (
          <div className="flex items-center gap-2 px-4 py-2 bg-cyan-500/10 rounded-lg">
            <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
            <span className="text-sm text-cyan-400">Processing...</span>
          </div>
        )}
      </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Bill Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass rounded-xl p-6"
            >
              <h2 className="text-lg font-semibold text-white mb-4">Bill Details</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <Building2 className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Provider</p>
                    <p className="text-white">{bill.provider_name || '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Service Date</p>
                    <p className="text-white">{formatDate(bill.service_date)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <DollarSign className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Total Billed</p>
                    <p className="text-white font-semibold">
                      {formatCurrency(bill.total_billed)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Patient Responsibility</p>
                    <p className="text-white font-semibold">
                      {formatCurrency(bill.patient_responsibility)}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Processing Status (if not complete) */}
            {!isComplete && (
              <UploadProgress
                uploadStatus={bill.upload_status}
                ocrStatus={bill.ocr_status}
                analysisStatus={bill.analysis_status}
              />
            )}

            {/* Bill Autopsy Timeline - Visual breakdown */}
            {isComplete && charges.length > 0 && (
              <BillAutopsyTimeline
                charges={charges}
                providerName={bill.provider_name || undefined}
              />
            )}

            {/* Charges */}
            {charges.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass rounded-xl p-6"
              >
                <h2 className="text-lg font-semibold text-white mb-4">
                  Extracted Charges ({charges.length})
                </h2>
                <div className="space-y-3">
                  {charges.map((charge: ExtractedCharge) => (
                    <div
                      key={charge.id}
                      className={cn(
                        'p-4 rounded-lg border',
                        charge.is_flagged
                          ? getSeverityColor(charge.flag_severity)
                          : 'bg-slate-800/50 border-slate-700'
                      )}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            {charge.is_flagged && (
                              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                            )}
                            <p className="font-medium text-white truncate">
                              {charge.description || 'Unknown charge'}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400">
                            {charge.procedure_code && (
                              <span>
                                {charge.code_type}: {charge.procedure_code}
                              </span>
                            )}
                            <span>Qty: {charge.quantity}</span>
                            {charge.market_cash_median && (
                              <span>
                                Market: {formatCurrency(charge.market_cash_median)}
                              </span>
                            )}
                          </div>
                          {charge.flag_reason && (
                            <p className="text-sm mt-2">{charge.flag_reason}</p>
                          )}
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="font-semibold text-white">
                            {formatCurrency(charge.total_price)}
                          </p>
                          {charge.potential_savings && charge.potential_savings > 0 && (
                            <p className="text-sm text-green-400">
                              Save {formatCurrency(charge.potential_savings)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Case Status or Activate Button */}
            {isComplete && (
              caseActivation ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass rounded-xl p-6"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center">
                      <Shield className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-white">Defense Active</h2>
                      <p className="text-sm text-slate-400">
                        Since {formatDate(caseActivation.activated_at)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="p-3 rounded-lg bg-slate-800/50">
                      <p className="text-xs text-slate-500">Status</p>
                      <p className={cn(
                        'font-semibold capitalize',
                        caseActivation.status === 'active' ? 'text-cyan-400' :
                        caseActivation.status === 'won' ? 'text-green-400' :
                        caseActivation.status === 'lost' ? 'text-red-400' : 'text-slate-400'
                      )}>
                        {caseActivation.status}
                      </p>
                    </div>

                    {caseActivation.savings_amount && caseActivation.savings_amount > 0 && (
                      <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30">
                        <p className="text-xs text-green-400">Savings Achieved</p>
                        <p className="text-lg font-bold text-green-400">
                          {formatCurrency(caseActivation.savings_amount)}
                        </p>
                      </div>
                    )}

                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Deposit Paid</span>
                      <span className="text-white">{formatCurrency(caseActivation.deposit_amount)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Success Fee</span>
                      <span className="text-white">{caseActivation.authorized_fee_percent}% (max {formatCurrency(caseActivation.max_fee_amount)})</span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass rounded-xl p-6"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center">
                      <Shield className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-white">Ready to Fight?</h2>
                      <p className="text-sm text-slate-400">Let us negotiate for you</p>
                    </div>
                  </div>

                  <p className="text-sm text-slate-300 mb-4">
                    Our experts will contact the provider, dispute overcharges, and work to reduce your bill.
                  </p>

                  <button
                    onClick={() => setShowActivationModal(true)}
                    className="w-full py-3 px-4 bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-400 hover:to-purple-400 text-white font-semibold rounded-lg transition-all shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2"
                  >
                    <Shield className="w-5 h-5" />
                    Activate Defense Team
                  </button>

                  <p className="text-xs text-slate-500 mt-3 text-center">
                    $49 refundable deposit • Only pay if we save you money
                  </p>
                </motion.div>
              )
            )}

            {/* Analysis Summary */}
            {analysis && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass rounded-xl p-6"
              >
                <h2 className="text-lg font-semibold text-white mb-4">
                  Analysis Summary
                </h2>

                <div className="space-y-4">
                  {/* Risk Score */}
                  <div
                    className={cn(
                      'p-4 rounded-lg border',
                      analysis.risk_tier === 'high'
                        ? 'bg-red-500/10 border-red-500/30'
                        : analysis.risk_tier === 'medium'
                        ? 'bg-yellow-500/10 border-yellow-500/30'
                        : 'bg-green-500/10 border-green-500/30'
                    )}
                  >
                    <p className="text-sm text-slate-400 mb-1">Risk Level</p>
                    <p
                      className={cn(
                        'text-xl font-bold',
                        analysis.risk_tier === 'high'
                          ? 'text-red-400'
                          : analysis.risk_tier === 'medium'
                          ? 'text-yellow-400'
                          : 'text-green-400'
                      )}
                    >
                      {analysis.risk_tier.charAt(0).toUpperCase() +
                        analysis.risk_tier.slice(1)}
                    </p>
                  </div>

                  {/* Potential Savings with Fee Breakdown */}
                  {(analysis.potential_savings_low || analysis.potential_savings_high) && (
                    <div className="p-4 rounded-lg bg-gradient-to-br from-green-500/10 to-cyan-500/10 border border-green-500/30">
                      <div className="flex items-center gap-2 mb-3">
                        <TrendingDown className="w-4 h-4 text-green-400" />
                        <p className="text-sm font-medium text-white">If We Reduce Your Bill</p>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400 text-sm">Potential Bill Reduction</span>
                          <span className="text-green-400 font-bold">
                            {formatCurrency(analysis.potential_savings_high || analysis.potential_savings_low)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-slate-500">Our Success Fee (25%)</span>
                          <span className="text-slate-400">
                            -{formatCurrency((analysis.potential_savings_high || analysis.potential_savings_low || 0) * 0.25)}
                          </span>
                        </div>
                        <div className="border-t border-slate-700 pt-2 mt-2">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-slate-300 text-sm">Your Final Cost</span>
                            <span className="text-white font-semibold">
                              {formatCurrency((analysis.total_charges || 0) - (analysis.potential_savings_high || analysis.potential_savings_low || 0) + ((analysis.potential_savings_high || analysis.potential_savings_low || 0) * 0.25))}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-green-400 font-medium">Your Net Savings</span>
                            <span className="text-green-400 font-bold text-lg">
                              {formatCurrency((analysis.potential_savings_high || analysis.potential_savings_low || 0) * 0.75)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-slate-500 mt-3 text-center">
                        No win, no fee. You only pay if we reduce your bill.
                      </p>
                    </div>
                  )}

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-slate-800/50">
                      <p className="text-xs text-slate-500">Total Charges</p>
                      <p className="text-lg font-semibold text-white">
                        {formatCurrency(analysis.total_charges)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-800/50">
                      <p className="text-xs text-slate-500">Line Items</p>
                      <p className="text-lg font-semibold text-white">
                        {analysis.total_line_items}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-800/50">
                      <p className="text-xs text-slate-500">Flagged</p>
                      <p className="text-lg font-semibold text-red-400">
                        {analysis.flagged_line_items}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-800/50">
                      <p className="text-xs text-slate-500">Flagged Amount</p>
                      <p className="text-lg font-semibold text-red-400">
                        {formatCurrency(analysis.total_flagged_amount)}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Actions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="glass rounded-xl p-6"
            >
              <h2 className="text-lg font-semibold text-white mb-4">Negotiation Toolkit</h2>
              <div className="space-y-3">
                <button
                  onClick={() => setShowLetterModal(true)}
                  disabled={!isComplete}
                  className={cn(
                    'w-full px-4 py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                    isComplete
                      ? 'bg-cyan-500 hover:bg-cyan-400 text-white'
                      : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                  )}
                >
                  <FileText className="w-4 h-4" />
                  Generate Dispute Letter
                </button>
                <button
                  onClick={handleShowGuidance}
                  disabled={loadingGuidance}
                  className={cn(
                    'w-full px-4 py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                    'bg-slate-700 hover:bg-slate-600 text-white'
                  )}
                >
                  {loadingGuidance ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <BookOpen className="w-4 h-4" />
                  )}
                  Appeal Guidance
                </button>
              </div>
              {!isComplete && (
                <p className="text-xs text-slate-500 mt-3 text-center">
                  Full toolkit available after analysis completes
                </p>
              )}

              {/* Existing Letters */}
              {existingLetters.length > 0 && (
                <div className="mt-6 pt-4 border-t border-slate-700">
                  <h3 className="text-sm font-medium text-slate-400 mb-3">
                    Generated Letters ({existingLetters.length})
                  </h3>
                  <div className="space-y-2">
                    {existingLetters.slice(0, 3).map((letter) => (
                      <button
                        key={letter.id}
                        onClick={() => {
                          setGeneratedLetter(letter);
                          setShowLetterModal(true);
                        }}
                        className="w-full text-left p-3 rounded-lg bg-slate-800/50 hover:bg-slate-800 transition-colors"
                      >
                        <p className="text-sm text-white truncate">{letter.title || letter.letter_type}</p>
                        <p className="text-xs text-slate-500">
                          {formatDate(letter.created_at)}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* Dispute Letter Modal */}
        <AnimatePresence>
          {showLetterModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
              onClick={() => setShowLetterModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="glass rounded-xl w-full max-w-3xl max-h-[90vh] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-4 border-b border-slate-700">
                  <h2 className="text-lg font-semibold text-white">
                    {generatedLetter ? 'Your Dispute Letter' : 'Generate Dispute Letter'}
                  </h2>
                  <button
                    onClick={() => {
                      setShowLetterModal(false);
                      if (!generatedLetter) {
                        setLetterFormData({});
                      }
                    }}
                    className="p-2 rounded-lg hover:bg-slate-700 transition-colors"
                  >
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>

                <div className="p-4 overflow-y-auto max-h-[calc(90vh-140px)]">
                  {generatedLetter ? (
                    <div className="space-y-4">
                      <div className="flex gap-2">
                        <button
                          onClick={handleCopyLetter}
                          className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
                        >
                          <Copy className="w-4 h-4" />
                          {copied ? 'Copied!' : 'Copy'}
                        </button>
                        <button
                          onClick={handleDownloadLetter}
                          className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          Download
                        </button>
                        <button
                          onClick={() => setGeneratedLetter(null)}
                          className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 rounded-lg transition-colors ml-auto"
                        >
                          Generate New
                        </button>
                      </div>
                      <pre className="bg-slate-900 rounded-lg p-4 text-sm text-slate-300 whitespace-pre-wrap font-mono overflow-x-auto">
                        {generatedLetter.content}
                      </pre>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Letter Type Selection */}
                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          Letter Type
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { value: 'overcharge', label: 'Overcharge Dispute', icon: DollarSign },
                            { value: 'billing_error', label: 'Billing Error', icon: AlertCircle },
                            { value: 'insurance_appeal', label: 'Insurance Appeal', icon: Shield },
                            { value: 'gfe_dispute', label: 'GFE Dispute', icon: Scale },
                          ].map(({ value, label, icon: Icon }) => (
                            <button
                              key={value}
                              onClick={() => setLetterType(value as DisputeLetterRequest['letter_type'])}
                              className={cn(
                                'p-3 rounded-lg border transition-colors text-left flex items-center gap-2',
                                letterType === value
                                  ? 'border-cyan-500 bg-cyan-500/10 text-cyan-400'
                                  : 'border-slate-700 hover:border-slate-600 text-slate-300'
                              )}
                            >
                              <Icon className="w-4 h-4" />
                              <span className="text-sm">{label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Common Fields */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-300 mb-1">
                            Your Name
                          </label>
                          <input
                            type="text"
                            value={letterFormData.patient_name || ''}
                            onChange={(e) => setLetterFormData({ ...letterFormData, patient_name: e.target.value })}
                            placeholder="John Doe"
                            className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-300 mb-1">
                            Your Address
                          </label>
                          <input
                            type="text"
                            value={letterFormData.patient_address || ''}
                            onChange={(e) => setLetterFormData({ ...letterFormData, patient_address: e.target.value })}
                            placeholder="123 Main St, City, ST 12345"
                            className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                          />
                        </div>
                      </div>

                      {/* Type-specific Fields */}
                      {letterType === 'billing_error' && (
                        <div>
                          <label className="block text-sm font-medium text-slate-300 mb-1">
                            Error Description
                          </label>
                          <textarea
                            value={letterFormData.error_description || ''}
                            onChange={(e) => setLetterFormData({ ...letterFormData, error_description: e.target.value })}
                            placeholder="Describe the billing error (e.g., duplicate charge, incorrect code, service not received)"
                            rows={3}
                            className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                          />
                        </div>
                      )}

                      {letterType === 'insurance_appeal' && (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-slate-300 mb-1">
                                Insurance Company
                              </label>
                              <input
                                type="text"
                                value={letterFormData.insurance_company || ''}
                                onChange={(e) => setLetterFormData({ ...letterFormData, insurance_company: e.target.value })}
                                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-slate-300 mb-1">
                                Policy Number
                              </label>
                              <input
                                type="text"
                                value={letterFormData.policy_number || ''}
                                onChange={(e) => setLetterFormData({ ...letterFormData, policy_number: e.target.value })}
                                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-300 mb-1">
                              Denial Reason
                            </label>
                            <textarea
                              value={letterFormData.denial_reason || ''}
                              onChange={(e) => setLetterFormData({ ...letterFormData, denial_reason: e.target.value })}
                              rows={2}
                              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                            />
                          </div>
                        </div>
                      )}

                      {letterType === 'gfe_dispute' && (
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-slate-300 mb-1">
                              GFE Amount
                            </label>
                            <input
                              type="text"
                              value={letterFormData.gfe_amount || ''}
                              onChange={(e) => setLetterFormData({ ...letterFormData, gfe_amount: e.target.value })}
                              placeholder="$500.00"
                              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-300 mb-1">
                              GFE Date
                            </label>
                            <input
                              type="text"
                              value={letterFormData.gfe_date || ''}
                              onChange={(e) => setLetterFormData({ ...letterFormData, gfe_date: e.target.value })}
                              placeholder="January 1, 2026"
                              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                            />
                          </div>
                        </div>
                      )}

                      <button
                        onClick={handleGenerateLetter}
                        disabled={generatingLetter}
                        className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {generatingLetter ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <FileText className="w-4 h-4" />
                            Generate Letter
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Appeal Guidance Modal */}
        <AnimatePresence>
          {showGuidance && guidance && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
              onClick={() => setShowGuidance(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="glass rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-4 border-b border-slate-700">
                  <div>
                    <h2 className="text-lg font-semibold text-white">Appeal Guidance</h2>
                    <p className="text-sm text-slate-400">
                      Recommended approach: <span className="text-cyan-400">{guidance.recommended_approach.replace(/_/g, ' ')}</span>
                    </p>
                  </div>
                  <button
                    onClick={() => setShowGuidance(false)}
                    className="p-2 rounded-lg hover:bg-slate-700 transition-colors"
                  >
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>

                <div className="p-4 overflow-y-auto max-h-[calc(90vh-100px)]">
                  <div className="grid lg:grid-cols-3 gap-6">
                    {/* Steps */}
                    <div className="lg:col-span-2 space-y-3">
                      <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide">Step-by-Step Guide</h3>
                      {guidance.steps.map((step) => (
                        <div
                          key={step.step_number}
                          className="bg-slate-800/50 rounded-lg overflow-hidden"
                        >
                          <button
                            onClick={() => setExpandedStep(expandedStep === step.step_number ? null : step.step_number)}
                            className="w-full p-4 flex items-center gap-3 text-left"
                          >
                            <div className="w-8 h-8 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-sm font-bold flex-shrink-0">
                              {step.step_number}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-white">{step.title}</p>
                              {step.timeline && (
                                <p className="text-xs text-slate-500 mt-0.5">{step.timeline}</p>
                              )}
                            </div>
                            {expandedStep === step.step_number ? (
                              <ChevronDown className="w-5 h-5 text-slate-400" />
                            ) : (
                              <ChevronRight className="w-5 h-5 text-slate-400" />
                            )}
                          </button>
                          <AnimatePresence>
                            {expandedStep === step.step_number && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="px-4 pb-4 space-y-3 border-t border-slate-700 pt-3">
                                  <p className="text-sm text-slate-300">{step.description}</p>
                                  {step.action_items.length > 0 && (
                                    <div>
                                      <p className="text-xs font-semibold text-slate-400 mb-2">Action Items:</p>
                                      <ul className="space-y-1">
                                        {step.action_items.map((item, i) => (
                                          <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                                            <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                                            {item}
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                  {step.tips.length > 0 && (
                                    <div>
                                      <p className="text-xs font-semibold text-slate-400 mb-2">Tips:</p>
                                      <ul className="space-y-1">
                                        {step.tips.map((tip, i) => (
                                          <li key={i} className="text-sm text-yellow-300/80 flex items-start gap-2">
                                            <span className="text-yellow-400">•</span>
                                            {tip}
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ))}
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-4">
                      {/* Document Checklist */}
                      <div className="bg-slate-800/50 rounded-lg p-4">
                        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">Documents Needed</h3>
                        <div className="space-y-2">
                          <div>
                            <p className="text-xs text-red-400 font-medium mb-1">Required</p>
                            <ul className="space-y-1">
                              {guidance.document_checklist.required.map((doc, i) => (
                                <li key={i} className="text-xs text-slate-300 flex items-center gap-1.5">
                                  <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
                                  {doc}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="text-xs text-yellow-400 font-medium mb-1">Recommended</p>
                            <ul className="space-y-1">
                              {guidance.document_checklist.recommended.slice(0, 4).map((doc, i) => (
                                <li key={i} className="text-xs text-slate-300 flex items-center gap-1.5">
                                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                                  {doc}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      {/* Talking Points */}
                      <div className="bg-slate-800/50 rounded-lg p-4">
                        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                          <Phone className="w-4 h-4" />
                          Talking Points
                        </h3>
                        <ul className="space-y-2">
                          {guidance.key_talking_points.slice(0, 4).map((point, i) => (
                            <li key={i} className="text-xs text-slate-300 italic">"{point}"</li>
                          ))}
                        </ul>
                      </div>

                      {/* Legal Rights */}
                      <div className="bg-slate-800/50 rounded-lg p-4">
                        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                          <Scale className="w-4 h-4" />
                          Your Rights
                        </h3>
                        <ul className="space-y-2">
                          {guidance.legal_rights.slice(0, 3).map((right, i) => (
                            <li key={i} className="text-xs text-slate-300">{right}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Activate Defense Modal */}
        {billDetail && bill && (
          <ActivateDefenseModal
            bill={{
              ...bill,
              charges,
              analysis,
              case_activation: caseActivation,
            } as BillDetail}
            isOpen={showActivationModal}
            onClose={() => setShowActivationModal(false)}
            onActivated={handleActivationSuccess}
          />
        )}
    </div>
  );
}
