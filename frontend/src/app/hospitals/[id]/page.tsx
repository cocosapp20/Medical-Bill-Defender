'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ExternalLink,
  MapPin,
  CheckCircle,
  ShieldAlert,
  AlertTriangle,
  FileText,
  Download,
  Clock,
  Database,
} from 'lucide-react';
import { Header } from '@/components/common/Header';
import { Disclaimer } from '@/components/common/Disclaimer';
import { getHospitalDetail } from '@/lib/api';
import { formatCurrency, getRiskColor, getMarkupColor, getConfidenceBadge } from '@/lib/utils';
import type { HospitalDetail } from '@/lib/types';

// Mock data for when API is unavailable
const MOCK_HOSPITAL_DETAIL: HospitalDetail = {
  hospital: {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'UCSF Medical Center',
    system_name: 'UCSF Health',
    facility_type: 'acute_care',
    website: 'https://www.ucsfhealth.org',
    locations: [
      {
        address: '505 Parnassus Ave, San Francisco, CA 94143',
        city: 'San Francisco',
        state: 'CA',
        zip_code: '94143',
        latitude: 37.7631,
        longitude: -122.4586,
        is_primary: true,
      },
    ],
  },
  data_quality: {
    confidence_tier: 'high',
    confidence_score: 85,
    last_updated: '2024-01-15',
    mrf_source: 'https://www.ucsfhealth.org/price-transparency',
    total_procedures: 1250,
    total_payers: 12,
    completeness: {
      has_cash_prices: true,
      has_negotiated_rates: true,
      payer_coverage_percent: 78,
    },
  },
  procedure_pricing: {
    procedure: {
      code: '27447',
      code_type: 'CPT',
      description: 'Total knee replacement arthroplasty',
      family: 'Knee Replacement',
    },
    cash_prices: {
      gross_charge: 85000,
      discounted_cash: 15000,
      minimum: 12750,
      maximum: 17250,
    },
    negotiated_rates: [
      { payer: 'Blue Cross Blue Shield', plan: 'PPO', rate: 45000, rate_type: 'negotiated', effective_date: '2024-01-01' },
      { payer: 'Aetna', plan: 'HMO', rate: 42000, rate_type: 'negotiated', effective_date: '2024-01-01' },
      { payer: 'United Healthcare', plan: 'PPO', rate: 48000, rate_type: 'negotiated', effective_date: '2024-01-01' },
      { payer: 'Cigna', plan: null, rate: 44000, rate_type: 'negotiated', effective_date: '2024-01-01' },
    ],
    rate_ratio: {
      ratio: 3.0,
      premium_percent: 200,
      baseline_type: 'discounted_cash',
      baseline_value: 15000,
      confidence: 'high',
    },
    risk_assessment: {
      score: 7.5,
      tier: 'high',
      tier_label: 'High Legal Risk',
      drivers: [
        {
          label: 'Separate Specialist Bills Likely',
          description: 'This procedure typically involves specialists who may bill separately.',
          explanation: '35% of Anesthesiologists at this facility are out-of-network for major insurers.',
        },
        {
          label: 'Facility + Professional Fees',
          description: 'Hospital charges facility fee; doctors charge separately.',
          explanation: 'The prices shown are facility fees only. Surgeon and anesthesia fees are additional.',
        },
        {
          label: 'Prior Authorization Required',
          description: 'Most insurance plans require pre-approval for this procedure.',
          explanation: 'Failure to obtain prior auth may result in claim denial.',
        },
      ],
      questions_to_ask: [
        'Will an anesthesiologist be involved? Are they in my network?',
        'Does this price include the surgeon/physician fee?',
        'Has prior authorization been submitted to my insurance?',
        'Can I get a combined estimate in writing?',
        'Will any out-of-network providers be involved in my care?',
        'What is my financial responsibility if an OON provider is used?',
      ],
      disclaimer: 'This is an educational risk indicator, not a cost prediction.',
    },
  },
  available_payers: [
    { id: 'aaaa', name: 'Blue Cross Blue Shield', procedure_count: 1150 },
    { id: 'bbbb', name: 'Aetna', procedure_count: 980 },
    { id: 'cccc', name: 'United Healthcare', procedure_count: 1050 },
    { id: 'dddd', name: 'Cigna', procedure_count: 920 },
  ],
};

function HospitalDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const hospitalId = params.id as string;
  const procedure = searchParams.get('procedure') || undefined;
  const payer = searchParams.get('payer') || undefined;

  const [hospital, setHospital] = useState<HospitalDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [checkedQuestions, setCheckedQuestions] = useState<Set<number>>(new Set());

  const handleDownloadChecklist = useCallback(() => {
    if (!hospital?.procedure_pricing) return;

    const { hospital: h, procedure_pricing } = hospital;
    const questions = procedure_pricing.risk_assessment.questions_to_ask;
    const primaryLocation = h.locations.find((l) => l.is_primary) || h.locations[0];

    const content = `
═══════════════════════════════════════════════════════════════
                    MEDICAL BILL DEFENDER
                  Pre-Procedure Checklist
═══════════════════════════════════════════════════════════════

Hospital: ${h.name}
${h.system_name ? `System: ${h.system_name}` : ''}
Address: ${primaryLocation?.address || 'N/A'}

Procedure: ${procedure_pricing.procedure.family || procedure_pricing.procedure.description}
Code: ${procedure_pricing.procedure.code_type} ${procedure_pricing.procedure.code}

───────────────────────────────────────────────────────────────
                    PRICING INFORMATION
───────────────────────────────────────────────────────────────

Discounted Cash Price: ${formatCurrency(procedure_pricing.cash_prices.discounted_cash)}
Price Range: ${formatCurrency(procedure_pricing.cash_prices.minimum)} - ${formatCurrency(procedure_pricing.cash_prices.maximum)}
Gross Charge: ${formatCurrency(procedure_pricing.cash_prices.gross_charge)}

Risk Score: ${procedure_pricing.risk_assessment.score}/10 (${procedure_pricing.risk_assessment.tier_label})

───────────────────────────────────────────────────────────────
                    RISK FACTORS
───────────────────────────────────────────────────────────────

${procedure_pricing.risk_assessment.drivers.map((d, i) => `${i + 1}. ${d.label}\n   ${d.description}\n   Note: ${d.explanation || 'N/A'}`).join('\n\n')}

═══════════════════════════════════════════════════════════════
                QUESTIONS TO ASK YOUR PROVIDER
═══════════════════════════════════════════════════════════════

${questions.map((q, i) => `[ ] ${i + 1}. ${q}`).join('\n\n')}

───────────────────────────────────────────────────────────────

IMPORTANT DISCLAIMER:
This checklist is for educational purposes only. The prices and
risk scores shown are estimates based on publicly available data.
Always verify pricing and coverage directly with your healthcare
provider and insurance company before any procedure.

Generated by Medical Bill Defender on ${new Date().toLocaleDateString()}
    `.trim();

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `checklist-${h.name.replace(/\s+/g, '-').toLowerCase()}-${procedure_pricing.procedure.code}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [hospital]);

  const toggleQuestion = useCallback((index: number) => {
    setCheckedQuestions(prev => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    async function fetchHospital() {
      setIsLoading(true);
      try {
        const data = await getHospitalDetail(hospitalId, procedure, payer);
        setHospital(data);
      } catch (err) {
        console.error('Failed to fetch hospital, using mock data:', err);
        setHospital(MOCK_HOSPITAL_DETAIL);
      } finally {
        setIsLoading(false);
      }
    }

    fetchHospital();
  }, [hospitalId, procedure, payer]);

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-12">
        <Header />
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mb-4" />
          <p className="text-slate-400">Loading hospital details...</p>
        </div>
      </div>
    );
  }

  if (!hospital) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-12">
        <Header />
        <div className="text-center py-20">
          <p className="text-red-400">Hospital not found</p>
          <Link href="/" className="mt-4 inline-block text-cyan-400 hover:underline">
            Return to search
          </Link>
        </div>
      </div>
    );
  }

  const { hospital: h, data_quality, procedure_pricing, available_payers } = hospital;
  const primaryLocation = h.locations.find((l) => l.is_primary) || h.locations[0];
  const riskColors = procedure_pricing ? getRiskColor(procedure_pricing.risk_assessment.tier) : null;
  const confidenceBadge = getConfidenceBadge(data_quality.confidence_tier);
  const markupColors = procedure_pricing?.rate_ratio.premium_percent
    ? getMarkupColor(procedure_pricing.rate_ratio.premium_percent)
    : null;

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <Header />

      {/* Back Link */}
      <Link
        href={`/search?procedure=${encodeURIComponent(procedure || '')}&zip=${primaryLocation?.zip_code || ''}`}
        className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition"
      >
        <ArrowLeft size={16} />
        Back to results
      </Link>

      {/* Hospital Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-2xl p-6 mb-6"
      >
        <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">{h.name}</h1>
            {h.system_name && (
              <p className="text-slate-400 mb-2">{h.system_name} · {h.facility_type?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
            )}
            {primaryLocation && (
              <div className="flex items-center gap-2 text-slate-400">
                <MapPin size={16} />
                <span>{primaryLocation.address}</span>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            {h.website && (
              <a
                href={h.website}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition flex items-center gap-2 text-sm"
              >
                <ExternalLink size={16} />
                Website
              </a>
            )}
          </div>
        </div>
      </motion.div>

      {/* Data Quality Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass rounded-2xl p-6 mb-6"
      >
        <div className="flex flex-wrap items-center gap-4">
          <div className={`px-3 py-1 rounded-full ${confidenceBadge.bg} ${confidenceBadge.text} text-sm font-medium flex items-center gap-2`}>
            <Database size={14} />
            {data_quality.confidence_tier.charAt(0).toUpperCase() + data_quality.confidence_tier.slice(1)} Confidence Data
          </div>
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <Clock size={14} />
            Last updated: {data_quality.last_updated || 'Unknown'}
          </div>
          <div className="text-slate-400 text-sm">
            {data_quality.total_procedures.toLocaleString()} procedures · {data_quality.total_payers} payers
          </div>
        </div>
      </motion.div>

      {/* Pricing Section */}
      {procedure_pricing && (
        <>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass rounded-2xl p-6 mb-6"
          >
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <FileText size={20} className="text-cyan-400" />
              Pricing: {procedure_pricing.procedure.family || procedure_pricing.procedure.description}
              <span className="text-sm text-slate-400 font-normal">
                ({procedure_pricing.procedure.code_type} {procedure_pricing.procedure.code})
              </span>
            </h2>

            <div className="grid md:grid-cols-3 gap-6">
              {/* Cash Prices */}
              <div className="bg-slate-800/50 rounded-xl p-4">
                <h3 className="text-sm text-slate-400 uppercase tracking-wide mb-3">Cash / Self-Pay</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Discounted Cash</span>
                    <span className="text-white font-mono font-bold">
                      {formatCurrency(procedure_pricing.cash_prices.discounted_cash)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Range</span>
                    <span className="text-slate-400 font-mono">
                      {formatCurrency(procedure_pricing.cash_prices.minimum)} - {formatCurrency(procedure_pricing.cash_prices.maximum)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Gross Charge</span>
                    <span className="text-slate-500 font-mono line-through">
                      {formatCurrency(procedure_pricing.cash_prices.gross_charge)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Negotiated Rates */}
              <div className="bg-slate-800/50 rounded-xl p-4">
                <h3 className="text-sm text-slate-400 uppercase tracking-wide mb-3">Insurer Rates</h3>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {procedure_pricing.negotiated_rates.map((rate, i) => (
                    <div key={i} className="flex justify-between items-center">
                      <span className="text-slate-400 text-sm truncate flex-1">{rate.payer}</span>
                      <span className="text-white font-mono">
                        {formatCurrency(rate.rate)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Markup Comparison */}
              <div className="bg-slate-800/50 rounded-xl p-4">
                <h3 className="text-sm text-slate-400 uppercase tracking-wide mb-3">vs Baseline</h3>
                <div className="text-3xl font-bold text-white mb-2">
                  {procedure_pricing.rate_ratio.ratio?.toFixed(1)}x
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden mb-2">
                  <div
                    className={`h-full rounded-full ${markupColors?.bar || 'bg-slate-500'}`}
                    style={{ width: `${Math.min(procedure_pricing.rate_ratio.premium_percent || 0, 100)}%` }}
                  />
                </div>
                <p className={`text-sm font-medium ${markupColors?.text || 'text-slate-400'}`}>
                  +{procedure_pricing.rate_ratio.premium_percent}% above cash baseline
                </p>
              </div>
            </div>
          </motion.div>

          {/* Risk Assessment */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className={`rounded-2xl p-6 mb-6 border ${riskColors?.bg} ${riskColors?.border}`}
          >
            <div className="flex items-center gap-3 mb-4">
              {procedure_pricing.risk_assessment.tier === 'high' ? (
                <ShieldAlert className="text-red-400" size={24} />
              ) : procedure_pricing.risk_assessment.tier === 'medium' ? (
                <AlertTriangle className="text-yellow-400" size={24} />
              ) : (
                <CheckCircle className="text-emerald-400" size={24} />
              )}
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Hidden Charges Risk: {procedure_pricing.risk_assessment.tier_label}
                </h2>
                <p className="text-slate-400 text-sm">
                  Score: {procedure_pricing.risk_assessment.score}/10
                </p>
              </div>
            </div>

            {/* Risk Drivers */}
            <div className="space-y-4 mb-6">
              {procedure_pricing.risk_assessment.drivers.map((driver, i) => (
                <div key={i} className="bg-black/20 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className={riskColors?.text || 'text-slate-400'} size={16} />
                    <span className="font-semibold text-white">{driver.label}</span>
                  </div>
                  <p className="text-slate-400 text-sm mb-1">{driver.description}</p>
                  {driver.explanation && (
                    <p className="text-slate-500 text-xs italic">{driver.explanation}</p>
                  )}
                </div>
              ))}
            </div>

            {/* Questions to Ask */}
            <div className="border-t border-white/10 pt-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <FileText size={18} />
                Questions to Ask Your Provider
              </h3>
              <div className="grid md:grid-cols-2 gap-3">
                {procedure_pricing.risk_assessment.questions_to_ask.map((question, i) => (
                  <label key={i} className="flex items-start gap-3 p-3 rounded-lg bg-black/20 hover:bg-black/30 transition cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={checkedQuestions.has(i)}
                      onChange={() => toggleQuestion(i)}
                      className="mt-1 rounded border-slate-600 bg-slate-700 text-cyan-500 focus:ring-cyan-500 focus:ring-offset-0"
                    />
                    <span className={`text-sm transition ${checkedQuestions.has(i) ? 'text-slate-500 line-through' : 'text-slate-300 group-hover:text-white'}`}>{question}</span>
                  </label>
                ))}
              </div>
              <button
                onClick={handleDownloadChecklist}
                className="mt-4 px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition flex items-center gap-2 text-sm"
              >
                <Download size={16} />
                Download Checklist
              </button>
            </div>
          </motion.div>
        </>
      )}

      {/* Available Payers */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass rounded-2xl p-6 mb-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4">Insurance Coverage Available</h2>
        <div className="flex flex-wrap gap-2">
          {available_payers.map((p) => (
            <span
              key={p.id}
              className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-sm"
            >
              {p.name} ({p.procedure_count.toLocaleString()})
            </span>
          ))}
        </div>
      </motion.div>

      <Disclaimer />
    </div>
  );
}

export default function HospitalDetailPage() {
  return (
    <Suspense fallback={
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mb-4" />
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    }>
      <HospitalDetailContent />
    </Suspense>
  );
}
