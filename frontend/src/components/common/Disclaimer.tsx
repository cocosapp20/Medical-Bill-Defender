'use client';

import { AlertTriangle } from 'lucide-react';

interface DisclaimerProps {
  variant?: 'inline' | 'banner';
}

export function Disclaimer({ variant = 'banner' }: DisclaimerProps) {
  if (variant === 'inline') {
    return (
      <p className="text-xs text-slate-500 leading-relaxed">
        <AlertTriangle className="inline w-3 h-3 mr-1" />
        This information is for educational purposes only. Actual costs may vary.
        Always verify with your insurance and healthcare provider before any procedure.
      </p>
    );
  }

  return (
    <div className="mt-12 p-4 rounded-xl border border-slate-700/50 bg-slate-900/50">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-slate-400 leading-relaxed">
          <strong className="text-slate-300">Important Disclaimer:</strong>{' '}
          The prices and risk scores shown are estimates based on publicly available hospital
          price transparency files. They are not guarantees of your actual out-of-pocket cost.
          This tool provides educational risk indicators, not legal or medical advice.
          Always verify pricing, network status, and coverage with your insurance provider
          and healthcare facility before any procedure.
        </div>
      </div>
    </div>
  );
}
