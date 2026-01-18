'use client';

import { motion } from 'framer-motion';
import { FileText, Shield, AlertTriangle, CheckCircle } from 'lucide-react';

interface POADocumentProps {
  providerName: string;
  providerAddress?: string;
  accountNumber?: string;
  patientName?: string;
  feePercent?: number;
  maxFee?: number;
  depositAmount?: number;
  className?: string;
}

export function POADocument({
  providerName,
  providerAddress,
  accountNumber,
  patientName = '[Your Name]',
  feePercent = 25,
  maxFee = 2000,
  depositAmount = 49,
  className = ''
}: POADocumentProps) {
  return (
    <div className={`${className}`}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
          <FileText className="w-5 h-5 text-cyan-400" />
        </div>
        <div>
          <h3 className="font-semibold text-white">Limited Power of Attorney</h3>
          <p className="text-sm text-slate-400">Medical Billing Advocacy Authorization</p>
        </div>
      </div>

      {/* Document Content */}
      <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-700 max-h-[400px] overflow-y-auto text-sm text-slate-300 space-y-4">
        <p className="text-slate-400 text-xs uppercase tracking-wider font-semibold">
          Document Preview
        </p>

        <div className="space-y-2">
          <p className="font-semibold text-white">PRINCIPAL (Patient):</p>
          <p>Name: <span className="text-cyan-400">{patientName}</span></p>
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-white">HEALTHCARE PROVIDER:</p>
          <p>Name: <span className="text-cyan-400">{providerName}</span></p>
          {providerAddress && <p>Address: {providerAddress}</p>}
          {accountNumber && <p>Account: {accountNumber}</p>}
        </div>

        <div className="border-t border-slate-700 pt-4">
          <p className="font-semibold text-white mb-2">GRANT OF AUTHORITY:</p>
          <p className="leading-relaxed">
            I hereby appoint Medical Bill Defender as my Agent with limited authority to:
          </p>
          <ul className="list-disc list-inside mt-2 space-y-1 text-slate-400">
            <li>Receive and review all billing statements and invoices</li>
            <li>Communicate with the provider's billing department</li>
            <li>Negotiate, dispute, and appeal charges on my behalf</li>
            <li>Receive directly any revised bills or settlement offers</li>
          </ul>
        </div>

        <div className="border-t border-slate-700 pt-4">
          <p className="font-semibold text-white mb-2">LIMITATIONS:</p>
          <p className="text-slate-400">
            This does NOT authorize access to medical records (only billing documents),
            medical decisions, or payment plans exceeding $500/month without written consent.
          </p>
        </div>

        <div className="border-t border-slate-700 pt-4">
          <p className="font-semibold text-white mb-2">FEE AUTHORIZATION:</p>
          <p className="leading-relaxed">
            I agree to a success fee of <span className="text-cyan-400 font-semibold">{feePercent}%</span> of
            documented savings, with a maximum fee of <span className="text-cyan-400 font-semibold">${maxFee.toLocaleString()}</span>.
          </p>
        </div>

        <div className="border-t border-slate-700 pt-4">
          <p className="font-semibold text-white mb-2">REFUNDABLE DEPOSIT:</p>
          <p className="leading-relaxed">
            I have paid a refundable audit deposit of <span className="text-cyan-400 font-semibold">${depositAmount}</span>.
            This deposit will be credited toward my success fee if my bill is reduced,
            or refunded in full if no savings are achieved.
          </p>
        </div>
      </div>

      {/* Key Points Summary */}
      <div className="mt-4 space-y-2">
        <div className="flex items-start gap-2 text-sm">
          <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
          <span className="text-slate-300">
            You only pay if we save you money
          </span>
        </div>
        <div className="flex items-start gap-2 text-sm">
          <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
          <span className="text-slate-300">
            ${depositAmount} deposit is 100% refundable if no savings
          </span>
        </div>
        <div className="flex items-start gap-2 text-sm">
          <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
          <span className="text-slate-300">
            Fee capped at ${maxFee.toLocaleString()} maximum
          </span>
        </div>
        <div className="flex items-start gap-2 text-sm">
          <Shield className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
          <span className="text-slate-300">
            We can only access billing documents, not medical records
          </span>
        </div>
      </div>

      {/* Important Notice */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg"
      >
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5 shrink-0" />
          <div className="text-xs text-yellow-200">
            <p className="font-medium mb-1">By signing below, you agree to:</p>
            <ul className="list-disc list-inside text-yellow-300/80 space-y-0.5">
              <li>The ${depositAmount} refundable deposit being charged now</li>
              <li>The {feePercent}% success fee if we reduce your bill</li>
              <li>Authorizing us to negotiate on your behalf</li>
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
