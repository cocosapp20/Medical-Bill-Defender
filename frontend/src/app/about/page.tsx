'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Shield, Scale, DollarSign, Upload, CheckCircle, Target, Heart, Users } from 'lucide-react';
import { Header } from '@/components/common/Header';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <Header />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Hero */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-sm font-medium mb-6">
            <CheckCircle className="w-4 h-4" />
            No Win, No Fee
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">We Fight Medical Bills</h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            BillDefender is on your side. We use federal transparency laws to challenge
            overpriced medical bills and recover your money.
          </p>
        </div>

        {/* Our Promise */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-16 p-8 rounded-2xl bg-gradient-to-r from-green-500/10 via-cyan-500/10 to-blue-500/10 border border-green-500/20"
        >
          <h2 className="text-2xl font-bold text-white text-center mb-6">Our Promise</h2>
          <div className="grid md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="w-16 h-16 rounded-2xl bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                <DollarSign className="w-8 h-8 text-green-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">$0 Upfront</h3>
              <p className="text-slate-400 text-sm">
                Free to search fair prices and upload your bills. No credit card required.
              </p>
            </div>
            <div>
              <div className="w-16 h-16 rounded-2xl bg-cyan-500/20 flex items-center justify-center mx-auto mb-4">
                <Scale className="w-8 h-8 text-cyan-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">We Do The Fighting</h3>
              <p className="text-slate-400 text-sm">
                Legally-cited demand letters referencing federal codes and hospital prices.
              </p>
            </div>
            <div>
              <div className="w-16 h-16 rounded-2xl bg-purple-500/20 flex items-center justify-center mx-auto mb-4">
                <Target className="w-8 h-8 text-purple-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">You Keep 75%</h3>
              <p className="text-slate-400 text-sm">
                When we reduce your bill, you keep the majority. If we fail, you pay nothing.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Why We Exist */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-16"
        >
          <div className="flex items-start gap-6 mb-8">
            <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center flex-shrink-0">
              <Heart className="w-7 h-7 text-red-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-3">Why We Exist</h2>
              <p className="text-slate-300 mb-4">
                Medical bills are the #1 cause of bankruptcy in America. Hospitals routinely charge
                2-10x more than their own published prices, and most patients don&apos;t know they can fight back.
              </p>
              <p className="text-slate-400">
                In 2021, the federal government required hospitals to publish their prices. This created
                a powerful weapon for patients: proof of what hospitals actually accept as payment.
                BillDefender puts that weapon in your hands.
              </p>
            </div>
          </div>
        </motion.div>

        {/* How We Fight */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mb-16"
        >
          <h2 className="text-2xl font-bold text-white mb-6">How We Fight For You</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl border border-cyan-500/30 bg-cyan-500/5">
              <Shield className="w-8 h-8 text-cyan-400 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Federal Price Transparency</h3>
              <p className="text-slate-400 text-sm">
                We compare your bill against the hospital&apos;s own published prices. When they charge more
                than their transparency file shows, we have leverage.
              </p>
            </div>
            <div className="p-6 rounded-2xl border border-purple-500/30 bg-purple-500/5">
              <Scale className="w-8 h-8 text-purple-400 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">No Surprises Act</h3>
              <p className="text-slate-400 text-sm">
                Federal law protects patients from many surprise bills. We identify violations
                and cite specific legal provisions in our demand letters.
              </p>
            </div>
            <div className="p-6 rounded-2xl border border-green-500/30 bg-green-500/5">
              <DollarSign className="w-8 h-8 text-green-400 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Fair Debt Collection</h3>
              <p className="text-slate-400 text-sm">
                The FDCPA gives you rights when dealing with medical debt collectors.
                We ensure your rights are protected throughout the process.
              </p>
            </div>
            <div className="p-6 rounded-2xl border border-yellow-500/30 bg-yellow-500/5">
              <Users className="w-8 h-8 text-yellow-400 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Market Rate Evidence</h3>
              <p className="text-slate-400 text-sm">
                We show what other patients and insurers pay for the same procedures,
                demonstrating that your bill is unreasonably high.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Alignment of Interests */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mb-16 p-6 rounded-2xl border border-slate-700 bg-slate-900/50"
        >
          <h2 className="text-2xl font-bold text-white mb-4">Our Interests Are Aligned</h2>
          <p className="text-slate-300 mb-4">
            We only get paid when you save money. That means we&apos;re motivated to fight as hard
            as possible for the maximum reduction on your bill.
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
              <span className="text-slate-300">We win when you win</span>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
              <span className="text-slate-300">No hidden fees or subscriptions</span>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
              <span className="text-slate-300">Transparent 25% success fee</span>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
              <span className="text-slate-300">You keep 75% of every dollar saved</span>
            </div>
          </div>
        </motion.div>

        {/* Disclaimer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mb-12 p-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10"
        >
          <h3 className="text-lg font-semibold text-white mb-2">Important Disclaimer</h3>
          <p className="text-slate-300 text-sm">
            BillDefender generates dispute letters based on publicly available pricing data and
            federal regulations. Results vary based on individual circumstances. We do not guarantee
            any specific outcome. This service does not constitute legal advice. For complex legal
            matters, consult with a licensed attorney in your state.
          </p>
        </motion.div>

        {/* CTA */}
        <div className="text-center">
          <Link
            href="/bills/upload"
            className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 text-white font-semibold rounded-xl transition-all shadow-lg shadow-green-500/25"
          >
            <Upload size={20} />
            Upload Your Bill - It&apos;s Free
          </Link>
          <p className="text-slate-500 text-sm mt-4">No credit card required. No commitment.</p>

          <div className="mt-6">
            <Link
              href="/how-it-works"
              className="text-cyan-400 hover:text-cyan-300 transition"
            >
              See how it works →
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
