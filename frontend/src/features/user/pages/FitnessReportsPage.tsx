import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Download,
  Calendar,
  Activity,
  Flame,
  Droplets,
  Moon,
  Target,
  CheckCircle2,
  Table,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { userService } from '../../../services/userService';
import { useAuthStore } from '../../../store/authStore';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  DEFAULT_PREFERENCES,
  calculateGoalProgress,
  finiteNumber,
  localDateKey,
  roundTo,
  userDataService,
  type GenericRecord,
} from '../../../services/userDataService';

type Period = '7d' | '30d' | '90d' | 'ytd';

function recordDate(record: GenericRecord): string {
  const value = record.metadata?.date || record.createdAt || record.updatedAt;
  return value ? String(value).slice(0, 10) : '';
}

function periodStart(period: Period): string {
  const now = new Date();
  if (period === 'ytd') return `${now.getFullYear()}-01-01`;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - (period === '7d' ? 6 : period === '30d' ? 29 : 89));
  return localDateKey(start);
}

function inPeriod(record: GenericRecord, start: string, end: string): boolean {
  const date = recordDate(record);
  return Boolean(date && date >= start && date <= end);
}

function goalInPeriod(record: GenericRecord, start: string, end: string): boolean {
  const history = Array.isArray(record.metadata?.history) ? record.metadata.history : [];
  if (history.some((entry) => String(entry?.date || '').slice(0, 10) >= start)) return true;
  const activityDate = String(record.updatedAt || record.createdAt || '').slice(0, 10);
  return Boolean(activityDate && activityDate >= start && activityDate <= end);
}

function bucketLabel(date: string, period: Period): string {
  if (period === '90d') {
    const parsed = new Date(`${date}T00:00:00`);
    const week = Math.floor((parsed.getDate() - 1) / 7) + 1;
    return `${parsed.getMonth() + 1}/${week}`;
  }
  if (period === 'ytd') return date.slice(0, 7);
  return date.slice(5);
}

export const FitnessReportsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [timeRange, setTimeRange] = useState<Period>('30d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const [includeWorkouts, setIncludeWorkouts] = useState(true);
  const [includeNutrition, setIncludeNutrition] = useState(true);
  const [includeSleep, setIncludeSleep] = useState(true);
  const [includeGoals, setIncludeGoals] = useState(true);

  const [workouts, setWorkouts] = useState<GenericRecord[]>([]);
  const [nutrition, setNutrition] = useState<GenericRecord[]>([]);
  const [sleep, setSleep] = useState<GenericRecord[]>([]);
  const [goals, setGoals] = useState<GenericRecord[]>([]);

  const fetchReportRecords = () =>
    Promise.all([
      userDataService.getWorkoutRecords(),
      userDataService.getNutritionLogs(),
      userDataService.getSleepLogs(),
      userDataService.getGoals(),
    ]);

  const fetchReportData = async () => {
    setLoading(true);
    setError('');
    try {
      const [workoutRecords, nutritionRecords, sleepRecords, goalRecords] = await fetchReportRecords();
      setWorkouts(workoutRecords);
      setNutrition(nutritionRecords);
      setSleep(sleepRecords);
      setGoals(goalRecords);
    } catch (loadError: unknown) {
      setError(getErrorMessage(loadError, 'Report data could not be loaded.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchReportRecords()
      .then(([workoutRecords, nutritionRecords, sleepRecords, goalRecords]) => {
        if (!active) return;
        setWorkouts(workoutRecords);
        setNutrition(nutritionRecords);
        setSleep(sleepRecords);
        setGoals(goalRecords);
        setError('');
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError, 'Report data could not be loaded.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const savedTargets = user?.metadata?.preferences || DEFAULT_PREFERENCES;
  const calorieTarget = finiteNumber(savedTargets.calorieTarget, DEFAULT_PREFERENCES.calorieTarget);

  const report = useMemo(() => {
    const start = periodStart(timeRange);
    const end = localDateKey();
    const filteredWorkouts = includeWorkouts ? workouts.filter((record) => inPeriod(record, start, end)) : [];
    const filteredNutrition = includeNutrition ? nutrition.filter((record) => inPeriod(record, start, end)) : [];
    const filteredSleep = includeSleep ? sleep.filter((record) => inPeriod(record, start, end)) : [];
    const filteredGoals = includeGoals ? goals.filter((record) => goalInPeriod(record, start, end)) : [];

    const workoutMinutes = filteredWorkouts.reduce(
      (total, record) => total + finiteNumber(record.metadata?.durationMinutes ?? record.durationMinutes),
      0
    );
    const caloriesBurned = filteredWorkouts.reduce(
      (total, record) => total + finiteNumber(record.metadata?.caloriesBurned ?? record.caloriesBurned),
      0
    );

    const caloriesByDay = new Map<string, number>();
    const macrosByDay = new Map<string, { protein: number; carbs: number; fat: number }>();
    for (const record of filteredNutrition) {
      const date = recordDate(record);
      const metadata = record.metadata || {};
      caloriesByDay.set(date, (caloriesByDay.get(date) || 0) + finiteNumber(metadata.calories));
      const macros = macrosByDay.get(date) || { protein: 0, carbs: 0, fat: 0 };
      macros.protein += finiteNumber(metadata.protein);
      macros.carbs += finiteNumber(metadata.carbs);
      macros.fat += finiteNumber(metadata.fat);
      macrosByDay.set(date, macros);
    }
    const nutritionDays = caloriesByDay.size;
    const avgCalories = nutritionDays ? roundTo([...caloriesByDay.values()].reduce((a, b) => a + b, 0) / nutritionDays) : 0;
    const macroTotals = [...macrosByDay.values()].reduce(
      (total, macros) => ({
        protein: total.protein + macros.protein,
        carbs: total.carbs + macros.carbs,
        fat: total.fat + macros.fat,
      }),
      { protein: 0, carbs: 0, fat: 0 }
    );

    const sleepMinutes = filteredSleep.reduce(
      (total, record) => total + finiteNumber(record.metadata?.durationMinutes ?? record.durationMinutes),
      0
    );
    const avgSleepHours = filteredSleep.length ? roundTo(sleepMinutes / filteredSleep.length / 60, 1) : 0;
    const sleepQuality = filteredSleep.length
      ? roundTo(filteredSleep.reduce((total, record) => total + finiteNumber(record.metadata?.quality), 0) / filteredSleep.length, 1)
      : 0;

    const completedGoals = filteredGoals.filter((record) =>
      calculateGoalProgress({
        startValue: record.metadata?.startValue,
        currentValue: record.metadata?.currentValue,
        targetValue: record.metadata?.targetValue,
        direction: record.metadata?.direction,
        category: record.metadata?.category,
      }).completed
    ).length;

    const daily = new Map<string, { burned: number; consumed: number; sleepMinutes: number; sleepCount: number }>();
    const ensureDay = (date: string) => {
      const entry = daily.get(date) || { burned: 0, consumed: 0, sleepMinutes: 0, sleepCount: 0 };
      daily.set(date, entry);
      return entry;
    };
    filteredWorkouts.forEach((record) => {
      ensureDay(recordDate(record)).burned += finiteNumber(record.metadata?.caloriesBurned ?? record.caloriesBurned);
    });
    filteredNutrition.forEach((record) => {
      ensureDay(recordDate(record)).consumed += finiteNumber(record.metadata?.calories);
    });
    filteredSleep.forEach((record) => {
      const entry = ensureDay(recordDate(record));
      entry.sleepMinutes += finiteNumber(record.metadata?.durationMinutes ?? record.durationMinutes);
      entry.sleepCount += 1;
    });
    const bucketed = new Map<string, { label: string; burned: number; consumed: number; sleep: number; count: number }>();
    [...daily.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([date, values]) => {
        const label = bucketLabel(date, timeRange);
        const bucket = bucketed.get(label) || { label, burned: 0, consumed: 0, sleep: 0, count: 0 };
        bucket.burned += values.burned;
        bucket.consumed += values.consumed;
        bucket.sleep += values.sleepCount ? values.sleepMinutes / values.sleepCount / 60 : 0;
        bucket.count += 1;
        bucketed.set(label, bucket);
      });
    const chart = [...bucketed.values()].map((bucket) => ({
      label: bucket.label,
      burned: roundTo(bucket.burned),
      consumed: roundTo(bucket.consumed),
      sleep: roundTo(bucket.sleep, 1),
    }));

    const included = [
      includeWorkouts && 'Workouts',
      includeNutrition && 'Nutrition',
      includeSleep && 'Sleep',
      includeGoals && 'Goals',
    ].filter(Boolean) as string[];

    const auditRows = [
      includeWorkouts && {
        dimension: 'Logged workouts',
        value: `${filteredWorkouts.length} sessions (${Math.round(workoutMinutes)} min)`,
        target: 'Actual sessions in selected period',
        status: filteredWorkouts.length ? 'Recorded' : 'No records',
      },
      includeWorkouts && {
        dimension: 'Active energy',
        value: `${Math.round(caloriesBurned)} kcal`,
        target: 'Sum of logged workouts',
        status: caloriesBurned ? 'Calculated' : 'No records',
      },
      includeNutrition && {
        dimension: 'Daily calories',
        value: `${avgCalories} kcal/day`,
        target: `Saved target ${calorieTarget} kcal`,
        status: nutritionDays ? (avgCalories <= calorieTarget ? 'Within target' : 'Above target') : 'No records',
      },
      includeSleep && {
        dimension: 'Sleep duration',
        value: `${avgSleepHours} hours/night`,
        target: `Average quality ${sleepQuality || '—'} / 100`,
        status: filteredSleep.length ? 'Calculated' : 'No records',
      },
      includeGoals && {
        dimension: 'Goal milestones',
        value: `${completedGoals} of ${filteredGoals.length} completed`,
        target: 'Direction-aware completion from saved goals',
        status: filteredGoals.length ? 'Calculated' : 'No records',
      },
    ].filter(Boolean) as { dimension: string; value: string; target: string; status: string }[];

    const csvRows: Record<string, unknown>[] = [
      { Section: 'Report', Date: end, Metric: 'Period', Value: timeRange.toUpperCase(), Unit: '', Start: start, End: end },
    ];
    if (includeWorkouts) {
      filteredWorkouts.forEach((record) => csvRows.push({
        Section: 'Workouts',
        Date: recordDate(record),
        Metric: String(record.title || record.name || 'Workout session'),
        Value: finiteNumber(record.metadata?.caloriesBurned ?? record.caloriesBurned),
        Unit: 'kcal',
        Duration: finiteNumber(record.metadata?.durationMinutes ?? record.durationMinutes),
      }));
    }
    if (includeNutrition) {
      filteredNutrition.forEach((record) => csvRows.push({
        Section: 'Nutrition',
        Date: recordDate(record),
        Metric: String(record.title || record.name || 'Nutrition log'),
        Value: finiteNumber(record.metadata?.calories),
        Unit: 'kcal',
        Protein: finiteNumber(record.metadata?.protein),
      }));
    }
    if (includeSleep) {
      filteredSleep.forEach((record) => csvRows.push({
        Section: 'Sleep',
        Date: recordDate(record),
        Metric: String(record.title || record.name || 'Sleep log'),
        Value: finiteNumber(record.metadata?.durationMinutes ?? record.durationMinutes),
        Unit: 'minutes',
        Quality: finiteNumber(record.metadata?.quality),
      }));
    }
    if (includeGoals) {
      filteredGoals.forEach((record) => {
        const progress = calculateGoalProgress({
          startValue: record.metadata?.startValue,
          currentValue: record.metadata?.currentValue,
          targetValue: record.metadata?.targetValue,
          direction: record.metadata?.direction,
          category: record.metadata?.category,
        });
        csvRows.push({
          Section: 'Goals',
          Date: String(record.updatedAt || record.createdAt || '').slice(0, 10),
          Metric: String(record.title || record.name || 'Fitness goal'),
          Value: progress.currentValue,
          Unit: String(record.metadata?.unit || ''),
          Target: progress.targetValue,
          Progress: `${progress.progressPercentage}%`,
        });
      });
    }

    const pdfSections = [
      {
        title: `Reporting period: ${start} to ${end}`,
        lines: [`Included sections: ${included.join(', ') || 'none'}`],
      },
    ];
    if (includeWorkouts) {
      pdfSections.push({
        title: 'Workouts',
        lines: [
          `Logged sessions: ${filteredWorkouts.length}`,
          `Total duration: ${Math.round(workoutMinutes)} minutes`,
          `Calories burned: ${Math.round(caloriesBurned)} kcal`,
        ],
      });
    }
    if (includeNutrition) {
      pdfSections.push({
        title: 'Nutrition',
        lines: [
          `Days with logs: ${nutritionDays}`,
          `Average daily calories: ${avgCalories} kcal (saved target: ${calorieTarget} kcal)`,
          `Protein/carbs/fat totals: ${Math.round(macroTotals.protein)}g / ${Math.round(macroTotals.carbs)}g / ${Math.round(macroTotals.fat)}g`,
        ],
      });
    }
    if (includeSleep) {
      pdfSections.push({
        title: 'Sleep',
        lines: [
          `Nights logged: ${filteredSleep.length}`,
          `Average sleep: ${avgSleepHours} hours`,
          `Average quality: ${sleepQuality || 'not logged'} / 100`,
        ],
      });
    }
    if (includeGoals) {
      pdfSections.push({
        title: 'Goals',
        lines: [
          `Goals in period: ${filteredGoals.length}`,
          `Completed milestones: ${completedGoals}`,
          `Active milestones: ${filteredGoals.length - completedGoals}`,
        ],
      });
    }

    return {
      start,
      end,
      included,
      workoutCount: filteredWorkouts.length,
      workoutMinutes,
      caloriesBurned,
      nutritionDays,
      avgCalories,
      avgProtein: nutritionDays ? roundTo(macroTotals.protein / nutritionDays) : 0,
      avgSleepHours,
      sleepQuality,
      completedGoals,
      goalCount: filteredGoals.length,
      goalProgress: filteredGoals.slice(0, 3).map((record) => ({
        id: String(record._id || record.id || ''),
        title: String(record.title || record.name || 'Fitness goal'),
        ...calculateGoalProgress({
          startValue: record.metadata?.startValue,
          currentValue: record.metadata?.currentValue,
          targetValue: record.metadata?.targetValue,
          direction: record.metadata?.direction,
          category: record.metadata?.category,
        }),
      })),
      chart,
      auditRows,
      csvRows,
      pdfSections,
    };
  }, [workouts, nutrition, sleep, goals, includeWorkouts, includeNutrition, includeSleep, includeGoals, timeRange, calorieTarget]);

  const handleExportPDF = () => {
    setIsExporting(true);
    setExportNotice('Compiling PDF from the selected filters…');
    try {
      userService.exportToPDF(
        `Health_Report_${user?.fullName?.replace(/\s+/g, '_') || 'User'}_${timeRange.toUpperCase()}`,
        report.pdfSections
      );
      setExportNotice('PDF report generated from the selected records.');
    } catch {
      setExportNotice('Failed to generate PDF. Please try again.');
    } finally {
      setIsExporting(false);
      setTimeout(() => setExportNotice(null), 4000);
    }
  };

  const handleExportCSV = () => {
    setIsExporting(true);
    setExportNotice('Compiling CSV from the selected filters…');
    try {
      userService.exportToCSV(
        `fitness_summary_${timeRange}_${report.end}`,
        report.csvRows
      );
      setExportNotice('CSV exported from the selected records.');
    } catch {
      setExportNotice('Failed to generate CSV.');
    } finally {
      setIsExporting(false);
      setTimeout(() => setExportNotice(null), 4000);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      <div className="bg-white rounded-3xl p-8 border border-[#DDE7E2] shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF7F1] text-[#159B65] text-xs font-bold mb-3">
              <FileText className="w-3.5 h-3.5" /> Comprehensive Health Intelligence
            </div>
            <h1 className="text-3xl font-extrabold text-[#26332D]">Fitness Summary & Reports</h1>
            <p className="text-sm text-[#4A5B53] mt-1 max-w-2xl">
              Every metric, chart and export is calculated from records owned by your account for the selected period.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => void fetchReportData()}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#DDE7E2] text-[#4A5B53] font-bold hover:bg-[#F4F8F6]"
            >
              <RefreshCw className="w-4 h-4" /> Reload
            </button>
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#159B65] text-white font-bold hover:bg-[#159B65] disabled:opacity-50"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
            <button
              onClick={handleExportCSV}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#159B65] text-[#159B65] font-bold hover:bg-[#EBF7F1] disabled:opacity-50"
            >
              <Table className="w-4 h-4" /> Export CSV
            </button>
          </div>
        </div>
      </div>

      {exportNotice && (
        <div className="bg-[#EBF7F1] border border-[#DDE7E2] text-[#159B65] px-4 py-3 rounded-xl flex items-center justify-between">
          <span className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5" /> {exportNotice}</span>
          <button onClick={() => setExportNotice(null)} className="text-xs font-bold underline">Dismiss</button>
        </div>
      )}

      {error && (
        <div className="bg-white border border-[#DDE7E2] text-[#26332D] rounded-2xl p-4 text-sm flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</span>
          <button onClick={() => void fetchReportData()} className="text-xs font-bold underline">Retry</button>
        </div>
      )}

      <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#26332D] flex items-center gap-1.5 mr-2">
            <Calendar className="w-4 h-4" /> Reporting period
          </span>
          {(['7d', '30d', '90d', 'ytd'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setTimeRange(period)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                timeRange === period ? 'bg-[#159B65] text-white' : 'bg-[#F4F8F6] text-[#26332D] hover:bg-[#EBF7F1]'
              }`}
            >
              {period === '7d' ? 'Last 7 Days' : period === '30d' ? 'Last 30 Days' : period === '90d' ? 'Last 90 Days' : 'Year to Date'}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#26332D]">
          <span className="uppercase font-bold">Include:</span>
          {[
            { label: 'Workouts', value: includeWorkouts, setter: setIncludeWorkouts },
            { label: 'Nutrition', value: includeNutrition, setter: setIncludeNutrition },
            { label: 'Sleep', value: includeSleep, setter: setIncludeSleep },
            { label: 'Goals', value: includeGoals, setter: setIncludeGoals },
          ].map((filter) => (
            <label key={filter.label} className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={filter.value}
                onChange={(event) => filter.setter(event.target.checked)}
                className="accent-[#159B65]"
              />
              {filter.label}
            </label>
          ))}
        </div>
      </div>

      <div className="text-xs text-[#4A5B53]">
        Showing {report.start} to {report.end} • Included: {report.included.join(', ') || 'none'}
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl p-10 border border-[#DDE7E2] text-center text-sm text-[#4A5B53]">
          Calculating your report…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { label: 'Logged Sessions', value: includeWorkouts ? String(report.workoutCount) : '—', note: includeWorkouts ? `${Math.round(report.workoutMinutes)} minutes` : 'Excluded', icon: Activity },
              { label: 'Energy Expended', value: includeWorkouts ? `${Math.round(report.caloriesBurned).toLocaleString()}` : '—', note: includeWorkouts ? 'kcal from logged workouts' : 'Excluded', icon: Flame },
              { label: 'Daily Calories', value: includeNutrition ? String(report.avgCalories) : '—', note: includeNutrition ? `${report.avgProtein}g avg protein` : 'Excluded', icon: Droplets },
              { label: 'Nightly Sleep', value: includeSleep ? String(report.avgSleepHours) : '—', note: includeSleep ? `Quality ${report.sleepQuality || '—'}/100` : 'Excluded', icon: Moon },
            ].map((card) => (
              <div key={card.label} className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#4A5B53]">{card.label}</p>
                  <h3 className="text-2xl font-black text-[#26332D] mt-1">{card.value}</h3>
                  <p className="text-xs text-[#159B65] mt-1">{card.note}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                  <card.icon className="w-6 h-6" />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm min-w-0">
              <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
                <div>
                  <h2 className="text-lg font-bold text-[#26332D]">Energy & Recovery Trend</h2>
                  <p className="text-xs text-[#4A5B53]">Only included sections appear in this chart and in exports.</p>
                </div>
                <span className="px-3 py-1 bg-[#EBF7F1] text-[#159B65] text-xs font-bold rounded-full">
                  {report.chart.length} data points
                </span>
              </div>
              {report.chart.length ? (
                <div className="h-72 w-full min-w-0 overflow-hidden">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.chart} margin={{ top: 8, right: 12, left: 0, bottom: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                      <XAxis dataKey="label" stroke="#4A5B53" fontSize={12} interval="preserveStartEnd" />
                      <YAxis stroke="#4A5B53" fontSize={12} width={48} />
                      <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #DDE7E2', borderRadius: '12px' }} />
                      <Legend wrapperStyle={{ paddingTop: '8px' }} />
                      {includeNutrition && <Bar dataKey="consumed" name="Consumed (kcal)" fill="#DDE7E2" radius={[4, 4, 0, 0]} />}
                      {includeWorkouts && <Bar dataKey="burned" name="Burned (kcal)" fill="#159B65" radius={[4, 4, 0, 0]} />}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-sm text-[#4A5B53] border border-dashed border-[#DDE7E2] rounded-2xl">
                  No included records in this period.
                </div>
              )}
            </div>

            <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-[#26332D]">Goal Milestones</h2>
                  <span className="text-xs font-bold text-[#159B65] bg-[#EBF7F1] px-2.5 py-1 rounded-full">
                    {report.completedGoals} of {report.goalCount}
                  </span>
                </div>
                {report.goalProgress.length ? (
                  <div className="space-y-4">
                    {report.goalProgress.map((goal) => (
                      <div key={goal.id}>
                        <div className="flex justify-between text-xs font-bold text-[#26332D] mb-1 gap-2">
                          <span className="truncate">{goal.title}</span>
                          <span className="text-[#159B65]">{goal.progressPercentage}%</span>
                        </div>
                        <div className="w-full bg-[#F4F8F6] h-2.5 rounded-full overflow-hidden">
                          <div className="bg-[#159B65] h-full rounded-full" style={{ width: `${goal.progressPercentage}%` }} />
                        </div>
                        <div className="text-[10px] text-[#4A5B53] mt-1">
                          {goal.currentValue} / {goal.targetValue} {goal.direction === 'decreasing' ? 'decreasing goal' : 'increasing goal'}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#4A5B53]">No goal records in this period or Goals is excluded.</p>
                )}
              </div>
              <div className="mt-6 p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]">
                <div className="flex items-center gap-2 text-xs font-bold text-[#26332D]">
                  <Target className="w-4 h-4 text-[#159B65]" /> Period summary
                </div>
                <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
                  {report.auditRows.length
                    ? `${report.auditRows.length} metric group${report.auditRows.length === 1 ? '' : 's'} calculated from ${report.included.join(', ')} records.`
                    : 'Enable at least one section to calculate report metrics.'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#26332D]">Period Metrics Audit Log</h2>
              <span className="text-xs text-[#4A5B53]">Included in PDF / CSV exports</span>
            </div>
            {report.auditRows.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[#DDE7E2] text-[#4A5B53] uppercase font-bold">
                      <th className="pb-3">Health dimension</th>
                      <th className="pb-3">Calculated value</th>
                      <th className="pb-3">Benchmark / source</th>
                      <th className="pb-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDE7E2] text-[#26332D]">
                    {report.auditRows.map((row) => (
                      <tr key={row.dimension}>
                        <td className="py-3 font-bold">{row.dimension}</td>
                        <td className="py-3 font-semibold text-[#159B65]">{row.value}</td>
                        <td className="py-3 text-[#4A5B53]">{row.target}</td>
                        <td className="py-3">{row.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#DDE7E2] p-6 text-center text-sm text-[#4A5B53]">
                No metric groups selected.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default FitnessReportsPage;
