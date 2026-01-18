'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { MapPin, DollarSign, CheckCircle, ShieldAlert, ChevronRight } from 'lucide-react';
import type { SearchResult } from '@/lib/types';
import { formatCurrency, getRiskColor, getMarkupColor } from '@/lib/utils';

interface ResultCardProps {
  result: SearchResult;
  index: number;
  procedure?: string;
  payer?: string;
}

export function ResultCard({ result, index, procedure, payer }: ResultCardProps) {
  const { hospital_name, system_name, distance_miles, address, pricing, rate_ratio, risk_score } = result;

  const markupPercent = rate_ratio.premium_percent ?? 0;
  const isHighMarkup = markupPercent > 100;
  const markupColor = getMarkupColor(markupPercent);
  const riskColors = getRiskColor(risk_score.tier);
  const isHighRisk = risk_score.tier === 'high';

  // Build link to hospital detail page
  const detailLink = `/hospitals/${result.hospital_id}${procedure ? `?procedure=${encodeURIComponent(procedure)}` : ''}${payer ? `&payer=${encodeURIComponent(payer)}` : ''}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
    >
      <Link href={detailLink}>
        <div className="group relative bg-slate-900/50 border border-white/10 rounded-2xl p-6 hover:border-cyan-500/30 hover:bg-slate-900/80 transition-all duration-300 shadow-lg cursor-pointer">
          <div className="grid md:grid-cols-12 gap-6 items-center">

            {/* Column 1: Hospital Info */}
            <div className="md:col-span-4">
              <div className="flex items-center gap-2 mb-1 text-slate-400 text-xs uppercase font-bold tracking-wide">
                <MapPin size={12} />
                {distance_miles.toFixed(1)} miles
              </div>
              <h3 className="text-xl font-bold text-white mb-1 group-hover:text-cyan-400 transition">
                {hospital_name}
              </h3>
              {system_name && (
                <p className="text-slate-400 text-sm">{system_name}</p>
              )}
              <p className="text-slate-500 text-xs mt-1 truncate">{address}</p>
            </div>

            {/* Column 2: The Money (Markup) */}
            <div className="md:col-span-4 bg-black/20 rounded-xl p-4 border border-white/5">
              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-400 text-xs">Insurer Rate</span>
                <span className="text-white font-mono font-bold">
                  {formatCurrency(pricing.negotiated_rate)}
                </span>
              </div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-slate-400 text-xs">Cash Baseline</span>
                <span className="text-slate-500 font-mono text-xs">
                  {formatCurrency(pricing.cash_price)}
                </span>
              </div>

              {/* Progress Bar Visualizing Markup */}
              <div className="relative h-2 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className={`absolute top-0 left-0 h-full rounded-full transition-all duration-500 ${markupColor.bar}`}
                  style={{ width: `${Math.min(markupPercent, 100)}%` }}
                />
              </div>
              <div className={`mt-2 text-xs font-bold ${markupColor.text} flex items-center gap-1`}>
                {isHighMarkup ? <DollarSign size={12} /> : <CheckCircle size={12} />}
                {markupPercent}% Markup vs Baseline
              </div>
            </div>

            {/* Column 3: The Risk (Surprise Bill) */}
            <div className="md:col-span-4">
              <div className={`p-4 rounded-xl border ${riskColors.bg} ${riskColors.border}`}>
                <div className="flex items-center gap-2 mb-2">
                  {isHighRisk ? (
                    <ShieldAlert className={riskColors.text} size={18} />
                  ) : (
                    <CheckCircle className={riskColors.text} size={18} />
                  )}
                  <span className={`font-bold text-sm ${isHighRisk ? 'text-red-200' : risk_score.tier === 'medium' ? 'text-yellow-200' : 'text-emerald-200'}`}>
                    {risk_score.tier_label}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                  {risk_score.top_drivers[0] || 'Network status verified'}
                </p>
                {isHighRisk && (
                  <div className="mt-2 text-[10px] text-red-400 uppercase font-bold tracking-wider risk-pulse">
                    Surprise Bill Probable
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Arrow */}
          <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300">
            <ChevronRight className="text-cyan-400" size={24} />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
