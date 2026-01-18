'use client';

import { motion } from 'framer-motion';
import { Check, Clock, AlertCircle, Loader2, FileSearch, Brain, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

type Status = 'pending' | 'processing' | 'completed' | 'failed';

interface UploadProgressProps {
  uploadStatus: Status;
  ocrStatus: Status;
  analysisStatus: Status;
  error?: string | null;
}

interface StepProps {
  label: string;
  status: Status;
  icon: React.ReactNode;
}

function Step({ label, status, icon }: StepProps) {
  const getStatusIcon = () => {
    switch (status) {
      case 'completed':
        return <Check className="w-4 h-4 text-green-400" />;
      case 'processing':
        return <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-slate-500" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'completed':
        return 'border-green-500/50 bg-green-500/10';
      case 'processing':
        return 'border-cyan-500/50 bg-cyan-500/10';
      case 'failed':
        return 'border-red-500/50 bg-red-500/10';
      default:
        return 'border-slate-600 bg-slate-800/50';
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          'w-10 h-10 rounded-lg border flex items-center justify-center',
          getStatusColor()
        )}
      >
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium text-white">{label}</p>
        <p
          className={cn(
            'text-xs',
            status === 'completed' && 'text-green-400',
            status === 'processing' && 'text-cyan-400',
            status === 'failed' && 'text-red-400',
            status === 'pending' && 'text-slate-500'
          )}
        >
          {status === 'completed' && 'Complete'}
          {status === 'processing' && 'In progress...'}
          {status === 'failed' && 'Failed'}
          {status === 'pending' && 'Waiting'}
        </p>
      </div>
      {getStatusIcon()}
    </div>
  );
}

export function UploadProgress({
  uploadStatus,
  ocrStatus,
  analysisStatus,
  error,
}: UploadProgressProps) {
  const allComplete =
    uploadStatus === 'completed' &&
    ocrStatus === 'completed' &&
    analysisStatus === 'completed';

  const hasFailed =
    uploadStatus === 'failed' || ocrStatus === 'failed' || analysisStatus === 'failed';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-xl p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white">Processing Status</h3>
        {allComplete && (
          <span className="px-3 py-1 text-xs font-medium text-green-400 bg-green-500/20 rounded-full">
            Analysis Ready
          </span>
        )}
        {hasFailed && (
          <span className="px-3 py-1 text-xs font-medium text-red-400 bg-red-500/20 rounded-full">
            Error Occurred
          </span>
        )}
      </div>

      <div className="space-y-4">
        <Step
          label="File Upload"
          status={uploadStatus}
          icon={<FileText className="w-5 h-5 text-slate-400" />}
        />

        <div className="ml-5 w-px h-4 bg-slate-600" />

        <Step
          label="Text Extraction (OCR)"
          status={ocrStatus}
          icon={<FileSearch className="w-5 h-5 text-slate-400" />}
        />

        <div className="ml-5 w-px h-4 bg-slate-600" />

        <Step
          label="Bill Analysis"
          status={analysisStatus}
          icon={<Brain className="w-5 h-5 text-slate-400" />}
        />
      </div>

      {error && (
        <div className="mt-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-400">Processing Error</p>
              <p className="text-sm text-slate-400 mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {allComplete && (
        <div className="mt-6 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
          <div className="flex items-start gap-3">
            <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-green-400">Analysis Complete</p>
              <p className="text-sm text-slate-400 mt-1">
                Your bill has been analyzed. View the results to see potential savings and issues.
              </p>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
