'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { CheckCircle, Shield, DollarSign, Upload } from 'lucide-react';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { useAuth } from '@/hooks/useAuth';
import { Header } from '@/components/common/Header';

export default function RegisterPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, isLoading, router]);

  const handleQuickSearch = (term: string) => {
    router.push(`/search?procedure=${encodeURIComponent(term)}&zip=94102`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (isAuthenticated) {
    return null;
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <Header />

      {/* Main Content - Two Column Layout */}
      <main className="mt-8 grid lg:grid-cols-2 gap-12 items-center">
        {/* Left Side - Value Proposition */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-sm font-medium mb-4">
            <CheckCircle className="w-4 h-4" />
            No Win, No Fee
          </div>

          <h1 className="text-4xl font-bold text-white mb-4">
            Start Fighting Your Medical Bills
          </h1>

          <p className="text-slate-400 mb-8">
            Create your free account to upload bills, track your savings, and let us fight to reduce your medical expenses.
          </p>

          {/* Benefits */}
          <div className="space-y-4 mb-8">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center flex-shrink-0">
                <Upload className="w-4 h-4 text-cyan-400" />
              </div>
              <div>
                <p className="text-white font-medium">Upload Any Medical Bill</p>
                <p className="text-slate-500 text-sm">PDF, images, or photos from your phone</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center flex-shrink-0">
                <Shield className="w-4 h-4 text-purple-400" />
              </div>
              <div>
                <p className="text-white font-medium">We Generate Demand Letters</p>
                <p className="text-slate-500 text-sm">Legally-cited letters referencing federal codes</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center flex-shrink-0">
                <DollarSign className="w-4 h-4 text-green-400" />
              </div>
              <div>
                <p className="text-white font-medium">You Keep 75% of Savings</p>
                <p className="text-slate-500 text-sm">$0 upfront. Pay only if we reduce your bill.</p>
              </div>
            </div>
          </div>

          {/* Quick Search */}
          <div className="pt-6 border-t border-slate-800">
            <p className="text-slate-500 text-sm mb-3">Or search fair prices without signing up:</p>
            <div className="flex flex-wrap gap-2">
              {['Knee Replacement', 'Colonoscopy', 'MRI', 'C-Section'].map((term) => (
                <button
                  key={term}
                  className="px-3 py-1.5 rounded-full bg-slate-800/50 text-slate-400 hover:text-white hover:bg-slate-700/50 transition text-sm"
                  onClick={() => handleQuickSearch(term)}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Right Side - Register Form */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <RegisterForm />
        </motion.div>
      </main>
    </div>
  );
}
