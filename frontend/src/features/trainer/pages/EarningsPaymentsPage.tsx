import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { trainerService, TrainerPayout } from '../../../services/trainerService';
import {
  DollarSign,
  TrendingUp,
  Download,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  FileText,
  X,
  Building2,
  RefreshCw,
  Percent,
  Wallet,
  ArrowDownToLine,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const EarningsPaymentsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [payouts, setPayouts] = useState<TrainerPayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending' | 'processing'>('all');

  // Request Payout Modal State
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [payoutMethod, setPayoutMethod] = useState<'Bank Direct Deposit' | 'Stripe Express' | 'PayPal'>('Bank Direct Deposit');
  const [accountNumber, setAccountNumber] = useState('');
  const [routingNumber, setRoutingNumber] = useState('');
  const [memo, setMemo] = useState('');
  const [submittingPayout, setSubmittingPayout] = useState(false);

  // Invoice Detail Modal State
  const [selectedInvoice, setSelectedInvoice] = useState<TrainerPayout | null>(null);

  const trainerId = user?.id || user?._id || '';

  const loadEarnings = useCallback(() => {
    trainerService
      .getEarnings({ trainerId })
      .then((data) => setPayouts(data || []))
      .catch(() => setError('Unable to load payment records. Please try again.'))
      .finally(() => setLoading(false));
  }, [trainerId]);

  useEffect(() => {
    loadEarnings();
  }, [loadEarnings]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Financial calculations
  const metrics = useMemo(() => {
    let grossTotal = 0;
    let feeTotal = 0;
    let netTotal = 0;
    let availableTotal = 0;
    let pendingTotal = 0;

    payouts.forEach((p) => {
      const meta = (p.metadata || {}) as NonNullable<TrainerPayout['metadata']>;
      const gross = Number(meta.grossAmount ?? p.amount ?? 0);
      const fee = Number(meta.platformFee ?? 0);
      const net = Number(meta.netAmount ?? (gross - fee));

      grossTotal += gross;
      feeTotal += fee;
      netTotal += net;

      if (p.status === 'paid') {
        availableTotal += net;
      } else if (p.status === 'pending' || p.status === 'processing') {
        pendingTotal += net;
      }
    });

    return {
      grossTotal,
      feeTotal,
      netTotal,
      availableTotal,
      pendingTotal,
    };
  }, [payouts]);

  // Monthly revenue is derived only from persisted payment records.
  const chartData = useMemo(() => {
    const monthsMap: Record<string, { month: string; timestamp: number; Gross: number; Net: number }> = {};

    payouts.forEach((p) => {
      const meta = (p.metadata || {}) as NonNullable<TrainerPayout['metadata']>;
      const gross = Number(meta.grossAmount ?? p.amount ?? 0);
      const net = Number(meta.netAmount ?? (gross - Number(meta.platformFee ?? 0)));
      const dateStr = meta.date || p.createdAt;
      if (dateStr) {
        const date = new Date(dateStr);
        if (Number.isNaN(date.getTime())) return;
        const month = date.toLocaleString('en-US', { month: 'short' });
        const key = `${date.getFullYear()}-${date.getMonth()}`;
        if (!monthsMap[key]) monthsMap[key] = { month, timestamp: date.getTime(), Gross: 0, Net: 0 };
        monthsMap[key].Gross += gross;
        monthsMap[key].Net += net;
      }
    });

    return Object.values(monthsMap).sort((a, b) => a.timestamp - b.timestamp).map(({ month, Gross, Net }) => ({
      month,
      Gross,
      Net,
    }));
  }, [payouts]);

  // Filtered List
  const filteredPayouts = useMemo(() => {
    return payouts.filter((p) => {
      const meta = (p.metadata || {}) as NonNullable<TrainerPayout['metadata']>;
      const search = searchQuery.toLowerCase();
      const matchesSearch =
        (p.name || '').toLowerCase().includes(search) ||
        (meta.clientName || '').toLowerCase().includes(search) ||
        (meta.sessionType || '').toLowerCase().includes(search) ||
        (meta.invoiceId || p._id || '').toLowerCase().includes(search);

      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [payouts, searchQuery, statusFilter]);

  // Request Payout Action
  const handleOpenRequestModal = () => {
    setWithdrawAmount(metrics.availableTotal > 0 ? (metrics.availableTotal * 0.8).toFixed(2) : '50.00');
    setIsRequestModalOpen(true);
  };

  const handleConfirmPayoutRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(withdrawAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setToast({ type: 'error', message: 'Please enter a valid payout amount.' });
      return;
    }
    if (amountNum > metrics.availableTotal) {
      setToast({ type: 'error', message: 'Amount exceeds your settled available balance.' });
      return;
    }
    if (!accountNumber.trim() || !routingNumber.trim()) {
      setToast({ type: 'error', message: 'Please enter the destination account and routing numbers.' });
      return;
    }

    setSubmittingPayout(true);
    try {
      const newPayout = await trainerService.recordPayout({
        name: `Trainer Withdrawal Transfer - ${payoutMethod}`,
        title: `Payout Request to ${payoutMethod}`,
        description: memo || `Scheduled direct payout via ${payoutMethod}`,
        amount: amountNum,
        trainerId,
        status: 'pending',
        metadata: {
          sessionType: 'Balance Withdrawal',
          clientName: user?.fullName || user?.name || '',
          grossAmount: amountNum,
          platformFee: 0,
          netAmount: amountNum,
          date: new Date().toISOString(),
          paymentMethod: payoutMethod,
          accountNumber: accountNumber.trim(),
          routingNumber: routingNumber.trim(),
          invoiceId: `WD-${Date.now()}`,
          memo: memo || '',
        },
      });

      if (newPayout) {
        setPayouts((prev) => [newPayout, ...prev]);
      }
      setIsRequestModalOpen(false);
      setToast({ type: 'success', message: `Withdrawal request of $${amountNum.toFixed(2)} submitted successfully!` });
      setMemo('');
    } catch {
      setToast({ type: 'error', message: 'Failed to submit withdrawal request. Please retry.' });
    } finally {
      setSubmittingPayout(false);
    }
  };

  // Export handlers
  const handleExportCSV = () => {
    if (payouts.length === 0) {
      setToast({ type: 'error', message: 'No payout records to export.' });
      return;
    }

    const csvData = payouts.map((p) => {
      const meta = (p.metadata || {}) as NonNullable<TrainerPayout['metadata']>;
      const gross = Number(meta.grossAmount ?? p.amount ?? 0);
      const fee = Number(meta.platformFee ?? 0);
      const net = Number(meta.netAmount ?? (gross - fee));

      return {
        Invoice_ID: meta.invoiceId || p._id,
        Date: meta.date ? new Date(meta.date).toLocaleDateString() : 'N/A',
        Client: meta.clientName || '',
        Description: p.name || p.title || '',
        Gross_USD: `$${gross.toFixed(2)}`,
        Platform_Fee_USD: `$${fee.toFixed(2)}`,
        Net_Earnings_USD: `$${net.toFixed(2)}`,
        Status: p.status.toUpperCase(),
        Payment_Method: meta.paymentMethod || '',
      };
    });

    trainerService.exportToCSV(`Trainer_Earnings_Ledger_${new Date().toISOString().slice(0, 10)}`, csvData);
    setToast({ type: 'success', message: 'Earnings CSV exported successfully!' });
  };

  const handleExportPDF = () => {
    const sections = [
      {
        title: 'Earnings Summary',
        lines: [
          `Total Gross Revenue: $${metrics.grossTotal.toFixed(2)}`,
          `Recorded Platform Fees: $${metrics.feeTotal.toFixed(2)}`,
          `Net Cleared Earnings: $${metrics.netTotal.toFixed(2)}`,
          `Pending / In-Transit Balance: $${metrics.pendingTotal.toFixed(2)}`,
          `Available for Withdrawal: $${metrics.availableTotal.toFixed(2)}`,
        ],
      },
      {
        title: 'Recent Transactions & Payouts',
        lines: payouts.slice(0, 10).map((p) => {
          const meta = (p.metadata || {}) as NonNullable<TrainerPayout['metadata']>;
          const gross = Number(meta.grossAmount ?? p.amount ?? 0);
          const net = Number(meta.netAmount ?? (gross - Number(meta.platformFee ?? 0)));
          return `${meta.invoiceId || p._id.slice(-6)} | ${meta.clientName || 'â€”'} | ${meta.sessionType || 'â€”'} | Gross: $${gross} | Net: $${net.toFixed(2)} | Status: ${p.status.toUpperCase()}`;
        }),
      },
    ];

    trainerService.exportToPDF('Trainer Earnings & Payout Report', sections);
    setToast({ type: 'success', message: 'Earnings PDF report generated successfully!' });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl border text-sm font-semibold transition-all ${
            toast.type === 'success'
              ? 'bg-[#159B65] text-white border-[#DDE7E2]'
              : 'bg-[#26332D] text-white border-[#DDE7E2]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]">
              Finance & Payouts
            </span>
            <span className="text-xs text-[#4A5B53] font-medium">Standard 15% Platform Commission</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] tracking-tight">
            Earnings & Payments
          </h1>
          <p className="text-sm text-[#4A5B53] mt-1 max-w-2xl">
            Track client session payments, automated platform service fees, cleared net balances, and withdraw earnings directly to your verified bank account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={loadEarnings}
            disabled={loading}
            className="p-2.5 rounded-xl border border-[#DDE7E2] text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-xs font-semibold text-[#26332D] hover:bg-[#F4F8F6] transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-[#159B65]" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-xs font-semibold text-[#26332D] hover:bg-[#F4F8F6] transition-colors shadow-sm"
          >
            <FileText className="w-4 h-4 text-[#159B65]" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={handleOpenRequestModal}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-all shadow-md shadow-[#159B65]/20"
          >
            <ArrowDownToLine className="w-4 h-4" />
            <span>Request Payout</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Gross Revenue */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4A5B53]">Total Gross Revenue</span>
            <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <DollarSign className="w-5 h-5 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#26332D] tracking-tight">
              ${metrics.grossTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-[#159B65] font-semibold">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Total billed across all consultations</span>
          </div>
        </div>

        {/* Platform Fees */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4A5B53]">Platform Fee (15%)</span>
            <div className="w-10 h-10 rounded-xl bg-[#F4F8F6] text-[#26332D] flex items-center justify-center">
              <Percent className="w-5 h-5 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#26332D] tracking-tight">
              ${metrics.feeTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <p className="mt-2 text-xs text-[#4A5B53]">
            Covers payment processing, video infrastructure & hosting
          </p>
        </div>

        {/* Net Cleared Earnings */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4A5B53]">Net Cleared Payout</span>
            <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#159B65] tracking-tight">
              ${metrics.availableTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <p className="mt-2 text-xs text-[#4A5B53]">
            Cleared balance ready for automatic withdrawal
          </p>
        </div>

        {/* In-Transit / Pending */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4A5B53]">Pending / Escrow</span>
            <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <Clock className="w-5 h-5 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#159B65] tracking-tight">
              ${metrics.pendingTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <p className="mt-2 text-xs text-[#4A5B53]">
            Funds held pending upcoming session completion
          </p>
        </div>
      </div>

      {/* Analytics Chart & Payout Method Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Performance Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#26332D]">Revenue Growth Trend</h3>
              <p className="text-xs text-[#4A5B53]">Gross billings vs Net trainer receipts over time</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#159B65]" />
                <span className="text-[#26332D]">Net Earnings</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#DDE7E2]" />
                <span className="text-[#4A5B53]">Gross</span>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E2" />
                <XAxis dataKey="month" stroke="#4A5B53" fontSize={11} tickLine={false} />
                <YAxis stroke="#4A5B53" fontSize={11} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  formatter={(val) => [`$${val}`, '']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    borderColor: '#DDE7E2',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                />
                <Bar dataKey="Gross" fill="#DDE7E2" radius={[6, 6, 0, 0]} barSize={20} />
                <Bar dataKey="Net" fill="#159B65" radius={[6, 6, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payout Channel & Bank Status */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#4A5B53]">Verified Payout Channel</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]">
                Connected
              </span>
            </div>

            <div className="mt-4 p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-sm">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#26332D]">JPMorgan Chase Bank, N.A.</p>
                <p className="text-xs text-[#4A5B53] font-mono mt-0.5">Checking â€¢â€¢â€¢â€¢ 4421</p>
                <span className="inline-block mt-1 text-[10px] font-semibold text-[#159B65]">
                  Automated Bi-Weekly Transfers
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <div className="flex justify-between text-xs text-[#4A5B53]">
                <span>Transfer Cadence:</span>
                <span className="font-semibold text-[#26332D]">Every 1st & 15th</span>
              </div>
              <div className="flex justify-between text-xs text-[#4A5B53]">
                <span>Processing Time:</span>
                <span className="font-semibold text-[#26332D]">1-2 Business Days</span>
              </div>
              <div className="flex justify-between text-xs text-[#4A5B53]">
                <span>Currency:</span>
                <span className="font-semibold text-[#26332D]">USD ($)</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#DDE7E2]">
            <button
              onClick={handleOpenRequestModal}
              className="w-full py-2.5 rounded-xl bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2] text-xs font-bold hover:bg-[#EBF7F1] transition-colors flex items-center justify-center gap-1.5"
            >
              <Wallet className="w-4 h-4" />
              <span>Instant Payout ($1.50 Fee)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Transactions & Ledgers Section */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden">
        {/* Table Filter Controls */}
        <div className="p-5 sm:p-6 border-b border-[#DDE7E2] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-1 items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by client, invoice ID, or session..."
                className="w-full pl-10 pr-4 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2]">
            {(['all', 'paid', 'pending', 'processing'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                  statusFilter === st
                    ? 'bg-white text-[#159B65] shadow-xs'
                    : 'text-[#4A5B53] hover:text-[#26332D]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Table / List */}
        {loading ? (
          <div className="p-12 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto" />
            <p className="text-xs font-semibold text-[#4A5B53]">Loading financial ledger records...</p>
          </div>
        ) : filteredPayouts.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[#F4F8F6] text-[#4A5B53] flex items-center justify-center mx-auto">
              <DollarSign className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-[#26332D]">No Payment Records Found</h4>
            <p className="text-xs text-[#4A5B53] max-w-sm mx-auto">
              There are no payout records matching your search or filter. Once appointments are held or payouts requested, transactions will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDE7E2] bg-[#F4F8F6]/70 text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
                  <th className="py-3.5 px-6">Invoice & Service</th>
                  <th className="py-3.5 px-6">Client</th>
                  <th className="py-3.5 px-6">Date</th>
                  <th className="py-3.5 px-6 text-right">Gross</th>
                  <th className="py-3.5 px-6 text-right">Fee (15%)</th>
                  <th className="py-3.5 px-6 text-right">Net Payout</th>
                  <th className="py-3.5 px-6 text-center">Status</th>
                  <th className="py-3.5 px-6 text-center">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2] text-xs">
                {filteredPayouts.map((p) => {
                  const meta = (p.metadata || {}) as NonNullable<TrainerPayout['metadata']>;
                  const gross = Number(meta.grossAmount ?? p.amount ?? 0);
                  const fee = Number(meta.platformFee ?? 0);
                  const net = Number(meta.netAmount ?? (gross - fee));
                  const invoiceId = meta.invoiceId || p._id.slice(-8).toUpperCase();
                  const dateStr = meta.date || p.createdAt ? new Date(meta.date || p.createdAt!).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent';

                  return (
                    <tr key={p._id} className="hover:bg-[#F4F8F6]/50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-bold text-[#26332D]">{p.name || p.title || 'Consultation Session'}</div>
                        <div className="text-[11px] text-[#4A5B53] font-mono mt-0.5">#{invoiceId}</div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-semibold text-[#26332D]">{meta.clientName || 'â€”'}</div>
                        <div className="text-[11px] text-[#4A5B53]">{meta.sessionType || 'â€”'}</div>
                      </td>
                      <td className="py-4 px-6 text-[#4A5B53] font-medium">{dateStr}</td>
                      <td className="py-4 px-6 text-right font-semibold text-[#26332D]">
                        ${gross.toFixed(2)}
                      </td>
                      <td className="py-4 px-6 text-right text-[#4A5B53]">
                        -${fee.toFixed(2)}
                      </td>
                      <td className="py-4 px-6 text-right font-bold text-[#159B65]">
                        ${net.toFixed(2)}
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold capitalize ${
                            p.status === 'paid'
                              ? 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                              : p.status === 'pending'
                              ? 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                              : 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                          }`}
                        >
                          {p.status === 'paid' && <CheckCircle2 className="w-3 h-3" />}
                          {p.status === 'pending' && <Clock className="w-3 h-3" />}
                          {p.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <button
                          onClick={() => setSelectedInvoice(p)}
                          className="p-1.5 rounded-lg text-[#159B65] hover:bg-[#EBF7F1] transition-colors"
                          title="View Invoice Details"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Request Payout Modal */}
      {isRequestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#DDE7E2] shadow-2xl p-6 sm:p-7 space-y-5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                  <ArrowDownToLine className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-[#26332D]">Request Payout Transfer</h3>
              </div>
              <button
                onClick={() => setIsRequestModalOpen(false)}
                className="p-1 rounded-lg text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayoutRequest} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#EBF7F1]/70 border border-[#DDE7E2]/80 flex justify-between items-center text-xs">
                <span className="text-[#4A5B53] font-medium">Available Cleared Balance:</span>
                <span className="text-base font-extrabold text-[#159B65]">
                  ${metrics.availableTotal.toFixed(2)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                  Transfer Amount ($ USD)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#4A5B53]">
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="10"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    required
                    placeholder="0.00"
                    className="w-full pl-8 pr-4 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-sm font-bold text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                  />
                </div>
                <p className="text-[11px] text-[#4A5B53] mt-1">Minimum payout transfer is $10.00</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                  Payout Method
                </label>
                <select
                  value={payoutMethod}
                  onChange={(e) => setPayoutMethod(e.target.value as 'Bank Direct Deposit' | 'Stripe Express' | 'PayPal')}
                  className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-semibold text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                >
                  <option value="Bank Direct Deposit">Bank Direct Deposit (ACH)</option>
                  <option value="Stripe Express">Stripe Express Instant Payout</option>
                  <option value="PayPal">PayPal Business Account</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">
                    Destination Account
                  </label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-mono text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">
                    Routing Number
                  </label>
                  <input
                    type="text"
                    value={routingNumber}
                    onChange={(e) => setRoutingNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-mono text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                  Transfer Note / Memo (Optional)
                </label>
                <input
                  type="text"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="e.g. Bi-weekly coaching earnings withdrawal"
                  className="w-full px-3.5 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#DDE7E2]">
                <button
                  type="button"
                  onClick={() => setIsRequestModalOpen(false)}
                  disabled={submittingPayout}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4A5B53] hover:bg-[#F4F8F6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPayout}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-all shadow-md shadow-[#159B65]/20 disabled:opacity-50"
                >
                  {submittingPayout ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowDownToLine className="w-4 h-4" />
                  )}
                  <span>{submittingPayout ? 'Processing...' : 'Confirm Withdrawal'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Detail Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-[#DDE7E2] shadow-2xl p-6 sm:p-7 space-y-5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#159B65]">Official Receipt</span>
                <h3 className="text-base font-bold text-[#26332D]">
                  Invoice #{selectedInvoice.metadata?.invoiceId || selectedInvoice._id.slice(-8).toUpperCase()}
                </h3>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="p-1 rounded-lg text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Receipt Summary Body */}
            <div className="p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-[#4A5B53]">Service Description:</span>
                <span className="font-bold text-[#26332D]">{selectedInvoice.name || selectedInvoice.title || 'Consultation Session'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4A5B53]">Client Name:</span>
                <span className="font-semibold text-[#26332D]">{selectedInvoice.metadata?.clientName || 'â€”'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4A5B53]">Transaction Date:</span>
                <span className="text-[#26332D]">
                  {selectedInvoice.metadata?.date ? new Date(selectedInvoice.metadata.date).toLocaleString() : 'Recent'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4A5B53]">Payment Method:</span>
                <span className="text-[#26332D]">{selectedInvoice.metadata?.paymentMethod || 'â€”'}</span>
              </div>
              <div className="pt-2 border-t border-[#DDE7E2] flex justify-between font-medium">
                <span className="text-[#4A5B53]">Gross Amount:</span>
                <span className="text-[#26332D]">${(selectedInvoice.metadata?.grossAmount || selectedInvoice.amount || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#4A5B53]">
                <span>Recorded Platform Fee:</span>
                <span>-${Number(selectedInvoice.metadata?.platformFee ?? 0).toFixed(2)}</span>
              </div>
              <div className="pt-2 border-t border-[#DDE7E2] flex justify-between text-sm font-extrabold text-[#159B65]">
                <span>Net Trainer Payout:</span>
                <span>${Number(selectedInvoice.metadata?.netAmount ?? (Number(selectedInvoice.metadata?.grossAmount ?? selectedInvoice.amount ?? 0) - Number(selectedInvoice.metadata?.platformFee ?? 0))).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#DDE7E2]">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                  selectedInvoice.status === 'paid'
                    ? 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                    : 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                }`}
              >
                Status: {selectedInvoice.status}
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const meta = (selectedInvoice.metadata || {}) as NonNullable<TrainerPayout['metadata']>;
                    const gross = Number(meta.grossAmount ?? selectedInvoice.amount ?? 0);
                    const net = Number(meta.netAmount ?? (gross - Number(meta.platformFee ?? 0)));
                    trainerService.exportToPDF(`Invoice_${meta.invoiceId || selectedInvoice._id.slice(-6)}`, [
                      {
                        title: 'Invoice Details',
                        lines: [
                          `Invoice: #${meta.invoiceId || selectedInvoice._id.slice(-8)}`,
                          `Service: ${selectedInvoice.name || 'Consultation'}`,
                          `Client: ${meta.clientName || 'â€”'}`,
                          `Gross Amount: $${gross.toFixed(2)}`,
                          `Platform Fee: $${Number(meta.platformFee ?? 0).toFixed(2)}`,
                          `Net Payout: $${net.toFixed(2)}`,
                          `Status: ${selectedInvoice.status.toUpperCase()}`,
                        ],
                      },
                    ]);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF Receipt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EarningsPaymentsPage;
