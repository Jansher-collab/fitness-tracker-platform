import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame,
  Dumbbell,
  Award,
  Calendar,
  ArrowUpRight,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { userDataService, type GenericRecord, finiteNumber } from '../../../services/userDataService';

type Timeframe = '4w' | '12w' | '1y';

interface WorkoutExercise {
  name?: string;
  sets?: Array<{ weight?: number; actualReps?: number; targetReps?: number }>;
}

interface CompletedSession {
  id: string;
  date: Date;
  calories: number;
  exercises: WorkoutExercise[];
}

function windowStart(timeframe: Timeframe, now: Date): Date {
  if (timeframe === '1y') return new Date(now.getFullYear(), 0, 1);
  const days = timeframe === '4w' ? 28 : 90;
  const start = new Date(now);
  start.setDate(start.getDate() - days);
  start.setHours(0, 0, 0, 0);
  return start;
}

function completedAt(record: GenericRecord): string | null {
  const raw = record.metadata?.completedAt || record.updatedAt;
  return raw ? String(raw) : null;
}

function estimated1rm(weight: number, reps: number): number {
  return weight * (1 + reps / 30);
}

export const WorkoutAnalyticsPage: React.FC = () => {
  const [timeframe, setTimeframe] = useState<Timeframe>('4w');
  const [sessions, setSessions] = useState<CompletedSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now] = useState(() => new Date());

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const records = await userDataService.getWorkoutRecords();
        const parsed: CompletedSession[] = (Array.isArray(records) ? records : [])
          .filter((record: GenericRecord) => {
            const isComplete = record.status === 'completed' || record.metadata?.sessionStatus === 'completed';
            return Boolean(isComplete && completedAt(record));
          })
          .map((record: GenericRecord) => ({
            id: record._id || record.id || '',
            date: new Date(completedAt(record)!),
            calories:
              finiteNumber(record.metadata?.caloriesBurned) ||
              Math.round(finiteNumber(record.metadata?.durationMinutes) * 8.5),
            exercises: Array.isArray(record.metadata?.exercises) ? record.metadata.exercises : [],
          }))
          .filter((session) => session.id && !Number.isNaN(session.date.getTime()));
        if (active) {
          setSessions(parsed);
          setError(null);
        }
      } catch {
        if (active) setError('Workout history could not be loaded.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const start = windowStart(timeframe, now);
    return sessions.filter((session) => session.date >= start);
  }, [sessions, timeframe, now]);

  const burnTrendData = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const session of filtered) {
      const key = session.date.toDateString();
      byDate.set(key, (byDate.get(key) || 0) + session.calories);
    }
    return Array.from(byDate.entries())
      .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
      .map(([key, calories]) => ({
        date: new Date(key).toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
        calories,
      }));
  }, [filtered]);

  const frequencyData = useMemo(() => {
    const byWeek = new Map<string, number>();
    for (const session of filtered) {
      const start = new Date(session.date);
      start.setDate(start.getDate() - start.getDay());
      const key = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      byWeek.set(key, (byWeek.get(key) || 0) + 1);
    }
    return Array.from(byWeek.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, workouts]) => ({
        week: new Date(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        workouts,
        target: 4,
      }));
  }, [filtered]);

  const strengthProgressionData = useMemo(() => {
    return [...filtered]
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map((session) => {
        const liftValue = (patterns: RegExp[]) => {
          let best = 0;
          for (const exercise of session.exercises) {
            const name = String(exercise?.name || '');
            if (!patterns.some((pattern) => pattern.test(name))) continue;
            for (const set of Array.isArray(exercise?.sets) ? exercise.sets : []) {
              const weight = finiteNumber(set?.weight);
              const reps = finiteNumber(set?.actualReps ?? set?.targetReps, 1);
              if (weight > 0) best = Math.max(best, estimated1rm(weight, reps));
            }
          }
          return Math.round(best * 10) / 10;
        };
        return {
          session: session.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          bench: liftValue([/bench/i, /chest press/i]),
          squat: liftValue([/squat/i, /leg press/i]),
          deadlift: liftValue([/deadlift/i, /hinge/i]),
        };
      });
  }, [filtered]);

  const totalWorkouts = filtered.length;
  const totalCalories = filtered.reduce((sum, session) => sum + session.calories, 0);
  const weekCount = Math.max(1, Math.ceil((now.getTime() - windowStart(timeframe, now).getTime()) / (7 * 24 * 60 * 60 * 1000)));
  const avgFrequency = Math.round((totalWorkouts / weekCount) * 10) / 10;
  const strengthValues = strengthProgressionData.map((point) => Math.max(point.bench, point.squat, point.deadlift)).filter((value) => value > 0);
  const strengthIndex =
    strengthValues.length > 1 && strengthValues[0] > 0
      ? Math.round(((strengthValues[strengthValues.length - 1] - strengthValues[0]) / strengthValues[0]) * 1000) / 10
      : 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Performance Metrics
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Workout Analytics & Trends</h1>
          <p className="text-sm text-[#4A5B53] mt-1">Calculated only from completed workout sessions in the selected period.</p>
        </div>
        <div className="flex items-center gap-1.5 p-1 bg-[#F4F8F6] rounded-2xl border border-[#DDE7E2]">
          {(['4w', '12w', '1y'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTimeframe(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                timeframe === t ? 'bg-white text-[#159B65] shadow-xs' : 'text-[#4A5B53]'
              }`}
            >
              {t === '4w' ? 'Last 4 Weeks' : t === '12w' ? 'Last 3 Months' : 'Year to Date'}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-xs flex items-center gap-2 text-[#26332D]">
          <AlertCircle className="w-4 h-4 text-[#159B65]" /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Workouts', value: loading ? '—' : `${totalWorkouts} Sessions`, icon: Dumbbell, color: '#26332D' },
          { label: 'Avg Weekly Frequency', value: loading ? '—' : `${avgFrequency} Days/Wk`, icon: Calendar, color: '#26332D' },
          { label: 'Total Calories Burned', value: loading ? '—' : `${totalCalories.toLocaleString()} kcal`, icon: Flame, color: '#159B65' },
          {
            label: 'Strength Index',
            value: loading ? '—' : `${strengthIndex >= 0 ? '+' : ''}${strengthIndex}%`,
            icon: Award,
            color: '#159B65',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#4A5B53] uppercase">{kpi.label}</span>
              <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                <kpi.icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-3xl font-black" style={{ color: kpi.color }}>{kpi.value}</span>
              <div className="flex items-center gap-1 text-[11px] font-bold text-[#4A5B53] mt-1">
                <ArrowUpRight className="w-3.5 h-3.5 text-[#159B65]" />
                <span>{kpi.label === 'Avg Weekly Frequency' ? 'Target: 4 sessions/week' : 'Live completed-session data'}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
          <h2 className="text-base font-bold text-[#26332D] mb-1">Caloric Expenditure Over Time</h2>
          <p className="text-xs text-[#4A5B53] mb-4">Daily energy output from completed sessions</p>
          {loading ? (
            <div className="h-64 flex items-center justify-center text-xs text-[#4A5B53] gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-[#159B65]" /> Loading analytics...
            </div>
          ) : burnTrendData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-[#4A5B53]">No completed workouts in this period.</div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={burnTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorBurn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#159B65" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#159B65" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                  <XAxis dataKey="date" stroke="#4A5B53" fontSize={12} tickLine={false} />
                  <YAxis stroke="#4A5B53" fontSize={12} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #DDE7E2' }} />
                  <Area type="monotone" dataKey="calories" name="Calories Burned (kcal)" stroke="#159B65" strokeWidth={3} fill="url(#colorBurn)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
          <h2 className="text-base font-bold text-[#26332D] mb-1">Weekly Training Frequency</h2>
          <p className="text-xs text-[#4A5B53] mb-4">Sessions completed per week vs target</p>
          {frequencyData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-[#4A5B53]">No weekly data in this period.</div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={frequencyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                  <XAxis dataKey="week" stroke="#4A5B53" fontSize={11} tickLine={false} />
                  <YAxis stroke="#4A5B53" fontSize={12} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #DDE7E2' }} />
                  <Bar dataKey="workouts" name="Workouts Logged" fill="#159B65" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm">
        <h2 className="text-base font-bold text-[#26332D] mb-1">Progressive Overload — Compound Lifts (kg)</h2>
        <p className="text-xs text-[#4A5B53] mb-4">Estimated 1RM from logged sets in completed sessions</p>
        {strengthProgressionData.every((point) => point.bench === 0 && point.squat === 0 && point.deadlift === 0) ? (
          <div className="h-64 flex items-center justify-center text-xs text-[#4A5B53]">
            No logged compound-lift weights in this period.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={strengthProgressionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                <XAxis dataKey="session" stroke="#4A5B53" fontSize={12} tickLine={false} />
                <YAxis stroke="#4A5B53" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #DDE7E2' }} />
                <Legend wrapperStyle={{ paddingTop: '10px' }} />
                <Line type="monotone" dataKey="bench" name="Bench Press" stroke="#159B65" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="squat" name="Back Squat" stroke="#26332D" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="deadlift" name="Deadlift" stroke="#4A5B53" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkoutAnalyticsPage;
