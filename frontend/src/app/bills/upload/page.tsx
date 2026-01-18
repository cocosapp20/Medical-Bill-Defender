'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { uploadBill } from '@/lib/api';
import { FileDropZone, UploadProgress } from '@/components/upload';
import type { UploadedBill } from '@/lib/types';
import { Header } from '@/components/common/Header';

export default function UploadPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, token } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [uploadedBill, setUploadedBill] = useState<UploadedBill | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setError(null);
  };

  const handleUpload = async () => {
    if (!selectedFile || !token) return;

    setUploading(true);
    setError(null);

    try {
      const bill = await uploadBill(token, selectedFile);
      setUploadedBill(bill);
    } catch (err) {
      console.error('Upload failed:', err);
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleViewBill = () => {
    if (uploadedBill) {
      router.push(`/bills/${uploadedBill.id}`);
    }
  };

  const handleUploadAnother = () => {
    setSelectedFile(null);
    setUploadedBill(null);
    setError(null);
  };

  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <Header />

      {/* Page Header with Value Proposition */}
      <div className="max-w-2xl mx-auto mb-8 text-center">
        <h1 className="text-3xl font-bold text-white mb-2">Upload Your Medical Bill</h1>
        <p className="text-slate-400 mb-6">
          We&apos;ll analyze it, find overcharges, and fight to reduce your balance.
        </p>

        {/* Pricing Banner */}
        <div className="inline-flex items-center gap-6 px-6 py-3 rounded-xl bg-gradient-to-r from-green-500/10 to-cyan-500/10 border border-green-500/20">
          <div className="text-center">
            <p className="text-green-400 font-bold">$0</p>
            <p className="text-xs text-slate-500">Upfront</p>
          </div>
          <div className="h-8 w-px bg-slate-700" />
          <div className="text-center">
            <p className="text-cyan-400 font-bold">25%</p>
            <p className="text-xs text-slate-500">Of Savings</p>
          </div>
          <div className="h-8 w-px bg-slate-700" />
          <div className="text-center">
            <p className="text-white font-bold">75%</p>
            <p className="text-xs text-slate-500">You Keep</p>
          </div>
        </div>

        <p className="text-xs text-slate-500 mt-3">
          No win, no fee. You only pay if we reduce your bill.
        </p>
      </div>

      {/* Upload Area */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto space-y-6"
      >
          {!uploadedBill ? (
            <>
              <div className="glass rounded-xl p-6">
                <FileDropZone
                  onFileSelect={handleFileSelect}
                  disabled={uploading}
                />

                {selectedFile && !uploading && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-6 flex justify-end"
                  >
                    <button
                      onClick={handleUpload}
                      className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-medium rounded-lg transition-all"
                    >
                      Upload & Analyze
                    </button>
                  </motion.div>
                )}

                {uploading && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-6 flex items-center justify-center gap-3 text-cyan-400"
                  >
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Uploading...</span>
                  </motion.div>
                )}
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass rounded-xl p-4 border-red-500/30"
                >
                  <div className="flex items-center gap-3 text-red-400">
                    <AlertCircle className="w-5 h-5" />
                    <span>{error}</span>
                  </div>
                </motion.div>
              )}

              {/* Instructions */}
              <div className="glass rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">
                  What happens next?
                </h3>
                <div className="space-y-4 text-sm text-slate-400">
                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-medium flex items-center justify-center flex-shrink-0">
                      1
                    </span>
                    <p>
                      <strong className="text-white">Text Extraction</strong> - We use
                      OCR to extract text from your bill, including charges, codes, and
                      amounts.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-medium flex items-center justify-center flex-shrink-0">
                      2
                    </span>
                    <p>
                      <strong className="text-white">Market Comparison</strong> - Each
                      charge is compared against regional market rates to identify
                      potential overcharges.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-medium flex items-center justify-center flex-shrink-0">
                      3
                    </span>
                    <p>
                      <strong className="text-white">Analysis Report</strong> - You will
                      receive a detailed analysis with flagged items, potential savings,
                      and actionable recommendations.
                    </p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Success State */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass rounded-xl p-8 text-center"
              >
                <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8 text-green-400" />
                </div>
                <h2 className="text-xl font-semibold text-white mb-2">
                  Bill Uploaded Successfully!
                </h2>
                <p className="text-slate-400 mb-6">
                  Your bill has been uploaded and is now being processed.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    onClick={handleViewBill}
                    className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-medium rounded-lg transition-all"
                  >
                    View Bill Details
                  </button>
                  <button
                    onClick={handleUploadAnother}
                    className="w-full sm:w-auto px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg transition-colors"
                  >
                    Upload Another
                  </button>
                </div>
              </motion.div>

              {/* Processing Status */}
              <UploadProgress
                uploadStatus={uploadedBill.upload_status}
                ocrStatus={uploadedBill.ocr_status}
                analysisStatus={uploadedBill.analysis_status}
              />
            </>
          )}
      </motion.div>
    </div>
  );
}
