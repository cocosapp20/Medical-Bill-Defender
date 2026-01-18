'use client';

import { motion } from 'framer-motion';
import { Shield, Target, AlertTriangle, Crosshair } from 'lucide-react';
import Link from 'next/link';

export function HeroSection() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="text-center mb-12 relative"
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
          <div className="text-3xl font-black text-cyan-400">$4.2M+</div>
          <div className="text-xs text-slate-500 uppercase tracking-wider">Saved for Patients</div>
        </div>
      </div>

      {/* CTA Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link
          href="/bills/upload"
          className="group relative inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white font-bold rounded-xl transition-all shadow-lg shadow-red-500/30 hover:shadow-red-500/50 hover:scale-105"
        >
          <Crosshair className="w-5 h-5" />
          Upload Your Bill
          <span className="absolute -top-2 -right-2 px-2 py-0.5 bg-green-500 text-xs font-bold rounded-full">FREE</span>
        </Link>
        <Link
          href="#tools"
          className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl transition-all border border-slate-700 hover:border-slate-600"
        >
          <Shield className="w-5 h-5" />
          Expose Your Hospital
        </Link>
      </div>

      {/* Trust Signal */}
      <p className="text-slate-600 text-sm mt-6">
        No win, no fee. If we can&apos;t reduce your bill, you pay nothing.
      </p>
    </motion.div>
  );
}
