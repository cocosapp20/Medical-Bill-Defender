'use client';

// Hero Section - Contemporary Editorial Design
// Magazine-style layout with mixed typography and asymmetric grids

import Link from 'next/link';
import { useState, useEffect } from 'react';

// Editorial vertical text label
function VerticalLabel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`writing-mode-vertical text-editorial-sm uppercase tracking-[0.2em] text-charcoal-400 ${className}`}>
      {children}
    </span>
  );
}

// Large editorial number
function EditorialNumber({ number, label }: { number: string; label: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-display text-display-hero text-coral-500 leading-none">{number}</span>
      <span className="text-sm uppercase tracking-wider text-charcoal-500 mt-2">{label}</span>
    </div>
  );
}

// Minimal bill visualization - editorial style
function MinimalBillViz() {
  return (
    <div className="relative">
      {/* Oversized decorative number */}
      <div className="absolute -top-20 -left-10 text-[12rem] font-display text-charcoal-100 leading-none select-none pointer-events-none opacity-60">
        $
      </div>

      {/* Bill card - clean, minimal */}
      <div className="relative bg-white border border-charcoal-100 p-8 md:p-12">
        {/* Top label */}
        <div className="flex items-center justify-between border-b border-charcoal-100 pb-4 mb-8">
          <span className="text-editorial-sm uppercase tracking-[0.15em] text-charcoal-400">Medical Statement</span>
          <span className="text-coral-500 text-sm font-medium">Past Due</span>
        </div>

        {/* Line items - minimal */}
        <div className="space-y-4 mb-8">
          {[
            { desc: 'Emergency Room Visit', amount: '$4,247' },
            { desc: 'Lab Work', amount: '$1,892' },
            { desc: 'Radiology', amount: '$967' },
            { desc: 'Physician Fees', amount: '$450' },
          ].map((item, i) => (
            <div key={i} className="flex justify-between items-baseline">
              <span className="text-charcoal-500">{item.desc}</span>
              <span className="font-mono text-charcoal-700 tabular-nums">{item.amount}</span>
            </div>
          ))}
        </div>

        {/* Total - dramatic */}
        <div className="border-t-2 border-charcoal-800 pt-6">
          <div className="flex justify-between items-baseline">
            <span className="uppercase text-editorial-sm tracking-[0.15em] text-charcoal-500">Total Due</span>
            <span className="font-display text-4xl md:text-5xl text-charcoal-800">$7,556</span>
          </div>
        </div>

        {/* Strike through animation */}
        <div className="absolute top-1/2 left-0 right-0 h-1 bg-sage-500 transform -rotate-3 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
      </div>

      {/* After - new amount */}
      <div className="absolute -bottom-6 -right-6 bg-sage-500 text-white px-8 py-6">
        <span className="text-sm uppercase tracking-wider opacity-80">After BillDefender</span>
        <span className="block font-display text-3xl mt-1">$2,847</span>
      </div>
    </div>
  );
}

export function Hero() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section className="relative min-h-screen bg-cream-50">
      {/* Editorial grid overlay - subtle */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-px h-full bg-charcoal-100 opacity-30"></div>
        <div className="absolute top-0 left-1/2 w-px h-full bg-charcoal-100 opacity-30"></div>
        <div className="absolute top-0 left-3/4 w-px h-full bg-charcoal-100 opacity-30"></div>
      </div>

      {/* Navigation - minimal editorial */}
      <nav className="relative z-50 border-b border-charcoal-100">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="flex items-center justify-between h-20">
            <Link href="/" className="flex items-center gap-4">
              <span className="font-display text-2xl text-charcoal-800 tracking-tight">BillDefender</span>
            </Link>

            <div className="flex items-center gap-8">
              <Link
                href="#how-it-works"
                className="text-sm text-charcoal-500 hover:text-charcoal-800 transition-colors hidden sm:inline"
              >
                How It Works
              </Link>
              <Link
                href="/guide"
                className="text-sm text-charcoal-500 hover:text-charcoal-800 transition-colors hidden md:inline"
              >
                Tools
              </Link>
              <Link
                href="/about"
                className="text-sm text-charcoal-500 hover:text-charcoal-800 transition-colors hidden md:inline"
              >
                About
              </Link>
              <Link
                href="/upload"
                className="px-6 py-2.5 text-sm font-medium bg-charcoal-800 hover:bg-charcoal-900 text-cream-50 transition-all"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="relative max-w-7xl mx-auto px-6 md:px-12">
        <div className="grid lg:grid-cols-12 gap-8 min-h-[calc(100vh-5rem)] py-16 lg:py-24">

          {/* Left Column - Labels */}
          <div className={`hidden lg:flex lg:col-span-1 items-end pb-24 ${mounted ? 'animate-fade-in' : 'opacity-0'}`}>
            <div className="transform -rotate-180" style={{ writingMode: 'vertical-rl' }}>
              <span className="text-[0.65rem] uppercase tracking-[0.25em] text-charcoal-300">
                Medical Bill Defense
              </span>
            </div>
          </div>

          {/* Center Column - Main Message */}
          <div className={`lg:col-span-5 flex flex-col justify-center ${mounted ? 'animate-fade-in' : 'opacity-0'}`}>
            {/* Issue marker */}
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-px bg-coral-500"></div>
              <span className="text-editorial-sm uppercase tracking-[0.2em] text-coral-600">Issue No. 01</span>
            </div>

            {/* Main headline - editorial typography */}
            <h1 className="font-display text-display-hero text-charcoal-800 mb-8">
              Fight Back<br />
              <span className="italic text-coral-600">Against</span><br />
              Unfair Bills
            </h1>

            {/* Subhead */}
            <p className="text-xl text-charcoal-500 max-w-lg mb-12 leading-relaxed">
              8 out of 10 medical bills contain errors. We find them,
              explain them in plain English, and write the dispute letter for you.
            </p>

            {/* Stats row - editorial style */}
            <div className="grid grid-cols-3 gap-8 mb-12 py-8 border-y border-charcoal-100">
              <div>
                <span className="font-display text-4xl text-charcoal-800">80%</span>
                <span className="block text-sm text-charcoal-500 mt-1">Bills with errors</span>
              </div>
              <div>
                <span className="font-display text-4xl text-charcoal-800">$4.2k</span>
                <span className="block text-sm text-charcoal-500 mt-1">Avg. savings found</span>
              </div>
              <div>
                <span className="font-display text-4xl text-charcoal-800">15m</span>
                <span className="block text-sm text-charcoal-500 mt-1">Analysis time</span>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/upload"
                className="group inline-flex items-center justify-center gap-4 px-8 py-4 bg-charcoal-800 text-cream-50 font-medium hover:bg-charcoal-900 transition-all"
              >
                <span>Upload Your Bill</span>
                <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
              <Link
                href="#how-it-works"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 border border-charcoal-300 text-charcoal-700 font-medium hover:border-charcoal-500 hover:bg-charcoal-50 transition-all"
              >
                Learn More
              </Link>
            </div>
          </div>

          {/* Right Column - Visual */}
          <div className={`lg:col-span-6 flex items-center justify-center ${mounted ? 'animate-slide-up' : 'opacity-0'}`} style={{ animationDelay: '200ms' }}>
            <div className="relative w-full max-w-lg">
              <MinimalBillViz />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar - page indicator */}
      <div className="absolute bottom-0 left-0 right-0 border-t border-charcoal-100">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="flex items-center justify-between h-16">
            <span className="text-sm text-charcoal-400">01 / 08</span>
            <div className="flex items-center gap-4">
              <span className="text-sm text-charcoal-400">Scroll to explore</span>
              <svg className="w-4 h-4 text-charcoal-400 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
