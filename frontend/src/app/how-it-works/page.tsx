'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Search, Upload, Scale, DollarSign, ArrowRight, CheckCircle, FileText, Shield } from 'lucide-react';
import { Header } from '@/components/common/Header';

const steps = [
  {
    icon: Search,
    number: '1',
    title: 'Search Fair Prices',
    description: 'Enter any procedure to see what hospitals actually charge. Our data comes from federally-mandated price transparency files.',
    details: ['Compare cash prices across hospitals', 'See negotiated insurance rates', 'Identify overpriced facilities'],
    color: 'text-cyan-400',
    bgColor: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/30',
  },
  {
    icon: Upload,
    number: '2',
    title: 'Upload Your Bill',
    description: 'Already received an overpriced bill? Upload it to our secure portal. We accept PDFs, images, and photos from your phone.',
    details: ['Supports PDF, JPG, PNG formats', 'OCR extracts all line items', 'Automatic procedure code matching'],
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
  },
  {
    icon: Scale,
    number: '3',
    title: 'We Fight For You',
    description: 'Our system generates legally-cited demand letters referencing federal transparency codes and the hospital\'s own published prices.',
    details: ['Cite No Surprises Act violations', 'Reference hospital\'s own price files', 'Professional dispute letters'],
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
  },
  {
    icon: DollarSign,
    number: '4',
    title: 'You Keep 75%',
    description: 'When we successfully reduce your bill, you keep 75% of every dollar saved. If we can\'t reduce it, you pay absolutely nothing.',
    details: ['$0 upfront cost', 'Only pay if we succeed', 'You keep the majority'],
    color: 'text-green-400',
    bgColor: 'bg-green-500/10',
    borderColor: 'border-green-500/30',
  },
];

export default function HowItWorksPage() {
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
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">How We Fight Your Bills</h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            Simple process. Zero risk. We do the hard work of reducing your medical bills.
          </p>
        </div>

        {/* Pricing Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-16 p-6 rounded-2xl bg-gradient-to-r from-green-500/10 via-cyan-500/10 to-blue-500/10 border border-green-500/20"
        >
          <div className="grid md:grid-cols-3 gap-6 text-center">
            <div>
              <div className="text-4xl font-bold text-green-400 mb-2">$0</div>
              <p className="text-slate-400 text-sm">Upfront Cost</p>
              <p className="text-slate-500 text-xs mt-1">Free to search and upload</p>
            </div>
            <div>
              <div className="text-4xl font-bold text-cyan-400 mb-2">25%</div>
              <p className="text-slate-400 text-sm">Our Fee</p>
              <p className="text-slate-500 text-xs mt-1">Only if we reduce your bill</p>
            </div>
            <div>
              <div className="text-4xl font-bold text-white mb-2">75%</div>
              <p className="text-slate-400 text-sm">You Keep</p>
              <p className="text-slate-500 text-xs mt-1">The majority of every dollar saved</p>
            </div>
          </div>
        </motion.div>

        {/* Steps */}
        <div className="space-y-6 mb-16">
          {steps.map((step, index) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + index * 0.1 }}
              className={`p-6 rounded-2xl border ${step.borderColor} ${step.bgColor}`}
            >
              <div className="flex gap-6 items-start">
                <div className="flex flex-col items-center gap-2">
                  <div className={`w-14 h-14 rounded-xl bg-slate-900 border-2 ${step.borderColor} flex items-center justify-center`}>
                    <step.icon className={step.color} size={24} />
                  </div>
                  <div className={`w-8 h-8 rounded-full bg-slate-900 ${step.color} font-bold flex items-center justify-center text-sm`}>
                    {step.number}
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-white mb-2">{step.title}</h3>
                  <p className="text-slate-400 mb-4">{step.description}</p>
                  <ul className="space-y-2">
                    {step.details.map((detail, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-slate-300">
                        <CheckCircle className={`w-4 h-4 ${step.color}`} />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Example Calculation */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mb-16"
        >
          <h2 className="text-2xl font-bold text-white text-center mb-8">See Your Potential Savings</h2>
          <div className="glass rounded-2xl p-6 max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-slate-400 text-sm">Example: Emergency Room Visit</p>
                <p className="text-white font-semibold">Regional Medical Center</p>
              </div>
              <FileText className="w-8 h-8 text-slate-600" />
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                <span className="text-slate-300">Your Bill</span>
                <span className="text-red-400 font-bold text-xl">$5,000</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
                <span className="text-slate-300">Fair Market Price</span>
                <span className="text-cyan-400 font-bold text-xl">$2,000</span>
              </div>
              <div className="border-t border-slate-700 pt-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-slate-400">Total Savings</span>
                  <span className="text-green-400 font-bold text-2xl">$3,000</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">Our Fee (25%)</span>
                  <span className="text-slate-400">$750</span>
                </div>
                <div className="flex justify-between items-center mt-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                  <span className="text-green-400 font-medium">You Keep (75%)</span>
                  <span className="text-green-400 font-bold text-xl">$2,250</span>
                </div>
              </div>
            </div>

            <p className="text-center text-slate-500 text-xs mt-4">
              If we can&apos;t reduce your bill, you pay nothing.
            </p>
          </div>
        </motion.div>

        {/* Data Source */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="p-6 rounded-2xl border border-cyan-500/30 bg-cyan-500/5 mb-12"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center flex-shrink-0">
              <Shield className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white mb-2">Our Legal Foundation</h2>
              <p className="text-slate-400 mb-4">
                We leverage the CMS Hospital Price Transparency Rule (effective January 2021) which requires
                hospitals to publish their prices. When hospitals charge significantly more than their own
                published prices, we cite this in our demand letters along with relevant provisions of the
                No Surprises Act and Fair Debt Collection Practices Act.
              </p>
              <a
                href="https://www.cms.gov/hospital-price-transparency"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition"
              >
                Learn more about CMS price transparency
                <ArrowRight size={16} />
              </a>
            </div>
          </div>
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
              href="/"
              className="text-cyan-400 hover:text-cyan-300 transition"
            >
              Or search fair prices first →
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
