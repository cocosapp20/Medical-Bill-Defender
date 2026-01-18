'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  TrendingDown,
  Shield,
  FileText,
  ArrowRight,
  Heart,
  Stethoscope,
  Activity,
  Eye,
  Brain,
  Bone,
  Baby,
  Syringe,
  FlaskConical,
  Pill,
  Upload,
  Scale,
  DollarSign,
  Target,
  Crosshair,
  AlertTriangle,
  Zap
} from 'lucide-react';
import { Header } from '@/components/common/Header';
import { SearchBar } from '@/components/search/SearchBar';
import { Disclaimer } from '@/components/common/Disclaimer';
import { ConflictOfInterestChecker } from '@/components/home/ConflictOfInterestChecker';
import { ValueGapCalculator } from '@/components/home/ValueGapCalculator';
import { getAllProcedures } from '@/lib/api';
import { useState, useEffect } from 'react';
import type { AllProceduresResponse } from '@/lib/types';

// Icon mappings for body systems
const CATEGORY_ICONS: Record<string, typeof Heart> = {
  cardiovascular: Heart,
  digestive: Stethoscope,
  emergency: Activity,
  eye: Eye,
  neurological: Brain,
  musculoskeletal: Bone,
  obstetrics: Baby,
  oncology: Syringe,
  laboratory: FlaskConical,
  radiology: Activity,
  other: Pill,
};

export default function HomePage() {
  const router = useRouter();
  const [procedures, setProcedures] = useState<AllProceduresResponse | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getAllProcedures()
      .then(data => {
        setProcedures(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch procedures:', err);
        setIsLoading(false);
      });
  }, []);

  const toggleCategory = (bodySystem: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(bodySystem)) {
        next.delete(bodySystem);
      } else {
        next.add(bodySystem);
      }
      return next;
    });
  };

  const handleProcedureClick = (name: string) => {
    router.push(`/search?procedure=${encodeURIComponent(name)}&zip=94102`);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <Header />

      {/* HERO SECTION - Bounty Hunter Theme */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-16 relative"
      >
        {/* Animated background effect */}
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-radial from-red-500/10 via-transparent to-transparent blur-3xl" />
        </div>

        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-bold mb-6 animate-pulse">
          <Target className="w-4 h-4" />
          MEDICAL BILL BOUNTY HUNTER
        </div>

        {/* Main Headline */}
        <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-red-500 via-orange-400 to-yellow-400">
            They Overcharged You.
          </span>
          <br />
          <span className="text-white">We Hunt Them Down.</span>
        </h1>

        {/* Subheadline */}
        <p className="text-slate-400 text-xl mb-8 max-w-2xl mx-auto leading-relaxed">
          Hospitals charge <span className="text-red-400 font-semibold">500% markups</span> because they think you won&apos;t fight back.
          <br className="hidden md:block" />
          <span className="text-white font-medium">We prove them wrong.</span>
        </p>

        {/* Stats Bar */}
        <div className="flex flex-wrap justify-center gap-8 mb-10">
          <div className="text-center">
            <div className="text-3xl font-black text-green-400">$0</div>
            <div className="text-xs text-slate-500 uppercase tracking-wider">Upfront Cost</div>
          </div>
          <div className="w-px h-12 bg-slate-700 hidden sm:block" />
          <div className="text-center">
            <div className="text-3xl font-black text-white">75%</div>
            <div className="text-xs text-slate-500 uppercase tracking-wider">You Keep</div>
          </div>
          <div className="w-px h-12 bg-slate-700 hidden sm:block" />
          <div className="text-center">
            <div className="text-3xl font-black text-cyan-400">7,299</div>
            <div className="text-xs text-slate-500 uppercase tracking-wider">Hospitals Exposed</div>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
          <Link
            href="/bills/upload"
            className="group relative inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white font-bold rounded-xl transition-all shadow-lg shadow-red-500/30 hover:shadow-red-500/50 hover:scale-105"
          >
            <Crosshair className="w-5 h-5" />
            Upload Your Bill
            <span className="absolute -top-2 -right-2 px-2 py-0.5 bg-green-500 text-xs font-bold rounded-full">FREE</span>
          </Link>
          <a
            href="#tools"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl transition-all border border-slate-700 hover:border-slate-600"
          >
            <Shield className="w-5 h-5" />
            Expose Your Hospital
          </a>
        </div>

        <p className="text-slate-600 text-sm">
          No win, no fee. If we can&apos;t reduce your bill, you pay nothing.
        </p>
      </motion.div>

      {/* PRICE SEARCH */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="mb-16"
      >
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">Compare Hospital Prices</h2>
          <p className="text-slate-400">Search for any procedure to see fair market prices in your area</p>
        </div>
        <SearchBar />
        <p className="text-slate-500 text-sm text-center mt-4">
          Search is free. Find out if you&apos;re being overcharged.
        </p>
      </motion.div>

      {/* INVESTIGATION TOOLS SECTION */}
      <motion.div
        id="tools"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mb-16"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-bold mb-4">
            <Zap className="w-3 h-3" />
            INVESTIGATION TOOLS
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">Expose the Truth</h2>
          <p className="text-slate-400 max-w-xl mx-auto">
            Powerful tools to uncover conflicts of interest, unfair pricing, and billing errors
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Conflict of Interest Checker */}
          <ConflictOfInterestChecker />

          {/* Value Gap Calculator */}
          <ValueGapCalculator />
        </div>
      </motion.div>

      {/* HOW IT WORKS */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mb-16"
      >
        <h3 className="text-2xl font-bold text-white text-center mb-3">How We Defend You</h3>
        <p className="text-slate-400 text-center mb-8 max-w-xl mx-auto">
          Simple process. No risk. We do the hard work.
        </p>
        <div className="grid md:grid-cols-4 gap-4">
          {[
            { step: '1', title: 'Search', desc: 'Find the fair price for your procedure', icon: TrendingDown },
            { step: '2', title: 'Upload', desc: 'Submit your overpriced bill', icon: Upload },
            { step: '3', title: 'We Fight', desc: 'Legally-cited demand letters sent', icon: Scale },
            { step: '4', title: 'You Save', desc: 'Keep 75% of the reduction', icon: DollarSign },
          ].map((item, index) => (
            <div key={item.step} className="flex items-center">
              <div className="flex-1 text-center p-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center mx-auto mb-3">
                  <item.icon className="w-6 h-6 text-cyan-400" />
                </div>
                <div className="w-8 h-8 rounded-full bg-slate-800 border-2 border-cyan-500 flex items-center justify-center mx-auto mb-3 text-cyan-400 font-bold text-sm">
                  {item.step}
                </div>
                <h4 className="font-semibold text-white mb-1">{item.title}</h4>
                <p className="text-slate-400 text-xs">{item.desc}</p>
              </div>
              {index < 3 && (
                <ArrowRight className="text-slate-600 hidden md:block" size={20} />
              )}
            </div>
          ))}
        </div>

        {/* CTA Button */}
        <div className="text-center mt-8">
          <Link
            href="/bills/upload"
            className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 text-white font-semibold rounded-xl transition-all shadow-lg shadow-green-500/25"
          >
            <Upload className="w-5 h-5" />
            Upload Your Bill - It&apos;s Free
          </Link>
          <p className="text-slate-500 text-xs mt-3">No credit card required. No commitment.</p>
        </div>
      </motion.div>

      {/* EXAMPLE SAVINGS */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mb-16"
      >
        <h3 className="text-2xl font-bold text-white text-center mb-8">See How It Works</h3>
        <div className="glass rounded-2xl p-6 max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-slate-400 text-sm">Example: Emergency Room Visit</p>
              <p className="text-white font-semibold">Regional Medical Center</p>
            </div>
            <FileText className="w-8 h-8 text-slate-600" />
          </div>

          <div className="space-y-3">
            {/* Original Bill */}
            <div className="flex justify-between items-center p-3 rounded-lg bg-red-500/10 border border-red-500/20">
              <span className="text-slate-300">Original Bill</span>
              <span className="text-red-400 font-bold text-xl line-through decoration-2">$5,000</span>
            </div>

            {/* Arrow indicator */}
            <div className="flex justify-center">
              <div className="text-cyan-400 text-sm font-medium">We negotiate it down to...</div>
            </div>

            {/* Reduced Bill */}
            <div className="flex justify-between items-center p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
              <span className="text-slate-300">Reduced Bill</span>
              <span className="text-cyan-400 font-bold text-xl">$2,000</span>
            </div>

            {/* Breakdown */}
            <div className="border-t border-slate-700 pt-4 mt-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Bill Reduction</span>
                  <span className="text-green-400 font-semibold">$3,000 saved</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Our Success Fee (25% of reduction)</span>
                  <span className="text-slate-400">-$750</span>
                </div>
              </div>

              {/* Final Summary */}
              <div className="mt-4 p-4 rounded-lg bg-gradient-to-r from-green-500/10 to-cyan-500/10 border border-green-500/20">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-slate-300">Your Final Cost</span>
                  <span className="text-white font-bold text-xl">$2,750</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-green-400 font-medium">Your Net Savings</span>
                  <span className="text-green-400 font-bold text-2xl">$2,250</span>
                </div>
                <p className="text-slate-500 text-xs mt-2 text-center">
                  You pay $2,750 instead of $5,000
                </p>
              </div>
            </div>
          </div>

          <p className="text-center text-slate-500 text-xs mt-4">
            No win, no fee. If we can&apos;t reduce your bill, you owe us nothing.
          </p>
        </div>
      </motion.div>

      {/* PROCEDURES SECTION */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
        className="mb-16"
      >
        <h3 className="text-2xl font-bold text-white text-center mb-3">
          Procedures We Cover
        </h3>
        <p className="text-slate-400 text-center mb-8">
          {procedures ? `${procedures.total_count} procedures across ${procedures.categories.length} categories` : 'Loading...'}
        </p>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400" />
          </div>
        ) : procedures ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {procedures.categories.map((category) => {
              const IconComponent = CATEGORY_ICONS[category.body_system] || Stethoscope;
              const isExpanded = expandedCategories.has(category.body_system);

              return (
                <div
                  key={category.body_system}
                  className="border border-white/10 rounded-xl bg-slate-900/30 overflow-hidden hover:border-white/20 transition-all"
                >
                  <button
                    onClick={() => toggleCategory(category.body_system)}
                    className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-800/30 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                        <IconComponent className="text-cyan-400" size={20} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-white">{category.display_name}</h4>
                        <p className="text-xs text-slate-500">{category.procedures.length} procedures</p>
                      </div>
                    </div>
                    <ArrowRight
                      className={`text-slate-500 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                      size={16}
                    />
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 space-y-1 border-t border-white/5 pt-3">
                      {category.procedures.map((proc) => (
                        <button
                          key={proc.id}
                          onClick={() => handleProcedureClick(proc.name)}
                          className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-300 hover:text-white hover:bg-slate-700/50 transition flex items-center justify-between group"
                        >
                          <span>{proc.name}</span>
                          <ArrowRight
                            className="text-slate-600 group-hover:text-cyan-400 opacity-0 group-hover:opacity-100 transition"
                            size={14}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-center text-slate-500">Unable to load procedures</p>
        )}
      </motion.div>

      {/* Data Source Notice */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="text-center mb-8"
      >
        <p className="text-slate-500 text-sm">
          Data sourced from hospital price transparency files required by{' '}
          <a
            href="https://www.cms.gov/hospital-price-transparency"
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-400 hover:underline"
          >
            CMS regulations
          </a>
        </p>
      </motion.div>

      <Disclaimer />
    </div>
  );
}
