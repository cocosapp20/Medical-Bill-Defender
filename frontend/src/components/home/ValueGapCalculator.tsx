'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Scale,
  DollarSign,
  Activity,
  AlertTriangle,
  TrendingDown,
  Shield,
  X,
  Building2,
  Star,
  Skull,
  MapPin,
  Loader2
} from 'lucide-react';
import { suggestHospitals } from '@/lib/api';
import type { HospitalSuggestion } from '@/lib/types';

interface HospitalValueResult {
  hospitalName: string;
  pricePercentile: number;
  qualityPercentile: number;
  infectionRate: string;
  readmissionRate: string;
  patientSatisfaction: number;
  valueVerdict: 'ripoff' | 'overpriced' | 'fair' | 'good';
  argumentStrength: 'strong' | 'medium' | 'weak';
  legalArgument: string;
}

// Simulated hospital data
const DEMO_HOSPITALS: Record<string, HospitalValueResult> = {
  'northside': {
    hospitalName: 'Northside Regional Medical Center',
    pricePercentile: 98,
    qualityPercentile: 35,
    infectionRate: '2.8%',
    readmissionRate: '18.5%',
    patientSatisfaction: 2.1,
    valueVerdict: 'ripoff',
    argumentStrength: 'strong',
    legalArgument: 'Premium pricing with below-average outcomes. Strong case for "defective service" argument under consumer protection laws.',
  },
  'metro': {
    hospitalName: 'Metro General Hospital',
    pricePercentile: 75,
    qualityPercentile: 60,
    infectionRate: '1.2%',
    readmissionRate: '12.3%',
    patientSatisfaction: 3.4,
    valueVerdict: 'overpriced',
    argumentStrength: 'medium',
    legalArgument: 'Above-market pricing for average quality. Negotiate based on regional price transparency data.',
  },
  'community': {
    hospitalName: 'Community Health Center',
    pricePercentile: 45,
    qualityPercentile: 70,
    infectionRate: '0.8%',
    readmissionRate: '9.1%',
    patientSatisfaction: 4.2,
    valueVerdict: 'good',
    argumentStrength: 'weak',
    legalArgument: 'Fair pricing with good outcomes. Limited grounds for dispute.',
  },
};

export function ValueGapCalculator() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult] = useState<HospitalValueResult | null>(null);
  const [showResult, setShowResult] = useState(false);

  // Autocomplete state
  const [suggestions, setSuggestions] = useState<HospitalSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Debounced fetch for suggestions
  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setIsLoadingSuggestions(true);
      try {
        const results = await suggestHospitals(query, 5);
        console.log('Hospital suggestions:', results);
        setSuggestions(results);
        setShowSuggestions(results.length > 0);
        setSelectedIndex(-1);
      } catch (error) {
        console.error('Failed to fetch hospital suggestions:', error);
        setSuggestions([]);
        setShowSuggestions(false);
      } finally {
        setIsLoadingSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Close suggestions when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        if (selectedIndex >= 0) {
          e.preventDefault();
          selectSuggestion(suggestions[selectedIndex]);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        break;
    }
  };

  const selectSuggestion = (suggestion: HospitalSuggestion) => {
    setSearchQuery(suggestion.name);
    setShowSuggestions(false);
    setSuggestions([]);
    // Focus back on input for form submission
    inputRef.current?.focus();
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setShowResult(false);

    await new Promise(resolve => setTimeout(resolve, 1500));

    const query = searchQuery.toLowerCase();
    const matchedHospital = Object.entries(DEMO_HOSPITALS).find(([key]) =>
      query.includes(key) || key.includes(query.split(' ')[0]?.toLowerCase() || '')
    );

    if (matchedHospital) {
      setResult(matchedHospital[1]);
    } else {
      // Generate random result
      const pricePercentile = Math.floor(Math.random() * 60) + 40;
      const qualityPercentile = Math.floor(Math.random() * 50) + 20;
      setResult({
        hospitalName: searchQuery,
        pricePercentile,
        qualityPercentile,
        infectionRate: `${(Math.random() * 2 + 0.5).toFixed(1)}%`,
        readmissionRate: `${(Math.random() * 10 + 8).toFixed(1)}%`,
        patientSatisfaction: Math.random() * 2 + 2,
        valueVerdict: pricePercentile > 80 && qualityPercentile < 50 ? 'ripoff' :
                      pricePercentile > 60 ? 'overpriced' : 'fair',
        argumentStrength: pricePercentile > 80 && qualityPercentile < 50 ? 'strong' : 'medium',
        legalArgument: 'Based on price-to-quality ratio analysis, there may be grounds for negotiation.',
      });
    }

    setIsSearching(false);
    setShowResult(true);
  };

  const getVerdictColor = (verdict: string) => {
    switch (verdict) {
      case 'ripoff': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'overpriced': return 'text-orange-400 bg-orange-500/20 border-orange-500/30';
      case 'fair': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'good': return 'text-green-400 bg-green-500/20 border-green-500/30';
      default: return 'text-slate-400 bg-slate-500/20 border-slate-500/30';
    }
  };

  const getVerdictLabel = (verdict: string) => {
    switch (verdict) {
      case 'ripoff': return 'RIPOFF ALERT';
      case 'overpriced': return 'OVERPRICED';
      case 'fair': return 'FAIR VALUE';
      case 'good': return 'GOOD VALUE';
      default: return 'UNKNOWN';
    }
  };

  return (
    <div className="glass rounded-2xl p-6 border border-purple-500/20 bg-gradient-to-br from-purple-500/5 to-pink-500/5">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
          <Scale className="w-6 h-6 text-purple-400" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-white">Value Gap Calculator</h3>
          <p className="text-slate-400 text-sm">Did you pay Ferrari prices for a clunker?</p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="mb-4">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 z-10" size={18} />
            {isLoadingSuggestions && (
              <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 animate-spin z-10" size={16} />
            )}
            <input
              ref={inputRef}
              type="text"
              placeholder="Enter hospital name from your bill..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              autoComplete="off"
              className="w-full h-12 pl-11 pr-10 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-purple-500/50"
            />

            {/* Suggestions Dropdown */}
            <AnimatePresence>
              {showSuggestions && suggestions.length > 0 && (
                <motion.div
                  ref={suggestionsRef}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full left-0 right-0 mt-1 bg-slate-800 border border-slate-700 rounded-xl overflow-hidden shadow-xl z-50"
                >
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={suggestion.id}
                      type="button"
                      onClick={() => selectSuggestion(suggestion)}
                      className={`w-full px-4 py-3 flex items-start gap-3 text-left transition-colors ${
                        index === selectedIndex
                          ? 'bg-purple-500/20 border-l-2 border-purple-500'
                          : 'hover:bg-slate-700/50 border-l-2 border-transparent'
                      }`}
                    >
                      <Building2 className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium truncate">{suggestion.name}</p>
                        <p className="text-slate-400 text-sm flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {suggestion.location}
                        </p>
                      </div>
                      {suggestion.score >= 95 && (
                        <span className="text-xs px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full">
                          Best match
                        </span>
                      )}
                    </button>
                  ))}
                  <div className="px-4 py-2 bg-slate-900/50 border-t border-slate-700">
                    <p className="text-xs text-slate-500">
                      {suggestions.length} result{suggestions.length !== 1 ? 's' : ''} found
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <button
            type="submit"
            disabled={isSearching || !searchQuery.trim()}
            className="px-6 h-12 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 disabled:from-slate-600 disabled:to-slate-700 text-white font-semibold rounded-xl transition-all"
          >
            {isSearching ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              'Analyze'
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
              {/* Hospital Header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h4 className="text-lg font-bold text-white">{result.hospitalName}</h4>
                  <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold mt-1 border ${getVerdictColor(result.valueVerdict)}`}>
                    {result.valueVerdict === 'ripoff' && <Skull className="w-3 h-3" />}
                    {getVerdictLabel(result.valueVerdict)}
                  </div>
                </div>
                <button onClick={() => setShowResult(false)} className="p-1 hover:bg-slate-700 rounded">
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              {/* Price vs Quality Gauge */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                {/* Price Gauge */}
                <div className="p-4 bg-slate-800/50 rounded-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="w-4 h-4 text-red-400" />
                    <span className="text-sm text-slate-400">Price</span>
                  </div>
                  <div className="text-2xl font-black text-red-400 mb-1">
                    Top {100 - result.pricePercentile}%
                  </div>
                  <p className="text-xs text-slate-500">Most expensive in region</p>
                  <div className="mt-2 h-2 bg-slate-700 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${result.pricePercentile}%` }}
                      transition={{ duration: 1 }}
                      className="h-full bg-gradient-to-r from-yellow-500 to-red-500 rounded-full"
                    />
                  </div>
                </div>

                {/* Quality Gauge */}
                <div className="p-4 bg-slate-800/50 rounded-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    <span className="text-sm text-slate-400">Quality</span>
                  </div>
                  <div className="text-2xl font-black text-cyan-400 mb-1">
                    Bottom {100 - result.qualityPercentile}%
                  </div>
                  <p className="text-xs text-slate-500">Outcomes ranking</p>
                  <div className="mt-2 h-2 bg-slate-700 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${result.qualityPercentile}%` }}
                      transition={{ duration: 1 }}
                      className="h-full bg-gradient-to-r from-red-500 to-cyan-500 rounded-full"
                    />
                  </div>
                </div>
              </div>

              {/* Quality Metrics */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="p-3 bg-slate-800/30 rounded-lg text-center">
                  <p className="text-xs text-slate-500 mb-1">Infection Rate</p>
                  <p className={`font-bold ${parseFloat(result.infectionRate) > 1.5 ? 'text-red-400' : 'text-green-400'}`}>
                    {result.infectionRate}
                  </p>
                </div>
                <div className="p-3 bg-slate-800/30 rounded-lg text-center">
                  <p className="text-xs text-slate-500 mb-1">Readmission</p>
                  <p className={`font-bold ${parseFloat(result.readmissionRate) > 15 ? 'text-red-400' : 'text-green-400'}`}>
                    {result.readmissionRate}
                  </p>
                </div>
                <div className="p-3 bg-slate-800/30 rounded-lg text-center">
                  <p className="text-xs text-slate-500 mb-1">Patient Rating</p>
                  <div className="flex items-center justify-center gap-1">
                    <Star className={`w-3 h-3 ${result.patientSatisfaction >= 3 ? 'text-yellow-400' : 'text-slate-500'}`} fill={result.patientSatisfaction >= 3 ? 'currentColor' : 'none'} />
                    <span className={`font-bold ${result.patientSatisfaction < 3 ? 'text-red-400' : 'text-yellow-400'}`}>
                      {result.patientSatisfaction.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Legal Argument */}
              <div className={`p-4 rounded-xl border ${
                result.argumentStrength === 'strong'
                  ? 'bg-green-500/10 border-green-500/30'
                  : result.argumentStrength === 'medium'
                  ? 'bg-yellow-500/10 border-yellow-500/30'
                  : 'bg-slate-500/10 border-slate-500/30'
              }`}>
                <div className="flex items-center gap-2 mb-2">
                  <Shield className={`w-4 h-4 ${
                    result.argumentStrength === 'strong' ? 'text-green-400' :
                    result.argumentStrength === 'medium' ? 'text-yellow-400' : 'text-slate-400'
                  }`} />
                  <span className="text-sm font-medium text-white">
                    {result.argumentStrength === 'strong' ? 'Strong Legal Argument' :
                     result.argumentStrength === 'medium' ? 'Moderate Grounds' : 'Limited Grounds'}
                  </span>
                </div>
                <p className="text-sm text-slate-300">{result.legalArgument}</p>
              </div>

              {/* CTA */}
              {result.argumentStrength !== 'weak' && (
                <a
                  href="/bills/upload"
                  className="flex items-center justify-center gap-2 w-full py-3 mt-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 text-white font-medium rounded-xl transition-colors"
                >
                  <TrendingDown className="w-4 h-4" />
                  Upload Bill - We&apos;ll Fight For You
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!showResult && (
        <p className="text-slate-500 text-xs text-center">
          We compare hospital pricing against quality metrics to build your case.
        </p>
      )}
    </div>
  );
}
