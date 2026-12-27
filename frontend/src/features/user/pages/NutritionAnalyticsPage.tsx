import React, { useEffect, useMemo, useState } from 'react';
import {
  PieChart as PieChartIcon,
  Flame,
  Utensils,
  CheckCircle2,
  Award,
  Calendar,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useAuthStore } from '../../../store/authStore';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  DEFAULT_PREFERENCES,
  finiteNumber,
  localDateKey,
  roundTo,
  userDataService,
  type GenericRecord,
} from '../../../services/userDataService';

function periodStart(days: number): string {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - (days - 1));
  return localDateKey(start);
}

function logDate(record: GenericRecord): string {
  return String(record.metadata?.date || '').slice(0, 10);
}

export const NutritionAnalyticsPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const [timeframe, setTimeframe] = useState<'14d' | '30d'>('14d');
  const [logs, setLogs] = useState<GenericRecord[]>([]);
  const [foods, setFoods] = useState<GenericRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = () =>
    Promise.all([
      userDataService.getNutritionLogs(),
      userDataService.getFoods(),
    ]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [nutritionLogs, foodRecords] = await fetchData();
      setLogs(nutritionLogs);
      setFoods(foodRecords);
    } catch (loadError: unknown) {
      setError(getErrorMessage(loadError, 'Nutrition analytics could not be loaded.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchData()
      .then(([nutritionLogs, foodRecords]) => {
        if (!active) return;
        setLogs(nutritionLogs);
        setFoods(foodRecords);
        setError('');
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError, 'Nutrition analytics could not be loaded.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const targets = user?.metadata?.preferences || DEFAULT_PREFERENCES;
  const calorieTarget = finiteNumber(targets.calorieTarget, DEFAULT_PREFERENCES.calorieTarget);
  const proteinTarget = finiteNumber(targets.proteinTarget, DEFAULT_PREFERENCES.proteinTarget);

  const analysis = useMemo(() => {
    const days = timeframe === '14d' ? 14 : 30;
    const start = periodStart(days);
    const end = localDateKey();
    const filtered = logs.filter((record) => {
      const date = logDate(record);
      return Boolean(date && date >= start && date <= end);
    });
    const foodById = new Map(
      foods.map((food) => [String(food._id || food.id || ''), food])
    );

    const byDay = new Map<string, { calories: number; protein: number; carbs: number; fat: number }>();
    const staples = new Map<
      string,
      { name: string; category: string; servingSize: string; count: number }
    >();
    let wholeFoodCount = 0;

    for (const record of filtered) {
      const metadata = record.metadata || {};
      const date = logDate(record);
      const entry = byDay.get(date) || { calories: 0, protein: 0, carbs: 0, fat: 0 };
      entry.calories += finiteNumber(metadata.calories);
      entry.protein += finiteNumber(metadata.protein);
      entry.carbs += finiteNumber(metadata.carbs);
      entry.fat += finiteNumber(metadata.fat);
      byDay.set(date, entry);

      const food = foodById.get(String(metadata.foodId || ''));
      const name = String(metadata.foodName || food?.title || food?.name || 'Unnamed food');
      const category = String(food?.metadata?.category || metadata.category || 'Uncategorised');
      const servingSize = String(food?.metadata?.servingSize || metadata.servingSize || `${metadata.servings || 1} serving`);
      const staple = staples.get(name) || { name, category, servingSize, count: 0 };
      staple.count += 1;
      staples.set(name, staple);

      const isWhole =
        metadata.isWholeFood === true ||
        food?.metadata?.isWholeFood === true ||
        finiteNumber(food?.metadata?.fiber) >= 3 ||
        /vegetable|fruit|whole|salmon|oats/i.test(`${category} ${name}`);
      if (isWhole) wholeFoodCount += 1;
    }

    const dailyEntries = [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b));
    const loggedDays = dailyEntries.length;
    const totalCalories = dailyEntries.reduce((total, [, entry]) => total + entry.calories, 0);
    const totalProtein = dailyEntries.reduce((total, [, entry]) => total + entry.protein, 0);
    const totalCarbs = dailyEntries.reduce((total, [, entry]) => total + entry.carbs, 0);
    const totalFat = dailyEntries.reduce((total, [, entry]) => total + entry.fat, 0);
    const avgCalories = loggedDays ? roundTo(totalCalories / loggedDays) : 0;
    const avgProtein = loggedDays ? roundTo(totalProtein / loggedDays) : 0;

    const adherentDays = dailyEntries.filter(
      ([, entry]) => Math.abs(entry.calories - calorieTarget) <= 100
    ).length;
    const adherence = loggedDays ? roundTo((adherentDays / loggedDays) * 100, 1) : 0;
    const wholeFoodIndex = filtered.length ? roundTo((wholeFoodCount / filtered.length) * 100) : 0;

    const proteinKcal = totalProtein * 4;
    const carbsKcal = totalCarbs * 4;
    const fatKcal = totalFat * 9;
    const macroKcalTotal = proteinKcal + carbsKcal + fatKcal;
    const macroPercent = (value: number) => (macroKcalTotal ? roundTo((value / macroKcalTotal) * 100) : 0);
    const macroPieData = macroKcalTotal
      ? [
          { name: 'Protein', value: macroPercent(proteinKcal), color: '#159B65' },
          { name: 'Carbohydrates', value: macroPercent(carbsKcal), color: '#4A5B53' },
          { name: 'Fats', value: macroPercent(fatKcal), color: '#DDE7E2' },
        ]
      : [];

    return {
      start,
      end,
      loggedDays,
      logCount: filtered.length,
      avgCalories,
      avgProtein,
      adherence,
      adherentDays,
      wholeFoodIndex,
      wholeFoodCount,
      calorieTrend: dailyEntries.map(([date, entry]) => ({
        date: date.slice(5),
        consumed: roundTo(entry.calories),
        target: calorieTarget,
      })),
      macroPieData,
      macros: [
        { label: 'Protein', percent: macroPercent(proteinKcal), grams: roundTo(totalProtein) },
        { label: 'Carbs', percent: macroPercent(carbsKcal), grams: roundTo(totalCarbs) },
        { label: 'Fats', percent: macroPercent(fatKcal), grams: roundTo(totalFat) },
      ],
      staples: [...staples.values()]
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
        .slice(0, 5)
        .map((staple) => ({
          ...staple,
          consistency: loggedDays ? roundTo((staple.count / loggedDays) * 100) : 0,
        })),
    };
  }, [logs, foods, timeframe, calorieTarget]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Dietary Science
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Nutrition Analytics & Adherence</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Metrics are calculated from your saved nutrition logs and your saved calorie/protein targets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void loadData()}
            title="Reload nutrition data"
            className="p-3 rounded-2xl border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6]"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5 p-1 bg-[#F4F8F6] rounded-2xl border border-[#DDE7E2]">
            {(['14d', '30d'] as const).map((option) => (
              <button
                key={option}
                onClick={() => setTimeframe(option)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  timeframe === option ? 'bg-white text-[#159B65] shadow-sm' : 'text-[#4A5B53]'
                }`}
              >
                {option === '14d' ? 'Last 14 Days' : 'Last 30 Days'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="text-xs text-[#4A5B53] flex items-center gap-1.5">
        <Calendar className="w-3.5 h-3.5" /> {analysis.start} to {analysis.end} • {analysis.logCount} logs on {analysis.loggedDays} days
      </div>

      {error && (
        <div className="bg-white border border-[#DDE7E2] text-[#26332D] rounded-2xl p-4 text-sm flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</span>
          <button onClick={() => void loadData()} className="text-xs font-bold underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl p-10 border border-[#DDE7E2] text-center text-sm text-[#4A5B53]">
          Analysing your saved nutrition logs…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {[
              {
                label: 'Adherence Score',
                value: `${analysis.adherence}%`,
                note: `${analysis.adherentDays} of ${analysis.loggedDays} logged days within ±100 kcal`,
                icon: CheckCircle2,
              },
              {
                label: 'Avg Daily Intake',
                value: `${analysis.avgCalories.toLocaleString()} kcal`,
                note: `Saved target ${calorieTarget.toLocaleString()} kcal`,
                icon: Flame,
              },
              {
                label: 'Avg Daily Protein',
                value: `${analysis.avgProtein}g`,
                note: `Saved target ${proteinTarget}g`,
                icon: Utensils,
              },
              {
                label: 'Whole Food Index',
                value: `${analysis.wholeFoodIndex}%`,
                note: `${analysis.wholeFoodCount} of ${analysis.logCount} logged foods`,
                icon: Award,
              },
            ].map((card) => (
              <div key={card.label} className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#4A5B53] uppercase">{card.label}</span>
                  <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                    <card.icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-3xl font-black text-[#159B65]">{card.value}</span>
                  <p className="text-[10px] text-[#4A5B53] mt-1">{card.note}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm min-w-0">
              <h2 className="text-base font-bold text-[#26332D] mb-1">Daily Calorie Intake vs Saved Target</h2>
              <p className="text-xs text-[#4A5B53] mb-4">Only days with real nutrition logs are plotted.</p>
              {analysis.calorieTrend.length ? (
                <div className="h-64 w-full min-w-0 overflow-hidden">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analysis.calorieTrend} margin={{ top: 10, right: 18, left: 0, bottom: 26 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                      <XAxis dataKey="date" stroke="#4A5B53" fontSize={12} interval="preserveStartEnd" />
                      <YAxis stroke="#4A5B53" fontSize={12} width={52} domain={['dataMin - 100', 'dataMax + 100']} />
                      <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #DDE7E2', borderRadius: '12px' }} />
                      <Legend verticalAlign="bottom" height={36} wrapperStyle={{ paddingTop: '8px' }} />
                      <Line type="monotone" dataKey="consumed" name="Consumed (kcal)" stroke="#159B65" strokeWidth={3} dot={{ r: 4, fill: '#159B65' }} />
                      <Line type="monotone" dataKey="target" name={`Saved target (${calorieTarget} kcal)`} stroke="#4A5B53" strokeDasharray="4 4" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-sm text-[#4A5B53] border border-dashed border-[#DDE7E2] rounded-2xl">
                  No nutrition logs in this period.
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <PieChartIcon className="w-4 h-4 text-[#159B65]" />
                  <h2 className="text-base font-bold text-[#26332D]">Macro Distribution</h2>
                </div>
                <p className="text-xs text-[#4A5B53] mb-4">Calculated from logged grams (4/4/9 kcal per gram).</p>
                {analysis.macroPieData.length ? (
                  <div className="h-48 w-full flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={analysis.macroPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={5} dataKey="value">
                          {analysis.macroPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value, name) => [`${value}%`, name ?? '']} />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-48 flex items-center justify-center text-sm text-[#4A5B53] border border-dashed border-[#DDE7E2] rounded-2xl">
                    No macro data in this period.
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs pt-3 border-t border-[#DDE7E2]">
                {analysis.macros.map((macro) => (
                  <div key={macro.label}>
                    <span className="block text-[10px] text-[#159B65] font-bold">{macro.label}</span>
                    <strong className="text-sm text-[#26332D]">{macro.percent}%</strong>
                    <span className="block text-[10px] text-[#4A5B53]">{macro.grams}g total</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
            <h2 className="text-base font-bold text-[#26332D] mb-1">Most Frequently Logged Dietary Staples</h2>
            <p className="text-xs text-[#4A5B53] mb-4">
              Grouped from your actual nutrition logs in the last {timeframe === '14d' ? '14' : '30'} days.
            </p>
            {analysis.staples.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[#DDE7E2] text-[#4A5B53] font-bold">
                      <th className="py-2.5 px-3">Food staple</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Serving</th>
                      <th className="py-2.5 px-3">Times logged</th>
                      <th className="py-2.5 px-3">Consistency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDE7E2]">
                    {analysis.staples.map((staple) => (
                      <tr key={staple.name} className="hover:bg-[#F4F8F6]">
                        <td className="py-3 px-3 font-bold text-[#26332D]">{staple.name}</td>
                        <td className="py-3 px-3">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                            {staple.category}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[#4A5B53]">{staple.servingSize}</td>
                        <td className="py-3 px-3 font-black text-[#26332D]">{staple.count}</td>
                        <td className="py-3 px-3 font-bold text-[#159B65]">{staple.consistency}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#DDE7E2] p-8 text-center text-sm text-[#4A5B53]">
                No logged foods in this period.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default NutritionAnalyticsPage;
