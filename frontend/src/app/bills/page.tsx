'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  FileText,
  Upload,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  ChevronRight,
  Trash2,
  Search,
  Filter,
  SortAsc,
  SortDesc,
  X,
  Calendar,
  DollarSign,
  TrendingDown,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getBills, deleteBill, getBillStats } from '@/lib/api';
import type { UploadedBill } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Header } from '@/components/common/Header';

type SortField = 'created_at' | 'total_billed' | 'provider_name';
type SortOrder = 'asc' | 'desc';
type StatusFilter = 'all' | 'pending' | 'processing' | 'completed' | 'failed';

export default function BillsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, token } = useAuth();
  const [bills, setBills] = useState<UploadedBill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filters and sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [showFilters, setShowFilters] = useState(false);

  // Stats
  const [stats, setStats] = useState<{
    total_potential_savings: number;
    total_issues_found: number;
  } | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    async function fetchData() {
      if (!token) return;

      try {
        const [billsData, statsData] = await Promise.all([
          getBills(token),
          getBillStats(token),
        ]);
        setBills(billsData.bills);
        setStats({
          total_potential_savings: statsData.total_potential_savings,
          total_issues_found: statsData.total_issues_found,
        });
      } catch (err) {
        setError('Failed to load bills');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    if (isAuthenticated && token) {
      fetchData();
    }
  }, [isAuthenticated, token]);

  // Filter and sort bills
  const filteredBills = useMemo(() => {
    let result = [...bills];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (bill) =>
          bill.provider_name?.toLowerCase().includes(query) ||
          bill.filename.toLowerCase().includes(query)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      result = result.filter((bill) => bill.analysis_status === statusFilter);
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case 'created_at':
          comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
        case 'total_billed':
          comparison = (a.total_billed || 0) - (b.total_billed || 0);
          break;
        case 'provider_name':
          comparison = (a.provider_name || a.filename).localeCompare(
            b.provider_name || b.filename
          );
          break;
      }

      return sortOrder === 'desc' ? -comparison : comparison;
    });

    return result;
  }, [bills, searchQuery, statusFilter, sortField, sortOrder]);

  const handleDelete = async (e: React.MouseEvent, billId: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (!token || !confirm('Are you sure you want to delete this bill?')) return;

    setDeletingId(billId);
    try {
      await deleteBill(token, billId);
      setBills((prev) => prev.filter((b) => b.id !== billId));
    } catch (err) {
      console.error('Failed to delete bill:', err);
    } finally {
      setDeletingId(null);
    }
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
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

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Analyzed';
      case 'processing':
        return 'Processing';
      case 'failed':
        return 'Failed';
      default:
        return 'Pending';
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const statusCounts = useMemo(() => {
    return {
      all: bills.length,
      pending: bills.filter((b) => b.analysis_status === 'pending').length,
      processing: bills.filter((b) => b.analysis_status === 'processing').length,
      completed: bills.filter((b) => b.analysis_status === 'completed').length,
      failed: bills.filter((b) => b.analysis_status === 'failed').length,
    };
  }, [bills]);

  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <Header />

      {/* Page Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Bill History</h1>
          <p className="text-slate-400 text-sm mt-1">
            {bills.length} bills uploaded
          </p>
        </div>
        <Link
          href="/bills/upload"
          className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-white font-medium rounded-lg transition-colors"
        >
          <Upload className="w-4 h-4" />
          Upload Bill
        </Link>
      </div>

        {/* Stats Banner */}
        {stats && stats.total_potential_savings > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-xl bg-gradient-to-r from-green-500/10 to-cyan-500/10 border border-green-500/20"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                <TrendingDown className="w-5 h-5 text-green-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-slate-400">Total Potential Savings</p>
                <p className="text-xl font-bold text-green-400">
                  {formatCurrency(stats.total_potential_savings)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-400">Issues Found</p>
                <p className="text-xl font-bold text-white">{stats.total_issues_found}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          <div className="flex gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                type="text"
                placeholder="Search by provider or filename..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Filter Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 rounded-lg border transition-colors',
                showFilters
                  ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-400'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
              )}
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
          </div>

          {/* Expanded Filters */}
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="glass rounded-xl p-4"
            >
              <div className="flex flex-wrap gap-4">
                {/* Status Filter */}
                <div>
                  <p className="text-xs text-slate-500 mb-2">Status</p>
                  <div className="flex gap-2">
                    {(['all', 'completed', 'processing', 'pending', 'failed'] as StatusFilter[]).map(
                      (status) => (
                        <button
                          key={status}
                          onClick={() => setStatusFilter(status)}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-sm transition-colors',
                            statusFilter === status
                              ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                              : 'bg-slate-700/50 text-slate-400 hover:text-white'
                          )}
                        >
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                          <span className="ml-1 text-xs opacity-60">
                            ({statusCounts[status]})
                          </span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Sort Options */}
                <div>
                  <p className="text-xs text-slate-500 mb-2">Sort By</p>
                  <div className="flex gap-2">
                    {[
                      { field: 'created_at' as SortField, label: 'Date', icon: Calendar },
                      { field: 'total_billed' as SortField, label: 'Amount', icon: DollarSign },
                      { field: 'provider_name' as SortField, label: 'Provider', icon: FileText },
                    ].map(({ field, label, icon: Icon }) => (
                      <button
                        key={field}
                        onClick={() => toggleSort(field)}
                        className={cn(
                          'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors',
                          sortField === field
                            ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                            : 'bg-slate-700/50 text-slate-400 hover:text-white'
                        )}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                        {sortField === field &&
                          (sortOrder === 'desc' ? (
                            <SortDesc className="w-3.5 h-3.5" />
                          ) : (
                            <SortAsc className="w-3.5 h-3.5" />
                          ))}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
          </div>
        ) : error ? (
          <div className="glass rounded-xl p-8 text-center">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <p className="text-red-400">{error}</p>
          </div>
        ) : bills.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass rounded-xl p-12 text-center"
          >
            <FileText className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">No bills yet</h2>
            <p className="text-slate-400 mb-6">
              Upload your first medical bill to get started with analysis
            </p>
            <Link
              href="/bills/upload"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-medium rounded-lg transition-all"
            >
              <Upload className="w-5 h-5" />
              Upload Your First Bill
            </Link>
          </motion.div>
        ) : filteredBills.length === 0 ? (
          <div className="glass rounded-xl p-8 text-center">
            <Search className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-white mb-2">No matching bills</h2>
            <p className="text-slate-400 mb-4">
              Try adjusting your search or filters
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="text-cyan-400 hover:text-cyan-300"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-3"
          >
            {/* Results count */}
            <p className="text-sm text-slate-500 mb-4">
              Showing {filteredBills.length} of {bills.length} bills
            </p>

            {filteredBills.map((bill, index) => (
              <motion.div
                key={bill.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <Link href={`/bills/${bill.id}`}>
                  <div className="glass rounded-xl p-4 hover:border-cyan-500/30 transition-all group">
                    <div className="flex items-center gap-4">
                      {/* File icon */}
                      <div className="w-12 h-12 rounded-lg bg-slate-700/50 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-6 h-6 text-slate-400" />
                      </div>

                      {/* Bill info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-white truncate group-hover:text-cyan-400 transition-colors">
                            {bill.provider_name || bill.filename}
                          </h3>
                          {bill.provider_name && (
                            <span className="text-xs text-slate-500 truncate">
                              ({bill.filename})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-slate-400">
                          <span>{formatDate(bill.created_at)}</span>
                          {bill.service_date && (
                            <span>Service: {formatDate(bill.service_date)}</span>
                          )}
                        </div>
                      </div>

                      {/* Amount */}
                      <div className="text-right flex-shrink-0">
                        {bill.total_billed && (
                          <p className="font-semibold text-white">
                            {formatCurrency(bill.total_billed)}
                          </p>
                        )}
                        {bill.patient_responsibility && (
                          <p className="text-sm text-slate-400">
                            You owe: {formatCurrency(bill.patient_responsibility)}
                          </p>
                        )}
                      </div>

                      {/* Status */}
                      <div
                        className={cn(
                          'flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm',
                          bill.analysis_status === 'completed' && 'bg-green-500/10',
                          bill.analysis_status === 'processing' && 'bg-cyan-500/10',
                          bill.analysis_status === 'failed' && 'bg-red-500/10',
                          bill.analysis_status === 'pending' && 'bg-slate-700/50'
                        )}
                      >
                        {getStatusIcon(bill.analysis_status)}
                        <span
                          className={cn(
                            bill.analysis_status === 'completed' && 'text-green-400',
                            bill.analysis_status === 'processing' && 'text-cyan-400',
                            bill.analysis_status === 'failed' && 'text-red-400',
                            bill.analysis_status === 'pending' && 'text-slate-400'
                          )}
                        >
                          {getStatusLabel(bill.analysis_status)}
                        </span>
                      </div>

                      {/* Actions */}
                      <button
                        onClick={(e) => handleDelete(e, bill.id)}
                        disabled={deletingId === bill.id}
                        className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      >
                        {deletingId === bill.id ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Trash2 className="w-5 h-5" />
                        )}
                      </button>

                      <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-cyan-400 transition-colors" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
    </div>
  );
}
