import React, { useState, useEffect, useCallback } from 'react';
import { adminService, AdminRevenueAnalytics } from '../../../services/adminService';
import {
  TrendingUp,
  DollarSign,
  CreditCard,
  FileDown,
  RefreshCw,
  ArrowUpRight,
  BarChart3,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const CHANNEL_COLORS = ['#159B65', '#26332D', '#4A5B53'];

export const RevenueAnalyticsPage: React.FC = () => {
  const [analytics, setAnalytics] = useState<AdminRevenueAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<'30d' | '90d' | '1y'>('30d');

  const fetchAnalytics = (period: '30d' | '90d' | '1y') =>
    adminService.getRevenueAnalytics(period);

  const loadData = useCallback(async (period: '30d' | '90d' | '1y') => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getRevenueAnalytics(period);
      setAnalytics(data);
    } catch {
      setError('Failed to retrieve live revenue analytics from MongoDB.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAnalytics(timeframe)
      .then((data) => {
        if (active) {
          setAnalytics(data);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError('Failed to retrieve live revenue analytics from MongoDB.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [timeframe]);

  const grossVolume = analytics?.grossVolume ?? 0;
  const mrr = analytics?.mrr ?? 0;
  const arr = analytics?.arr ?? 0;
  const avgArpu = analytics?.avgArpu ?? 0;
  const timeline = analytics?.timeline || [];
  const channelBreakdown = (analytics?.channelBreakdown || []).map((c, idx) => ({
    ...c,
    color: CHANNEL_COLORS[idx % CHANNEL_COLORS.length],
  }));
  const statusBreakdown = analytics?.statusBreakdown;

  const formatMoney = (val: number) =>
    `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const handleExportPDF = () => {
    if (!analytics) return;
    adminService.exportToPDF(`Platform Revenue Statement (${timeframe.toUpperCase()})`, [
      {
        title: 'Executive Financial Summary',
        lines: [
          `Selected Timeframe: ${timeframe.toUpperCase()} (${new Date(analytics.startDate).toLocaleDateString()} – ${new Date(analytics.endDate).toLocaleDateString()})`,
          `Total Settled Platform Volume: ${formatMoney(grossVolume)}`,
          `Estimated Monthly Recurring Revenue (MRR): ${formatMoney(mrr)}`,
          `Annualized Run Rate (ARR): ${formatMoney(arr)}`,
          `Average Revenue Per Account (ARPU): ${formatMoney(avgArpu)}`,
          `Active Recurring Subscriptions: ${analytics.activeSubscriptionsCount} (Excluded cancelled/past-due: ${analytics.excludedSubscriptionsCount})`,
        ],
      },
      {
        title: 'Transaction Status Breakdown',
        lines: statusBreakdown
          ? [
              `Settled (Paid / Completed): ${statusBreakdown.settled.count} (${formatMoney(statusBreakdown.settled.amount)})`,
              `Pending Settlement: ${statusBreakdown.pending.count} (${formatMoney(statusBreakdown.pending.amount)})`,
              `Failed Charges: ${statusBreakdown.failed.count} (${formatMoney(statusBreakdown.failed.amount)})`,
              `Refunded Transactions: ${statusBreakdown.refunded.count} (${formatMoney(statusBreakdown.refunded.amount)})`,
              `Total Deduplicated Ledger Records in Period: ${statusBreakdown.totalCount}`,
            ]
          : ['No transaction status breakdown available'],
      },
      {
        title: 'Revenue Channel Distribution',
        lines:
          channelBreakdown.length > 0
            ? channelBreakdown.map((c) => `${c.name}: ${c.share}% (${formatMoney(c.value)})`)
            : ['No settled channel revenue in selected period'],
      },
    ]);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Revenue & Financial Intelligence</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Live cashflow trajectories, recurring subscription ARR/MRR metrics, and monetization breakdowns.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-[#DDE7E2] shadow-sm">
            {(['30d', '90d', '1y'] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTimeframe(t);
                  setLoading(true);
                  setError(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase transition ${
                  timeframe === t
                    ? 'bg-[#159B65] text-white shadow-xs'
                    : 'text-[#4A5B53] hover:text-[#26332D]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            onClick={() => loadData(timeframe)}
            className="p-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#4A5B53] hover:bg-[#F4F8F6] transition shadow-sm"
            title="Refresh analytics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleExportPDF}
            disabled={!analytics}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm disabled:opacity-50"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            <span>Export Statement PDF</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#F4F8F6] border border-[#26332D]/30 text-sm text-[#26332D] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#DDE7E2] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Gross Volume ({timeframe.toUpperCase()})</span>
            <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#26332D] mt-2">{formatMoney(grossVolume)}</div>
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#159B65] mt-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{statusBreakdown?.settled.count ?? 0} settled charges in period</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#DDE7E2] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Estimated MRR</span>
            <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#159B65] mt-2">{formatMoney(mrr)}</div>
          <div className="text-[11px] text-[#4A5B53] mt-1">
            {analytics?.activeSubscriptionsCount ?? 0} active recurring plans
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#DDE7E2] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Annualized ARR</span>
            <div className="w-8 h-8 rounded-lg bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center font-bold">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#26332D] mt-2">{formatMoney(arr)}</div>
          <div className="text-[11px] text-[#4A5B53] mt-1">Projected 12-month recurring run-rate</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#DDE7E2] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Avg ARPU</span>
            <div className="w-8 h-8 rounded-lg bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center font-bold">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#26332D] mt-2">{formatMoney(avgArpu)}</div>
          <div className="text-[11px] text-[#4A5B53] mt-1">Average settled revenue per account</div>
        </div>
      </div>

      {/* Main Revenue Trajectory Chart */}
      <div className="bg-white p-6 rounded-2xl border border-[#DDE7E2] shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
          <div>
            <h2 className="text-base font-bold text-[#26332D]">Revenue Growth Trajectory ({timeframe.toUpperCase()})</h2>
            <p className="text-xs text-[#4A5B53]">Settled MongoDB payment volume across the selected timeframe.</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#159B65]" />
              <span className="text-[#4A5B53] font-medium">Settled Revenue ($)</span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="h-72 flex items-center justify-center text-xs text-[#4A5B53]">
            <RefreshCw className="w-6 h-6 text-[#159B65] animate-spin mr-2" />
            Loading revenue series...
          </div>
        ) : timeline.length === 0 ? (
          <div className="h-72 flex items-center justify-center text-xs text-[#4A5B53]">
            No settled revenue records found for this period.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#159B65" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#159B65" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                <XAxis dataKey="label" stroke="#4A5B53" tick={{ fontSize: 11 }} />
                <YAxis stroke="#4A5B53" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DDE7E2',
                    borderRadius: '12px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#159B65"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revenueFill)"
                  name="Revenue ($)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Revenue Channel Distribution & Ledger Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-[#DDE7E2] shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#26332D]">Revenue Stream Distribution</h2>
          <p className="text-xs text-[#4A5B53]">Settled monetization contribution by commercial platform channels.</p>

          <div className="space-y-4 pt-2">
            {channelBreakdown.length === 0 ? (
              <p className="text-xs text-[#4A5B53] py-6 text-center">No settled channel breakdown available for this timeframe.</p>
            ) : (
              channelBreakdown.map((ch, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#26332D]">{ch.name}</span>
                    <span className="font-bold text-[#26332D]">{formatMoney(ch.value)} ({ch.share}%)</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#F4F8F6] border border-[#DDE7E2] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${ch.share}%`, backgroundColor: ch.color }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#DDE7E2] shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#26332D]">Ledger & Subscription Health</h2>
          <div className="space-y-3 text-xs pt-1">
            <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]">
              <span className="text-[#4A5B53] block text-[11px]">Settled vs Pending Volume</span>
              <span className="font-bold text-[#159B65] flex items-center gap-1.5 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
                {statusBreakdown?.settled.count ?? 0} Settled • {statusBreakdown?.pending.count ?? 0} Pending ({formatMoney(statusBreakdown?.pending.amount ?? 0)})
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]">
              <span className="text-[#4A5B53] block text-[11px]">Refunded & Failed Charges</span>
              <span className="font-bold text-[#26332D] mt-0.5 block">
                {statusBreakdown?.refunded.count ?? 0} Refunded ({formatMoney(statusBreakdown?.refunded.amount ?? 0)}) • {statusBreakdown?.failed.count ?? 0} Failed
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]">
              <span className="text-[#4A5B53] block text-[11px]">Excluded Inactive Subscriptions</span>
              <span className="font-bold text-[#26332D] mt-0.5 block">
                {analytics?.excludedSubscriptionsCount ?? 0} cancelled / past-due excluded from MRR
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RevenueAnalyticsPage;
