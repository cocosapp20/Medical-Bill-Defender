'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, CheckCircle, DollarSign, Scale } from 'lucide-react';
import { Header } from '@/components/common/Header';
import { SearchBar } from '@/components/search/SearchBar';
import { ResultCard } from '@/components/results/ResultCard';
import { Disclaimer } from '@/components/common/Disclaimer';
import { searchHospitals, MOCK_SEARCH_RESPONSE } from '@/lib/api';
import type { SearchResponse } from '@/lib/types';

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const procedure = searchParams.get('procedure') || '';
  const payer = searchParams.get('payer') || '';
  const zip = searchParams.get('zip') || '';

  const [results, setResults] = useState<SearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('risk');

  useEffect(() => {
    async function fetchResults() {
      if (!procedure || !zip) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const data = await searchHospitals({
          procedure,
          payer: payer || undefined,
          zip,
          sort_by: sortBy,
        });
        setResults(data);
      } catch (err) {
        console.error('Search failed, using mock data:', err);
        // Use mock data for demo
        setResults(MOCK_SEARCH_RESPONSE);
      } finally {
        setIsLoading(false);
      }
    }

    fetchResults();
  }, [procedure, payer, zip, sortBy]);

  // Sort results client-side when sort changes
  const sortedResults = results?.results ? [...results.results].sort((a, b) => {
    switch (sortBy) {
      case 'risk':
        return (b.risk_score.score) - (a.risk_score.score);
      case 'price_low':
        return (a.pricing.negotiated_rate || 999999) - (b.pricing.negotiated_rate || 999999);
      case 'price_high':
        return (b.pricing.negotiated_rate || 0) - (a.pricing.negotiated_rate || 0);
      case 'distance':
      default:
        return a.distance_miles - b.distance_miles;
    }
  }) : [];

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <Header />

      {/* Search Bar (collapsed version) */}
      <div className="mb-8">
        <SearchBar
          initialProcedure={procedure}
          initialPayer={payer}
          initialZip={zip}
        />
      </div>

      {/* Results Section */}
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <div className="w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mb-4" />
            <p className="text-slate-400">Searching hospital prices...</p>
          </motion.div>
        ) : error ? (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center py-20"
          >
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-slate-800 rounded-lg hover:bg-slate-700 transition"
            >
              Try Again
            </button>
          </motion.div>
        ) : results && sortedResults.length > 0 ? (
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Results Header */}
            <div className="flex flex-col md:flex-row md:justify-between md:items-end mb-6 gap-4 border-b border-white/10 pb-4">
              <div>
                <h3 className="text-xl font-semibold text-white">
                  Results for <span className="text-cyan-400">{results.query.procedure_interpreted}</span>
                </h3>
                <p className="text-slate-400 text-sm">
                  {results.meta.total_results} hospitals near {results.query.location.city}, {results.query.location.state}
                  {results.query.payer_matched && (
                    <span> · Showing {results.query.payer_matched} rates</span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-sm">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="risk">Highest Risk</option>
                  <option value="price_low">Lowest Price</option>
                  <option value="price_high">Highest Price</option>
                  <option value="distance">Distance</option>
                </select>
              </div>
            </div>

            {/* Baseline Info */}
            {results.meta.baseline_info && (
              <div className="mb-6 p-4 rounded-xl bg-slate-800/30 border border-slate-700/50">
                <p className="text-sm text-slate-400">
                  <span className="text-white font-medium">Comparison baseline:</span>{' '}
                  Regional median cash price for {results.meta.baseline_info.procedure} is{' '}
                  <span className="text-cyan-400 font-mono">
                    ${results.meta.baseline_info.regional_median?.toLocaleString() || 'N/A'}
                  </span>{' '}
                  (based on {results.meta.baseline_info.sample_size} hospitals)
                </p>
              </div>
            )}

            {/* Results Grid */}
            <div className="grid gap-4">
              {sortedResults.map((result, index) => (
                <ResultCard
                  key={result.hospital_id}
                  result={result}
                  index={index}
                  procedure={procedure}
                  payer={payer}
                />
              ))}
            </div>

            {/* Bounty Hunter CTA */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-8 p-6 rounded-2xl bg-gradient-to-r from-green-500/10 via-cyan-500/10 to-blue-500/10 border border-green-500/20"
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <span className="text-green-400 font-medium">Already received a bill?</span>
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">
                    Let Us Fight to Reduce It
                  </h3>
                  <p className="text-slate-400 text-sm">
                    Upload your bill and we&apos;ll generate legally-cited demand letters to challenge overcharges.
                    You keep 75% of every dollar we save you.
                  </p>
                </div>

                <div className="flex items-center gap-4 lg:gap-6">
                  <div className="text-center">
                    <DollarSign className="w-6 h-6 text-green-400 mx-auto mb-1" />
                    <p className="text-lg font-bold text-green-400">$0</p>
                    <p className="text-xs text-slate-500">Upfront</p>
                  </div>
                  <div className="text-center">
                    <Scale className="w-6 h-6 text-cyan-400 mx-auto mb-1" />
                    <p className="text-lg font-bold text-cyan-400">25%</p>
                    <p className="text-xs text-slate-500">Our Fee</p>
                  </div>
                  <div className="text-center">
                    <CheckCircle className="w-6 h-6 text-white mx-auto mb-1" />
                    <p className="text-lg font-bold text-white">75%</p>
                    <p className="text-xs text-slate-500">You Keep</p>
                  </div>
                </div>

                <Link
                  href="/bills/upload"
                  className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 text-white font-semibold rounded-xl transition-all shadow-lg shadow-green-500/25 whitespace-nowrap"
                >
                  <Upload className="w-5 h-5" />
                  Upload Bill
                </Link>
              </div>
              <p className="text-xs text-slate-500 text-center mt-4">
                No win, no fee. If we can&apos;t reduce your bill, you pay nothing.
              </p>
            </motion.div>

            <Disclaimer />
          </motion.div>
        ) : (
          <motion.div
            key="no-results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center py-20"
          >
            <p className="text-slate-400 mb-2">No results found</p>
            <p className="text-slate-500 text-sm">
              Try adjusting your search or expanding the radius
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mb-4" />
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    }>
      <SearchResultsContent />
    </Suspense>
  );
}
