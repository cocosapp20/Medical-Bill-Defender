'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, AlertTriangle, Building2, TrendingUp, Users, ExternalLink, X } from 'lucide-react';

interface DoctorResult {
  name: string;
  specialty: string;
  biasScore: number;
  topHospital: string;
  topHospitalPercent: number;
  avgCost: string;
  alternativeSavings: string;
  riskLevel: 'high' | 'medium' | 'low';
}

// Simulated doctor data for demo
const DEMO_DOCTORS: Record<string, DoctorResult> = {
  'smith': {
    name: 'Dr. Robert Smith',
    specialty: 'Orthopedic Surgeon',
    biasScore: 92,
    topHospital: 'Northside Regional Medical Center',
    topHospitalPercent: 95,
    avgCost: '$48,500',
    alternativeSavings: '$15,200',
    riskLevel: 'high',
  },
  'johnson': {
    name: 'Dr. Sarah Johnson',
    specialty: 'Cardiologist',
    biasScore: 78,
    topHospital: 'Metro Heart Institute',
    topHospitalPercent: 82,
    avgCost: '$32,000',
    alternativeSavings: '$8,400',
    riskLevel: 'medium',
  },
  'williams': {
    name: 'Dr. Michael Williams',
    specialty: 'General Surgeon',
    biasScore: 45,
    topHospital: 'Community General Hospital',
    topHospitalPercent: 48,
    avgCost: '$18,200',
    alternativeSavings: '$2,100',
    riskLevel: 'low',
  },
};

export function ConflictOfInterestChecker() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult] = useState<DoctorResult | null>(null);
  const [showResult, setShowResult] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setShowResult(false);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Find matching demo doctor
    const query = searchQuery.toLowerCase();
    const matchedDoctor = Object.entries(DEMO_DOCTORS).find(([key]) =>
      query.includes(key) || key.includes(query.split(' ')[0]?.toLowerCase() || '')
    );

    if (matchedDoctor) {
      setResult(matchedDoctor[1]);
    } else {
      // Generate random result for demo
      setResult({
        name: `Dr. ${searchQuery.split(' ').pop() || 'Unknown'}`,
        specialty: 'Specialist',
        biasScore: Math.floor(Math.random() * 60) + 40,
        topHospital: 'Regional Medical Center',
        topHospitalPercent: Math.floor(Math.random() * 40) + 55,
        avgCost: `$${(Math.random() * 30000 + 15000).toFixed(0)}`,
        alternativeSavings: `$${(Math.random() * 10000 + 3000).toFixed(0)}`,
        riskLevel: Math.random() > 0.5 ? 'high' : 'medium',
      });
    }

    setIsSearching(false);
    setShowResult(true);
  };

  const getBiasColor = (score: number) => {
    if (score >= 80) return 'text-red-400';
    if (score >= 60) return 'text-yellow-400';
    return 'text-green-400';
  };

  const getBiasGradient = (score: number) => {
    if (score >= 80) return 'from-red-500 to-orange-500';
    if (score >= 60) return 'from-yellow-500 to-orange-500';
    return 'from-green-500 to-cyan-500';
  };

  return (
    <div className="glass rounded-2xl p-6 border border-yellow-500/20 bg-gradient-to-br from-yellow-500/5 to-orange-500/5">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-yellow-400" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-white">Conflict of Interest Checker</h3>
          <p className="text-slate-400 text-sm">Does your doctor prioritize their wallet or your health?</p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="mb-4">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search doctor name (e.g., Dr. Smith, Orthopedist)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-12 pl-11 pr-4 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-yellow-500/50"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching || !searchQuery.trim()}
            className="px-6 h-12 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 disabled:from-slate-600 disabled:to-slate-700 text-white font-semibold rounded-xl transition-all"
          >
            {isSearching ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              'Check'
            )}
          </button>
        </div>
      </form>

      <AnimatePresence>
        {showResult && result && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-4 border-t border-slate-700">
              {/* Doctor Header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h4 className="text-lg font-bold text-white">{result.name}</h4>
                  <p className="text-slate-400 text-sm">{result.specialty}</p>
                </div>
                <button onClick={() => setShowResult(false)} className="p-1 hover:bg-slate-700 rounded">
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              {/* Bias Score Gauge */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-400">Financial Bias Score</span>
                  <span className={`text-2xl font-black ${getBiasColor(result.biasScore)}`}>
                    {result.biasScore}/100
                  </span>
                </div>
                <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${result.biasScore}%` }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    className={`h-full bg-gradient-to-r ${getBiasGradient(result.biasScore)} rounded-full`}
                  />
                </div>
              </div>

              {/* Key Finding */}
              <div className={`p-4 rounded-xl border mb-4 ${
                result.riskLevel === 'high'
                  ? 'bg-red-500/10 border-red-500/30'
                  : result.riskLevel === 'medium'
                  ? 'bg-yellow-500/10 border-yellow-500/30'
                  : 'bg-green-500/10 border-green-500/30'
              }`}>
                <div className="flex items-start gap-3">
                  <Building2 className={`w-5 h-5 mt-0.5 ${
                    result.riskLevel === 'high' ? 'text-red-400' :
                    result.riskLevel === 'medium' ? 'text-yellow-400' : 'text-green-400'
                  }`} />
                  <div>
                    <p className="text-white font-medium mb-1">
                      Sends {result.topHospitalPercent}% of patients to:
                    </p>
                    <p className="text-slate-300 text-sm">{result.topHospital}</p>
                    <p className="text-slate-500 text-xs mt-2">
                      Average procedure cost: <span className="text-red-400 font-semibold">{result.avgCost}</span>
                      {' '}(highest in region)
                    </p>
                  </div>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="p-3 bg-slate-800/50 rounded-lg">
                  <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                    <Users className="w-3 h-3" />
                    Referral Pattern
                  </div>
                  <p className="text-white font-semibold">
                    {result.topHospitalPercent}% to one hospital
                  </p>
                </div>
                <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                  <div className="flex items-center gap-2 text-green-400 text-xs mb-1">
                    <TrendingUp className="w-3 h-3" />
                    Potential Savings
                  </div>
                  <p className="text-green-400 font-bold">{result.alternativeSavings}</p>
                </div>
              </div>

              {/* CTA */}
              <a
                href="#"
                className="flex items-center justify-center gap-2 w-full py-3 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Find Unbiased Specialists Nearby
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!showResult && (
        <p className="text-slate-500 text-xs text-center">
          We analyze referral patterns and hospital affiliations to expose potential conflicts.
        </p>
      )}
    </div>
  );
}
