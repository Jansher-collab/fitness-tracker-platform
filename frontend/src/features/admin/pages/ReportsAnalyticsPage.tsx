import React, { useState, useEffect, useCallback } from 'react';
import { adminService, AdminPlatformReports } from '../../../services/adminService';
import {
  FileDown,
  RefreshCw,
  Activity,
  CheckCircle2,
  TrendingUp,
  Award,
  FileText,
  AlertCircle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export const ReportsAnalyticsPage: React.FC = () => {
  const [reportType, setReportType] = useState('platform-executive');
  const [dateRange, setDateRange] = useState('30d');
  const [reportData, setReportData] = useState<AdminPlatformReports | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = (type: string, period: string) =>
    adminService.getPlatformReports({ reportType: type, period });

  const loadReports = useCallback(async (type: string, period: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getPlatformReports({ reportType: type, period });
      setReportData(data);
    } catch {
      setError('Failed to synchronize live platform telemetry reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchReports(reportType, dateRange)
      .then((data) => {
        if (active) {
          setReportData(data);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError('Failed to synchronize live platform telemetry reports.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reportType, dateRange]);

  const kpis = reportData?.kpis;
  const engagementSeries = reportData?.engagementSeries || [];

  const handleExportCSV = () => {
    if (!reportData) return;
    const exportData = engagementSeries.map((d) => ({
      ReportType: reportType,
      Period: dateRange.toUpperCase(),
      Bucket: d.day,
      ActiveAthletes: d.activeUsers,
      CompletedWorkouts: d.workoutsCompleted,
      RevenueVolumeUSD: d.revenueVolume,
    }));
    adminService.exportToCSV(`platform-report-${reportType}-${dateRange}`, exportData);
  };

  const handleExportPDF = () => {
    if (!reportData || !kpis) return;
    adminService.exportToPDF(`Platform Report — ${reportType.toUpperCase()}`, [
      {
        title: 'Live Platform Operational Metrics',
        lines: [
          `Report Dossier Type: ${reportType}`,
          `Period: ${dateRange.toUpperCase()} (${new Date(reportData.startDate).toLocaleDateString()} – ${new Date(reportData.endDate).toLocaleDateString()})`,
          `Workout Completion Rate: ${kpis.workoutCompletionRate}% (${kpis.totalCompletedInPeriod}/${kpis.totalWorkoutsInPeriod} workouts)`,
          `Daily Completed Average: ${kpis.dailyCompletedAvg} workouts/day`,
          `Athlete Period Retention / Activity: ${kpis.retentionRate}% (${kpis.activeAthletesInPeriod}/${kpis.totalAthletes} athletes)`,
          `Approved Accredited Coaches: ${kpis.approvedCoaches}`,
          `Coach Satisfaction Score: ${kpis.reviewsSampleCount > 0 ? `${kpis.coachSatisfaction} / 5.0 (${kpis.reviewsSampleCount} reviews)` : 'No reviews recorded'}`,
          `Settled Revenue in Period: $${kpis.periodRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        ],
      },
      {
        title: 'Time-Bucket Engagement & Revenue Log',
        lines: engagementSeries.map(
          (d) =>
            `${d.day}: ${d.workoutsCompleted} Workouts Completed • ${d.activeUsers} Active Athletes • $${d.revenueVolume.toFixed(2)} Revenue`
        ),
      },
    ]);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Platform Reports & Analytics Center</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Live executive compliance reports, athlete engagement audits, and trainer performance telemetry.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => loadReports(reportType, dateRange)}
            className="p-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#4A5B53] hover:bg-[#F4F8F6] transition shadow-sm"
            title="Refresh telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleExportCSV}
            disabled={!reportData}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm disabled:opacity-50"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleExportPDF}
            disabled={!reportData}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition shadow-sm disabled:opacity-50"
          >
            <FileText className="w-4 h-4" />
            <span>Generate PDF Audit</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#F4F8F6] border border-[#26332D]/30 text-sm text-[#26332D] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Report Controls Panel */}
      <div className="bg-white p-5 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div>
            <label className="text-[11px] font-bold text-[#4A5B53] uppercase block mb-1">Report Dossier Type</label>
            <select
              value={reportType}
              onChange={(e) => {
                setReportType(e.target.value);
                setLoading(true);
                setError(null);
              }}
              className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#26332D] focus:border-[#159B65] outline-none"
            >
              <option value="platform-executive">Executive Platform Summary</option>
              <option value="user-growth">User Growth & Retention</option>
              <option value="workout-telemetry">Workout Engagement & Completion</option>
              <option value="coach-accreditation">Coach Utilization & Ratings</option>
              <option value="financial-tax">Financial & Tax Compliance Ledger</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#4A5B53] uppercase block mb-1">Time Horizon</label>
            <select
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value);
                setLoading(true);
                setError(null);
              }}
              className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#26332D] focus:border-[#159B65] outline-none"
            >
              <option value="7d">Trailing 7 Days</option>
              <option value="30d">Trailing 30 Days</option>
              <option value="90d">Trailing Quarter (90 Days)</option>
              <option value="1y">Year-to-Date (1Y)</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-[#4A5B53] text-right">
          <span className="block font-medium">
            Scope: {kpis?.approvedCoaches ?? 0} Accredited Coaches • {kpis?.totalAthletes ?? 0} Athletes
          </span>
          <span className="font-bold text-[#159B65]">
            Period Revenue: ${(kpis?.periodRevenue ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      {/* Live Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Workout Completion</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{kpis?.workoutCompletionRate ?? 0}%</div>
            <div className="text-[11px] text-[#4A5B53]">
              {kpis?.totalCompletedInPeriod ?? 0} / {kpis?.totalWorkoutsInPeriod ?? 0} sessions
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Daily Completed</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{kpis?.dailyCompletedAvg ?? 0} avg</div>
            <div className="text-[11px] text-[#4A5B53]">Sessions per day ({dateRange.toUpperCase()})</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center font-bold">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Athlete Activity</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{kpis?.retentionRate ?? 0}%</div>
            <div className="text-[11px] text-[#4A5B53]">
              {kpis?.activeAthletesInPeriod ?? 0} / {kpis?.totalAthletes ?? 0} active
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center font-bold">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Coach Satisfaction</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">
              {kpis && kpis.reviewsSampleCount > 0 ? `${kpis.coachSatisfaction} / 5.0` : 'N/A'}
            </div>
            <div className="text-[11px] text-[#4A5B53]">
              {kpis?.reviewsSampleCount ?? 0} verified ratings
            </div>
          </div>
        </div>
      </div>

      {/* Engagement / Financial Chart */}
      <div className="bg-white p-6 rounded-2xl border border-[#DDE7E2] shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
          <div>
            <h2 className="text-base font-bold text-[#26332D]">
              {reportType === 'financial-tax'
                ? 'Period Settled Revenue & Active Athletes'
                : 'Athlete Activity & Session Completion'}
            </h2>
            <p className="text-xs text-[#4A5B53]">
              Live MongoDB aggregation across {dateRange.toUpperCase()} for {reportType.replace(/-/g, ' ')}.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="h-72 flex items-center justify-center text-xs text-[#4A5B53]">
            <RefreshCw className="w-6 h-6 text-[#159B65] animate-spin mr-2" />
            Aggregating telemetry...
          </div>
        ) : engagementSeries.length === 0 ? (
          <div className="h-72 flex items-center justify-center text-xs text-[#4A5B53]">
            No activity recorded in this timeframe.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={engagementSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                <XAxis dataKey="day" stroke="#4A5B53" tick={{ fontSize: 11 }} />
                <YAxis stroke="#4A5B53" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DDE7E2',
                    borderRadius: '12px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)',
                    fontSize: '12px',
                  }}
                />
                {reportType === 'financial-tax' ? (
                  <>
                    <Bar dataKey="revenueVolume" fill="#159B65" radius={[6, 6, 0, 0]} name="Settled Revenue ($)" />
                    <Bar dataKey="activeUsers" fill="#26332D" radius={[6, 6, 0, 0]} name="Active Athletes" />
                  </>
                ) : (
                  <>
                    <Bar dataKey="activeUsers" fill="#26332D" radius={[6, 6, 0, 0]} name="Active Athletes" />
                    <Bar dataKey="workoutsCompleted" fill="#159B65" radius={[6, 6, 0, 0]} name="Completed Workouts" />
                  </>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsAnalyticsPage;
