'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ShieldAlert, MapPin, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { getPayers, PayerInfo } from '@/lib/api';

interface SearchBarProps {
  initialProcedure?: string;
  initialPayer?: string;
  initialZip?: string;
}

export function SearchBar({
  initialProcedure = '',
  initialPayer = '',
  initialZip = ''
}: SearchBarProps) {
  const router = useRouter();
  const [procedure, setProcedure] = useState(initialProcedure);
  const [payer, setPayer] = useState(initialPayer);
  const [zip, setZip] = useState(initialZip);
  const [isLoading, setIsLoading] = useState(false);
  const [payers, setPayers] = useState<PayerInfo[]>([]);
  const [payersLoading, setPayersLoading] = useState(true);

  // Fetch payers on mount
  useEffect(() => {
    async function loadPayers() {
      try {
        const response = await getPayers();
        setPayers(response.payers);
      } catch (error) {
        console.error('Failed to load payers:', error);
        // Fallback payers if API fails
        setPayers([
          { id: '1', name: 'Blue Cross Blue Shield', display_name: 'Blue Cross Blue Shield', rate_count: 0 },
          { id: '2', name: 'UnitedHealthcare', display_name: 'UnitedHealthcare', rate_count: 0 },
          { id: '3', name: 'Aetna', display_name: 'Aetna', rate_count: 0 },
          { id: '4', name: 'Cigna', display_name: 'Cigna', rate_count: 0 },
          { id: '5', name: 'Medicare', display_name: 'Medicare', rate_count: 0 },
        ]);
      } finally {
        setPayersLoading(false);
      }
    }
    loadPayers();
  }, []);

  const handleSearch = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    if (!procedure || !zip) {
      return;
    }

    setIsLoading(true);

    const params = new URLSearchParams({
      procedure,
      zip,
    });

    if (payer) {
      params.set('payer', payer);
    }

    router.push(`/search?${params.toString()}`);
  }, [procedure, payer, zip, router]);

  return (
    <motion.form
      onSubmit={handleSearch}
      className="max-w-3xl mx-auto glass p-2 rounded-2xl flex flex-col md:flex-row gap-2 shadow-2xl shadow-cyan-900/20"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      {/* Procedure Input */}
      <div className="flex-1 relative group">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-cyan-400 transition"
          size={20}
        />
        <input
          type="text"
          placeholder="Procedure (e.g. Knee Replacement)"
          className="w-full bg-transparent h-14 pl-12 pr-4 text-white placeholder-slate-500 focus:outline-none rounded-xl hover:bg-white/5 focus:bg-white/5 transition"
          value={procedure}
          onChange={(e) => setProcedure(e.target.value)}
          required
        />
      </div>

      {/* Divider */}
      <div className="w-px bg-white/10 hidden md:block" />

      {/* Insurance Dropdown */}
      <div className="flex-1 relative group">
        <ShieldAlert
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-purple-400 transition z-10"
          size={20}
        />
        <ChevronDown
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          size={16}
        />
        <select
          className="w-full bg-transparent h-14 pl-12 pr-10 text-white focus:outline-none rounded-xl hover:bg-white/5 focus:bg-white/5 transition appearance-none cursor-pointer"
          value={payer}
          onChange={(e) => setPayer(e.target.value)}
          disabled={payersLoading}
        >
          <option value="" className="bg-slate-900 text-slate-400">
            {payersLoading ? 'Loading insurers...' : 'Select Insurance (optional)'}
          </option>
          {payers.map((p) => (
            <option key={p.id} value={p.name} className="bg-slate-900 text-white">
              {p.display_name}
            </option>
          ))}
        </select>
      </div>

      {/* Divider */}
      <div className="w-px bg-white/10 hidden md:block" />

      {/* ZIP Input */}
      <div className="w-full md:w-32 relative group">
        <MapPin
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-green-400 transition"
          size={20}
        />
        <input
          type="text"
          placeholder="ZIP"
          className="w-full bg-transparent h-14 pl-12 pr-4 text-white placeholder-slate-500 focus:outline-none rounded-xl hover:bg-white/5 focus:bg-white/5 transition"
          value={zip}
          onChange={(e) => setZip(e.target.value)}
          maxLength={10}
          required
        />
      </div>

      {/* Search Button */}
      <button
        type="submit"
        disabled={isLoading || !procedure || !zip}
        className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-semibold h-14 px-8 rounded-xl transition-all shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          <>
            <Search size={18} />
            <span className="hidden sm:inline">Search</span>
          </>
        )}
      </button>
    </motion.form>
  );
}
