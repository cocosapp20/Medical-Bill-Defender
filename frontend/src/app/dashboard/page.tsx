'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Upload,
  FileText,
  TrendingDown,
  Search,
  Plus,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  ChevronRight,
  AlertTriangle,
  DollarSign,
  Mail,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getBills, getBillStats } from '@/lib/api';
import type { UploadedBill } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Header } from '@/components/common/Header';

interface DashboardStats {
  bills_analyzed: number;
  completed_analyses: number;
  total_potential_savings: number;
  total_issues_found: number;
  disputes_sent: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, token } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentBills, setRecentBills] = useState<UploadedBill[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingBills, setLoadingBills] = useState(true);

  useEffect(() => {
    if (!isAuthenticated && !isLoading) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  // Fetch stats and recent bills
  useEffect(() => {
    async function fetchData() {
      if (!token) return;

      // Fetch stats
      try {
        const statsData = await getBillStats(token);
        setStats(statsData);
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        setLoadingStats(false);
      }

      // Fetch recent bills
      try {
        const billsData = await getBills(token, { page: 1, page_size: 5 });
        setRecentBills(billsData.bills);
      } catch (err) {
        console.error('Failed to fetch bills:', err);
      } finally {
        setLoadingBills(false);
      }
    }

    if (isAuthenticated && token) {
      fetchData();
    }
  }, [isAuthenticated, token]);


  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'processing':
        return <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-slate-500" />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <Header />

      {/* Main Content */}
      <main>
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-white mb-2">Your Dashboard</h1>
          <p className="text-slate-400">Upload bills, track analysis, and find savings.</p>
        </motion.div>

        {/* Stats Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid md:grid-cols-4 gap-4 mb-8"
        >
          <div className="glass rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-slate-400 text-sm">Bills Analyzed</span>
              <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-400" />
              </div>
            </div>
            {loadingStats ? (
              <div className="h-9 bg-slate-700/50 rounded animate-pulse" />
            ) : (
              <p className="text-3xl font-bold text-white">{stats?.bills_analyzed || 0}</p>
            )}
            <p className="text-xs text-slate-500 mt-1">
              {stats?.completed_analyses || 0} completed
            </p>
          </div>

          <div className="glass rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-slate-400 text-sm">Issues Found</span>
              <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-yellow-400" />
              </div>
            </div>
            {loadingStats ? (
              <div className="h-9 bg-slate-700/50 rounded animate-pulse" />
            ) : (
              <p className="text-3xl font-bold text-white">{stats?.total_issues_found || 0}</p>
            )}
            <p className="text-xs text-slate-500 mt-1">overcharges & errors</p>
          </div>

          <div className="glass rounded-xl p-5 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent" />
            <div className="relative">
              <div className="flex items-center justify-between mb-3">
                <span className="text-slate-400 text-sm">Potential Savings</span>
                <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-green-400" />
                </div>
              </div>
              {loadingStats ? (
                <div className="h-9 bg-slate-700/50 rounded animate-pulse" />
              ) : (
                <p className="text-3xl font-bold text-green-400">
                  {formatCurrency(stats?.total_potential_savings || 0)}
                </p>
              )}
              <p className="text-xs text-green-400/70 mt-1">ready to dispute</p>
            </div>
          </div>

          <div className="glass rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-slate-400 text-sm">Disputes Sent</span>
              <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                <Mail className="w-5 h-5 text-purple-400" />
              </div>
            </div>
            {loadingStats ? (
              <div className="h-9 bg-slate-700/50 rounded animate-pulse" />
            ) : (
              <p className="text-3xl font-bold text-white">{stats?.disputes_sent || 0}</p>
            )}
            <p className="text-xs text-slate-500 mt-1">letters generated</p>
          </div>
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid md:grid-cols-3 gap-4 mb-8"
        >
          <Link
            href="/bills/upload"
            className="glass rounded-xl p-5 hover:border-cyan-500/50 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Upload className="w-6 h-6 text-cyan-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white group-hover:text-cyan-400 transition-colors">
                  Upload Bill
                </h3>
                <p className="text-sm text-slate-400">Analyze a new medical bill</p>
              </div>
            </div>
          </Link>

          <Link
            href="/search"
            className="glass rounded-xl p-5 hover:border-purple-500/50 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Search className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white group-hover:text-purple-400 transition-colors">
                  Compare Prices
                </h3>
                <p className="text-sm text-slate-400">Search hospital pricing</p>
              </div>
            </div>
          </Link>

          <Link
            href="/bills"
            className="glass rounded-xl p-5 hover:border-blue-500/50 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500/20 to-indigo-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <BarChart3 className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white group-hover:text-blue-400 transition-colors">
                  Bill History
                </h3>
                <p className="text-sm text-slate-400">View all analyzed bills</p>
              </div>
            </div>
          </Link>
        </motion.div>

        {/* Recent Bills Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass rounded-xl overflow-hidden"
        >
          <div className="flex items-center justify-between p-5 border-b border-slate-700/50">
            <h2 className="text-lg font-semibold text-white">Recent Bills</h2>
            <Link
              href="/bills/upload"
              className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Upload New
            </Link>
          </div>

          {loadingBills ? (
            <div className="p-8 flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-cyan-500 animate-spin" />
            </div>
          ) : recentBills.length === 0 ? (
            <div className="text-center py-12 px-6">
              <Clock className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">No bills yet</h3>
              <p className="text-slate-400 mb-6">
                Upload your first medical bill to get started
              </p>
              <Link
                href="/bills/upload"
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600
                         hover:from-cyan-400 hover:to-blue-500 text-white font-medium rounded-lg transition-all"
              >
                <Upload className="w-5 h-5" />
                Upload Bill
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-700/50">
              {recentBills.map((bill) => (
                <Link
                  key={bill.id}
                  href={`/bills/${bill.id}`}
                  className="flex items-center gap-4 p-4 hover:bg-slate-800/30 transition-colors group"
                >
                  <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5 text-slate-400" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate group-hover:text-cyan-400 transition-colors">
                      {bill.provider_name || bill.filename}
                    </p>
                    <p className="text-sm text-slate-500">{formatDate(bill.created_at)}</p>
                  </div>

                  {bill.total_billed && (
                    <p className="text-sm font-medium text-white">
                      {formatCurrency(bill.total_billed)}
                    </p>
                  )}

                  <div
                    className={cn(
                      'flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium',
                      bill.analysis_status === 'completed' && 'bg-green-500/10 text-green-400',
                      bill.analysis_status === 'processing' && 'bg-cyan-500/10 text-cyan-400',
                      bill.analysis_status === 'failed' && 'bg-red-500/10 text-red-400',
                      bill.analysis_status === 'pending' && 'bg-slate-700/50 text-slate-400'
                    )}
                  >
                    {getStatusIcon(bill.analysis_status)}
                    <span className="capitalize">{bill.analysis_status}</span>
                  </div>

                  <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-cyan-400 transition-colors" />
                </Link>
              ))}

              {recentBills.length > 0 && (
                <Link
                  href="/bills"
                  className="flex items-center justify-center gap-2 p-4 text-sm text-slate-400 hover:text-cyan-400 hover:bg-slate-800/30 transition-colors"
                >
                  View all bills
                  <ChevronRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          )}
        </motion.div>

        {/* Savings Summary (if there are savings) */}
        {stats && stats.total_potential_savings > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-8 glass rounded-xl p-6 bg-gradient-to-r from-green-500/5 to-cyan-500/5 border-green-500/20"
          >
            <div className="flex flex-col lg:flex-row lg:items-center gap-6">
              <div className="flex items-center gap-4 flex-1">
                <div className="w-14 h-14 rounded-xl bg-green-500/20 flex items-center justify-center flex-shrink-0">
                  <TrendingDown className="w-7 h-7 text-green-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    Ready to Recover Your Money
                  </h3>
                  <p className="text-sm text-slate-400 mt-1">
                    We found {stats.total_issues_found} issues. Let us fight for your refund.
                  </p>
                </div>
              </div>

              {/* Fee Breakdown */}
              <div className="flex items-center gap-4 lg:gap-6 text-center">
                <div>
                  <p className="text-2xl font-bold text-green-400">{formatCurrency(stats.total_potential_savings)}</p>
                  <p className="text-xs text-slate-500">Total Savings</p>
                </div>
                <div className="text-slate-600">=</div>
                <div>
                  <p className="text-2xl font-bold text-white">{formatCurrency(stats.total_potential_savings * 0.75)}</p>
                  <p className="text-xs text-slate-500">You Keep (75%)</p>
                </div>
                <div className="text-slate-600">+</div>
                <div>
                  <p className="text-lg font-semibold text-slate-400">{formatCurrency(stats.total_potential_savings * 0.25)}</p>
                  <p className="text-xs text-slate-500">Our Fee (25%)</p>
                </div>
              </div>

              <Link
                href="/bills"
                className="px-5 py-2.5 bg-green-500 hover:bg-green-400 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 flex-shrink-0"
              >
                Start Recovery
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <p className="text-xs text-slate-500 text-center mt-4">
              No win, no fee. You only pay if we successfully reduce your bills.
            </p>
          </motion.div>
        )}
      </main>
    </div>
  );
}
