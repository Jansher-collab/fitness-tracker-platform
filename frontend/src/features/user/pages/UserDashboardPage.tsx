import React, { useCallback, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import { useNotificationStore } from '../../../store/notificationStore';
import {
  userDataService,
  calculateGoalProgress,
  finiteNumber,
  localDateKey,
  type GenericRecord,
} from '../../../services/userDataService';
import {
  Flame,
  Utensils,
  Dumbbell,
  Droplets,
  Moon,
  Target,
  ArrowUpRight,
  TrendingUp,
  Clock,
  Sparkles,
  ChevronRight,
  Plus,
  Play,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import DashboardTutorialsSection from '../../tutorials/components/DashboardTutorialsSection';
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

export const UserDashboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const { addNotification } = useNotificationStore();

  const [waterIntake, setWaterIntake] = useState(0);
  const [waterGoal, setWaterGoal] = useState(2500);
  const [waterLogsCount, setWaterLogsCount] = useState(0);
  const [calorieBudget, setCalorieBudget] = useState(2000);
  const [savedTdee, setSavedTdee] = useState<number | null>(null);
  const [savedBmr, setSavedBmr] = useState<number | null>(null);
  const [caloriesConsumed, setCaloriesConsumed] = useState(0);
  const [caloriesBurned, setCaloriesBurned] = useState(0);
  const [weeklyData, setWeeklyData] = useState<{ day: string; consumed: number; burned: number }[]>([]);
  const [sleepSummary, setSleepSummary] = useState<{
    durationMinutes: number;
    quality: number;
    bedtime: string;
    wakeTime: string;
    avgMinutes: number;
  } | null>(null);
  const [liveGoals, setLiveGoals] = useState<
    { id: string; title: string; startValue: number; currentValue: number; targetValue: number; unit: string }[]
  >([]);
  const [workoutSnapshot, setWorkoutSnapshot] = useState<{
    title: string;
    timeLabel: string;
    exerciseCount: number;
    durationMinutes: number | null;
    status: string;
  } | null>(null);
  const [nutritionSnapshot, setNutritionSnapshot] = useState<{
    title: string;
    description: string;
    timestamp: string;
  } | null>(null);
  const [progressSnapshot, setProgressSnapshot] = useState<{
    title: string;
    description: string;
    timestamp: string;
  } | null>(null);
  const [sleepGoalMinutes, setSleepGoalMinutes] = useState(480);
  const [sleepReminderTime, setSleepReminderTime] = useState('22:30');
  const [sleepRemindersEnabled, setSleepRemindersEnabled] = useState(true);
  const todayKey = localDateKey();

  const fetchHydration = useCallback(async () => {
    const [{ preferences }, logs] = await Promise.all([
      userDataService.loadPreferences(),
      userDataService.getWaterLogs(),
    ]);
    const goal = finiteNumber(preferences.waterGoalMl, 2500) || 2500;
    const todayLogs = (logs || []).filter(
      (log) => String(log.metadata?.date || '') === todayKey,
    );
    return {
      goal,
      intake: todayLogs.reduce((sum, log) => sum + finiteNumber(log.metadata?.amount), 0),
      count: todayLogs.length,
    };
  }, [todayKey]);

  const loadHydration = async () => {
    try {
      const { goal, intake, count } = await fetchHydration();
      setWaterGoal(goal);
      setWaterIntake(intake);
      setWaterLogsCount(count);
    } catch {
      // Keep truthful zeros rather than showing fabricated hydration values.
      setWaterIntake(0);
      setWaterLogsCount(0);
    }
  };

  const fetchLiveGoals = async () => {
    const records: GenericRecord[] = await userDataService.getGoals();
    return records
      .filter((record) => record.metadata?.currentValue !== undefined)
      .slice(0, 2)
      .map((record) => ({
        id: String(record._id || record.id || ''),
        title: String(record.title || record.name || 'Fitness goal'),
        startValue: finiteNumber(
          record.metadata?.startValue,
          finiteNumber(record.metadata?.currentValue)
        ),
        currentValue: finiteNumber(record.metadata?.currentValue),
        targetValue: finiteNumber(record.metadata?.targetValue),
        unit: String(record.metadata?.unit || ''),
      }));
  };

  useEffect(() => {
    let active = true;
    fetchHydration()
      .then(({ goal, intake, count }) => {
        if (!active) return;
        setWaterGoal(goal);
        setWaterIntake(intake);
        setWaterLogsCount(count);
      })
      .catch(() => {
        // Keep truthful zeros rather than showing fabricated hydration values.
        if (!active) return;
        setWaterIntake(0);
        setWaterLogsCount(0);
      });
    fetchLiveGoals()
      .then((goals) => {
        if (active) setLiveGoals(goals);
      })
      .catch(() => {
        if (active) setLiveGoals([]);
      });
    return () => {
      active = false;
    };
  }, [fetchHydration]);

  const fetchEnergySummary = useCallback(async () => {
    const [{ preferences }, nutritionLogs, workoutRecords] = await Promise.all([
      userDataService.loadPreferences(),
      userDataService.getNutritionLogs(),
      userDataService.getWorkoutRecords(),
    ]);
    const calorieBudgetValue = finiteNumber(preferences.calorieTarget, 2000) || 2000;
    const tdee = finiteNumber(preferences.calculatedTdee, 0);
    const bmr = finiteNumber(preferences.calculatedBmr, 0);

    const consumedByDay = new Map<string, number>();
    for (const log of Array.isArray(nutritionLogs) ? nutritionLogs : []) {
      const date = String(log.metadata?.date || '');
      if (!date) continue;
      consumedByDay.set(date, (consumedByDay.get(date) || 0) + finiteNumber(log.metadata?.calories));
    }

    const burnedByDay = new Map<string, number>();
    for (const record of Array.isArray(workoutRecords) ? workoutRecords : []) {
      const isComplete = record.status === 'completed' || record.metadata?.sessionStatus === 'completed';
      const rawDate = record.metadata?.completedAt || record.updatedAt;
      if (!isComplete || !rawDate) continue;
      const completed = new Date(String(rawDate));
      if (Number.isNaN(completed.getTime())) continue;
      const calories =
        finiteNumber(record.metadata?.caloriesBurned) ||
        Math.round(finiteNumber(record.metadata?.durationMinutes) * 8.5);
      const date = localDateKey(completed);
      burnedByDay.set(date, (burnedByDay.get(date) || 0) + calories);
    }

    const days: { day: string; consumed: number; burned: number }[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      const key = localDateKey(date);
      days.push({
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        consumed: Math.round(consumedByDay.get(key) || 0),
        burned: Math.round(burnedByDay.get(key) || 0),
      });
    }

    const scheduledWorkout = (Array.isArray(workoutRecords) ? workoutRecords : [])
      .filter((record) => {
        const metadata = record.metadata || {};
        const scheduledDate = String(metadata.scheduledDate || metadata.date || '').slice(0, 10);
        return scheduledDate === todayKey;
      })
      .sort((a, b) =>
        String(a.metadata?.scheduledTime || '').localeCompare(String(b.metadata?.scheduledTime || '')),
      )[0];
    let nextWorkoutSnapshot: {
      title: string;
      timeLabel: string;
      exerciseCount: number;
      durationMinutes: number | null;
      status: string;
    } | null = null;
    if (scheduledWorkout) {
      const metadata = scheduledWorkout.metadata || {};
      const duration = finiteNumber(metadata.durationMinutes, 0);
      nextWorkoutSnapshot = {
        title: String(scheduledWorkout.title || scheduledWorkout.name || 'Scheduled workout'),
        timeLabel: metadata.scheduledTime
          ? `Scheduled for ${String(metadata.scheduledTime)}`
          : 'Time not set',
        exerciseCount: Array.isArray(metadata.exercises) ? metadata.exercises.length : 0,
        durationMinutes: duration > 0 ? duration : null,
        status: String(scheduledWorkout.status || 'pending'),
      };
    }

    const nutritionEntries = (Array.isArray(nutritionLogs) ? nutritionLogs : []).sort((a, b) =>
      String(b.metadata?.date || '').localeCompare(String(a.metadata?.date || '')) ||
      String(b.createdAt || '').localeCompare(String(a.createdAt || '')),
    );
    const latestNutrition = nutritionEntries[0];
    let nextNutritionSnapshot: {
      title: string;
      description: string;
      timestamp: string;
    } | null = null;
    if (latestNutrition) {
      const calories = finiteNumber(latestNutrition.metadata?.calories, 0);
      nextNutritionSnapshot = {
        title: String(latestNutrition.title || latestNutrition.name || 'Nutrition entry'),
        description: calories > 0 ? `${Math.round(calories)} kcal logged` : 'Saved nutrition entry',
        timestamp: String(latestNutrition.metadata?.date || '').slice(0, 10) || 'Recently',
      };
    }

    return {
      calorieBudget: calorieBudgetValue,
      tdee: tdee > 0 ? tdee : null,
      bmr: bmr > 0 ? bmr : null,
      consumed: Math.round(consumedByDay.get(todayKey) || 0),
      burned: Math.round(burnedByDay.get(todayKey) || 0),
      weekly: days,
      workoutSnapshot: nextWorkoutSnapshot,
      nutritionSnapshot: nextNutritionSnapshot,
    };
  }, [todayKey]);

  useEffect(() => {
    let active = true;
    fetchEnergySummary()
      .then((summary) => {
        if (!active) return;
        setCalorieBudget(summary.calorieBudget);
        setSavedTdee(summary.tdee);
        setSavedBmr(summary.bmr);
        setCaloriesConsumed(summary.consumed);
        setCaloriesBurned(summary.burned);
        setWeeklyData(summary.weekly);
        setWorkoutSnapshot(summary.workoutSnapshot);
        setNutritionSnapshot(summary.nutritionSnapshot);
      })
      .catch(() => {
        // Keep truthful zeros if live records are unavailable.
        if (!active) return;
        setCaloriesConsumed(0);
        setCaloriesBurned(0);
      });
    return () => {
      active = false;
    };
  }, [fetchEnergySummary]);

  const fetchProgressSummary = useCallback(async () => {
    const [records, { preferences }] = await Promise.all([
      userDataService.getProgressRecords(),
      userDataService.loadPreferences(),
    ]);
    const measurements = (Array.isArray(records) ? records : [])
      .filter(
        (record) =>
          record.metadata?.recordType === 'measurement' ||
          (Boolean(record.metadata?.date) && record.metadata?.weight !== undefined),
      )
      .map((record) => ({
        date: String(record.metadata?.date || '').slice(0, 10),
        weight: finiteNumber(record.metadata?.weight, 0),
      }))
      .filter((item) => item.date && item.weight > 0)
      .sort((a, b) => b.date.localeCompare(a.date));

    const latest = measurements[0];
    let nextProgressSnapshot: { title: string; description: string; timestamp: string } | null = null;
    if (latest) {
      const previous = measurements[1];
      const delta = previous ? latest.weight - previous.weight : null;
      const deltaLabel =
        delta === null ? '' : ` (${delta >= 0 ? '+' : ''}${delta.toFixed(1)} kg from previous)`;
      nextProgressSnapshot = {
        title: 'Latest Weigh-in Recorded',
        description: `${latest.weight.toFixed(1)} kg${deltaLabel}`,
        timestamp: `Recorded ${latest.date}`,
      };
    }

    const goalMinutes = finiteNumber(preferences.sleepGoalMinutes, 480);
    return {
      progressSnapshot: nextProgressSnapshot,
      sleepGoalMinutes: goalMinutes > 0 ? goalMinutes : 480,
      sleepReminderTime: String(preferences.sleepBedtimeReminder || '22:30'),
      sleepRemindersEnabled: preferences.sleepRemindersEnabled !== false,
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchProgressSummary()
      .then((summary) => {
        if (!active) return;
        setProgressSnapshot(summary.progressSnapshot);
        setSleepGoalMinutes(summary.sleepGoalMinutes);
        setSleepReminderTime(summary.sleepReminderTime);
        setSleepRemindersEnabled(summary.sleepRemindersEnabled);
      })
      .catch(() => {
        if (active) setProgressSnapshot(null);
      });
    return () => {
      active = false;
    };
  }, [fetchProgressSummary]);

  const fetchSleepSummary = useCallback(async () => {
    const logs = await userDataService.getSleepLogs();
    const parsed = (Array.isArray(logs) ? logs : []).map((log) => ({
      date: String(log.metadata?.date || ''),
      durationMinutes: Math.round(finiteNumber(log.metadata?.durationMinutes)),
      quality: Math.round(finiteNumber(log.metadata?.quality, 3)),
      bedtime: String(log.metadata?.bedtime || ''),
      wakeTime: String(log.metadata?.wakeTime || ''),
    })).sort((a, b) => b.date.localeCompare(a.date));
    if (parsed.length === 0) {
      return null;
    }
    const recent = parsed.slice(0, 7);
    return {
      ...recent[0],
      avgMinutes: recent.reduce((sum, log) => sum + log.durationMinutes, 0) / recent.length,
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchSleepSummary()
      .then((summary) => {
        if (active) setSleepSummary(summary);
      })
      .catch(() => {
        if (active) setSleepSummary(null);
      });
    return () => {
      active = false;
    };
  }, [fetchSleepSummary]);

  // Dynamic Rule-Based Suggestions
  const userLevel = user?.fitnessLevel || 'intermediate';
  const userGoal = user?.fitnessGoals?.[0] || 'Muscle Building';

  const workoutSuggestions: Record<string, { title: string; focus: string; duration: string; level: string }> = {
    beginner: {
      title: 'Full Body Activation & Mobility',
      focus: 'Bodyweight squats, push-ups on knees, glute bridges, plank hold',
      duration: '35 mins',
      level: 'Beginner Friendly',
    },
    intermediate: {
      title: 'Upper Body Hypertrophy & Power',
      focus: 'Barbell bench press, bent-over rows, overhead press, bicep curls',
      duration: '50 mins',
      level: 'Recommended For You',
    },
    advanced: {
      title: 'Heavy Compound Push/Pull Super-Set',
      focus: 'Deficit deadlifts, weighted pull-ups, incline dumbbell press, dips',
      duration: '65 mins',
      level: 'High Intensity',
    },
    athlete: {
      title: 'Explosive Olympic & Conditioning Circuit',
      focus: 'Power cleans, box jumps, sled pushes, 400m intervals',
      duration: '70 mins',
      level: 'Elite Training',
    },
  };

  const mealSuggestions: Record<string, { title: string; calories: number; protein: number; carbs: number; fats: number; desc: string }> = {
    'Weight Loss': {
      title: 'Zesty Lemon Herb Salmon Bowl',
      calories: 460,
      protein: 42,
      carbs: 28,
      fats: 16,
      desc: 'Pan-seared Atlantic salmon over cauliflower rice, steamed asparagus, and avocado cream.',
    },
    'Muscle Building': {
      title: 'Anabolic Grilled Steak & Sweet Potato Mash',
      calories: 680,
      protein: 54,
      carbs: 65,
      fats: 18,
      desc: 'Prime sirloin with cinnamon-spiced roasted sweet potatoes and garlic greens.',
    },
    Endurance: {
      title: 'Quinoa Power Bowl with Grilled Chicken',
      calories: 590,
      protein: 45,
      carbs: 72,
      fats: 12,
      desc: 'Tri-color quinoa, grilled organic chicken, roasted chickpeas, and tahini drizzle.',
    },
  };

  const currentWorkoutSuggestion = workoutSuggestions[userLevel] || workoutSuggestions.intermediate;
  const currentMealSuggestion = mealSuggestions[userGoal] || mealSuggestions['Muscle Building'];

  // Calorie calculations from saved target + live nutrition/workout logs
  const netCalories = caloriesConsumed - caloriesBurned;
  const sleepGoalLabel = `${(sleepGoalMinutes / 60).toFixed(sleepGoalMinutes % 60 === 0 ? 0 : 1)}h`;
  const activityItems = [
    ...(nutritionSnapshot
      ? [
          {
            id: 'nutrition',
            icon: Utensils,
            title: nutritionSnapshot.title,
            description: nutritionSnapshot.description,
            timestamp: nutritionSnapshot.timestamp,
          },
        ]
      : []),
    {
      id: 'hydration',
      icon: Droplets,
      title: 'Hydration Intake Logged',
      description:
        waterLogsCount > 0
          ? `${waterIntake.toLocaleString()} ml across ${waterLogsCount} entries today`
          : 'No water logged today yet',
      timestamp: 'Today',
    },
    ...(progressSnapshot
      ? [
          {
            id: 'progress',
            icon: TrendingUp,
            title: progressSnapshot.title,
            description: progressSnapshot.description,
            timestamp: progressSnapshot.timestamp,
          },
        ]
      : []),
  ];

  const handleAddWater = async (amount: number) => {
    try {
      await userDataService.addWaterLog(amount);
      await loadHydration();
      addNotification({ type: 'success', message: `Added ${amount} ml water to your hydration log.` });
    } catch {
      addNotification({ type: 'error', message: 'The water entry could not be saved.' });
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
              Daily Overview
            </span>
            <span className="text-xs text-[#4A5B53]">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">
            Welcome back,{' '}
            {user?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'there'}!{' '}
            <Sparkles className="inline w-6 h-6 text-[#159B65] align-text-bottom" />
          </h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Your dashboard shows only records saved to your account.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <Link
            to="/user/active-timer"
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#159B65] text-white text-xs font-bold shadow-md hover:bg-[#159B65] transition-colors"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Start Active Workout</span>
          </Link>
          <Link
            to="/user/nutrition"
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs font-bold text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
          >
            <Utensils className="w-4 h-4 text-[#159B65]" />
            <span>Log Meal</span>
          </Link>
        </div>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Calories Card */}
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#4A5B53] uppercase">Calories Net</span>
            <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-[#26332D]">{netCalories}</span>
              <span className="text-xs text-[#4A5B53]">/ {calorieBudget} kcal</span>
            </div>
            <div className="w-full bg-[#F4F8F6] h-2 rounded-full mt-3 overflow-hidden">
              <div
                className="bg-[#159B65] h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (netCalories / calorieBudget) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-[#4A5B53] mt-2">
              <span>Consumed: {caloriesConsumed}</span>
              <span>Burned: {caloriesBurned}</span>
            </div>
          </div>
        </div>

        {/* Workout Summary Card */}
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#4A5B53] uppercase">Today's Workout</span>
            <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <Dumbbell className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            {workoutSnapshot ? (
              <>
                <p className="text-base font-bold text-[#26332D] truncate">{workoutSnapshot.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                    {workoutSnapshot.timeLabel}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px] text-[#4A5B53] mt-3 pt-2 border-t border-[#DDE7E2]">
                  <span>
                    {workoutSnapshot.exerciseCount} exercise
                    {workoutSnapshot.exerciseCount === 1 ? '' : 's'}
                  </span>
                  <span>
                    {workoutSnapshot.durationMinutes
                      ? `Est. ${workoutSnapshot.durationMinutes} mins`
                      : 'Duration not set'}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#4A5B53]">No workout scheduled for today.</p>
            )}
          </div>
        </div>

        {/* Water Intake Card */}
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#4A5B53] uppercase">Hydration</span>
            <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <Droplets className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-2xl font-black text-[#26332D]">{waterIntake}</span>
                <span className="text-xs text-[#4A5B53]"> / {waterGoal} ml</span>
              </div>
              <button
                onClick={() => handleAddWater(250)}
                className="p-1.5 rounded-lg bg-[#EBF7F1] hover:bg-[#EBF7F1] text-[#159B65] transition-colors"
                title="Quick add +250ml"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="w-full bg-[#F4F8F6] h-2 rounded-full mt-3 overflow-hidden">
              <div
                className="bg-[#159B65] h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (waterIntake / waterGoal) * 100)}%` }}
              />
            </div>
            <p className={`mt-2 text-[10px] text-[#4A5B53] ${waterGoal - waterIntake <= 0 ? 'flex items-center gap-1 text-[#159B65]' : ''}`}>
              {waterGoal - waterIntake > 0
                ? `${waterGoal - waterIntake} ml remaining`
                : <><CheckCircle2 className="w-3.5 h-3.5" /> Goal achieved!</>}
            </p>
          </div>
        </div>

        {/* Sleep Summary Card */}
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#4A5B53] uppercase">Sleep Score</span>
            <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <Moon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-[#26332D]">
                {sleepSummary
                  ? `${Math.floor(sleepSummary.durationMinutes / 60)}h ${sleepSummary.durationMinutes % 60}m`
                  : 'No logs yet'}
              </span>
              {sleepSummary && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                  {sleepSummary.quality * 20}% Quality
                </span>
              )}
            </div>
            {sleepSummary ? (
              <>
                <p className="text-xs text-[#4A5B53] mt-2">
                  Bedtime: {sleepSummary.bedtime} • Woke: {sleepSummary.wakeTime}
                </p>
                <p className="flex items-center gap-1 text-[10px] text-[#159B65] font-medium mt-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {Math.round(sleepSummary.durationMinutes - sleepSummary.avgMinutes) >= 0 ? '+' : ''}
                  {Math.round(sleepSummary.durationMinutes - sleepSummary.avgMinutes)}m vs recent average
                </p>
              </>
            ) : (
              <p className="text-xs text-[#4A5B53] mt-2">Log sleep to see your recovery summary.</p>
            )}
          </div>
        </div>
      </div>

      <DashboardTutorialsSection />

      {/* Charts & Goals Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Activity Bar Chart (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#26332D]">Weekly Activity Overview</h2>
              <p className="text-xs text-[#4A5B53]">Calories consumed vs burned over the past 7 days</p>
            </div>
            <Link
              to="/user/workout-analytics"
              className="text-xs font-bold text-[#159B65] hover:underline flex items-center gap-1"
            >
              <span>Analytics</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                <XAxis dataKey="day" stroke="#4A5B53" fontSize={12} tickLine={false} />
                <YAxis stroke="#4A5B53" fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px solid #DDE7E2',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '10px' }} />
                <Bar dataKey="consumed" name="Consumed (kcal)" fill="#DDE7E2" radius={[6, 6, 0, 0]} />
                <Bar dataKey="burned" name="Burned (kcal)" fill="#159B65" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active Fitness Goals Progress (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#26332D]">Fitness Goal Progress</h2>
                <p className="text-xs text-[#4A5B53]">Active targets & milestones</p>
              </div>
              <Link
                to="/user/fitness-goals"
                className="text-xs font-bold text-[#159B65] hover:underline flex items-center gap-1"
              >
                <span>View All</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-4">
              {liveGoals.length === 0 && (
                <div className="p-3.5 rounded-2xl bg-[#F4F8F6] border border-dashed border-[#DDE7E2] text-xs text-[#4A5B53]">
                  No saved fitness goals yet. Create one to see it here.
                </div>
              )}
              {liveGoals.map((goal) => {
                const progress = calculateGoalProgress({
                  startValue: goal.startValue,
                  currentValue: goal.currentValue,
                  targetValue: goal.targetValue,
                });
                return (
                  <div key={goal.id} className="p-3.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]">
                    <div className="flex justify-between items-center text-xs gap-2">
                      <span className="font-bold text-[#26332D] truncate">{goal.title}</span>
                      <span className="font-extrabold text-[#159B65]">{progress.progressPercentage}%</span>
                    </div>
                    <div className="w-full bg-white h-2 rounded-full mt-2 overflow-hidden">
                      <div
                        className="bg-[#159B65] h-full rounded-full"
                        style={{ width: `${progress.progressPercentage}%` }}
                      />
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-[#4A5B53] mt-2 gap-2">
                      <span>Current: {progress.currentValue} {goal.unit}</span>
                      <span>
                        {progress.completed
                          ? 'Completed'
                          : `${progress.remainingValue} ${goal.unit} to go`}
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Goal 3 */}
              <div className="p-3.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-[#26332D]">Daily Hydration: {waterGoal.toLocaleString()} ml</span>
                  <span className="font-extrabold text-[#159B65]">
                    {waterGoal > 0 ? Math.min(100, Math.round((waterIntake / waterGoal) * 100)) : 0}%
                  </span>
                </div>
                <div className="w-full bg-[#F4F8F6] h-2 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-[#159B65] h-full rounded-full"
                    style={{
                      width: `${waterGoal > 0 ? Math.min(100, Math.round((waterIntake / waterGoal) * 100)) : 0}%`,
                    }}
                  />
                </div>
                <div className="flex justify-between items-center text-[10px] text-[#4A5B53] mt-2">
                  <span>Logged: {waterIntake.toLocaleString()} ml</span>
                  <span>
                    {waterIntake > waterGoal
                      ? `${(waterIntake - waterGoal).toLocaleString()} ml over goal`
                      : `${(waterGoal - waterIntake).toLocaleString()} ml to daily goal`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-2 border-t border-[#DDE7E2]">
            <Link
              to="/user/fitness-goals"
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-dashed border-[#159B65] text-xs font-bold text-[#159B65] hover:bg-[#EBF7F1] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Goal</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Smart Rule-Based Suggestions Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Smart Workout Suggestion */}
        <div className="bg-gradient-to-br from-white to-[#F4F8F6] rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">
                Smart Workout Suggestion
              </span>
            </div>
            <h3 className="text-base font-bold text-[#26332D]">{currentWorkoutSuggestion.title}</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              Based on your <strong className="capitalize text-[#26332D]">{userLevel}</strong> level and muscle recovery index.
            </p>
            <div className="mt-3 p-3 bg-white rounded-xl border border-[#DDE7E2] text-xs text-[#4A5B53] space-y-1">
              <p className="font-semibold text-[#26332D]">Key Exercises:</p>
              <p className="line-clamp-2">{currentWorkoutSuggestion.focus}</p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDE7E2] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4A5B53]">{currentWorkoutSuggestion.duration}</span>
            <Link
              to="/user/active-timer"
              className="text-xs font-bold text-[#159B65] hover:underline flex items-center gap-1"
            >
              <span>Start Routine</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Smart Meal Suggestion */}
        <div className="bg-gradient-to-br from-white to-[#F4F8F6] rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                <Utensils className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">
                Smart Meal Suggestion
              </span>
            </div>
            <h3 className="text-base font-bold text-[#26332D]">{currentMealSuggestion.title}</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">{currentMealSuggestion.desc}</p>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center">
              <div className="p-2 bg-white rounded-xl border border-[#DDE7E2]">
                <span className="block text-[10px] text-[#4A5B53]">Calories</span>
                <span className="text-xs font-bold text-[#26332D]">{currentMealSuggestion.calories}</span>
              </div>
              <div className="p-2 bg-white rounded-xl border border-[#DDE7E2]">
                <span className="block text-[10px] text-[#4A5B53]">Protein</span>
                <span className="text-xs font-bold text-[#159B65]">{currentMealSuggestion.protein}g</span>
              </div>
              <div className="p-2 bg-white rounded-xl border border-[#DDE7E2]">
                <span className="block text-[10px] text-[#4A5B53]">Carbs</span>
                <span className="text-xs font-bold text-[#159B65]">{currentMealSuggestion.carbs}g</span>
              </div>
              <div className="p-2 bg-white rounded-xl border border-[#DDE7E2]">
                <span className="block text-[10px] text-[#4A5B53]">Fats</span>
                <span className="text-xs font-bold text-[#159B65]">{currentMealSuggestion.fats}g</span>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDE7E2] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4A5B53]">Aligned with {userGoal}</span>
            <Link
              to="/user/meal-planner"
              className="text-xs font-bold text-[#159B65] hover:underline flex items-center gap-1"
            >
              <span>Add to Plan</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Rule-Based Calorie Goal Suggestion */}
        <div className="bg-gradient-to-br from-white to-[#F4F8F6] rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                <Target className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">
                Calorie Goal Suggestion
              </span>
            </div>
            <h3 className="text-base font-bold text-[#26332D]">
              Your Saved Target: {calorieBudget.toLocaleString()} kcal/day
            </h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              {savedTdee
                ? `Based on your saved TDEE (${savedTdee.toLocaleString()} kcal). Update biometrics or goals in Health Calculators to recalculate this target.`
                : 'Save your biometrics and targets in Health Calculators to see a personalized recommendation here.'}
            </p>
            <div className="mt-3 p-3 bg-white rounded-xl border border-[#DDE7E2] space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#4A5B53]">Estimated BMR:</span>
                <span className="font-bold text-[#26332D]">
                  {savedBmr ? `${savedBmr.toLocaleString()} kcal` : 'Not saved yet'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4A5B53]">Maintenance (TDEE):</span>
                <span className="font-bold text-[#26332D]">
                  {savedTdee ? `${savedTdee.toLocaleString()} kcal` : 'Not saved yet'}
                </span>
              </div>
              <div className="flex justify-between text-[#159B65] font-semibold">
                <span>Difference from TDEE:</span>
                <span>{savedTdee ? `${calorieBudget - savedTdee > 0 ? '+' : ''}${calorieBudget - savedTdee} kcal/day` : '—'}</span>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDE7E2] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4A5B53]">Healthy Weight Loss</span>
            <Link
              to="/user/health-calculators"
              className="text-xs font-bold text-[#159B65] hover:underline flex items-center gap-1"
            >
              <span>Recalculate</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Upcoming Reminders & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Reminders */}
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#26332D] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#159B65]" />
              <span>Upcoming Reminders</span>
            </h2>
            <Link to="/user/notifications" className="text-xs font-bold text-[#159B65] hover:underline">
              Manage Reminders
            </Link>
          </div>
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                  <Dumbbell className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-[#26332D]">
                    {workoutSnapshot ? 'Scheduled Workout' : 'Workout Plan'}
                  </h4>
                  <p className="text-[11px] text-[#4A5B53] truncate">
                    {workoutSnapshot
                      ? `${workoutSnapshot.title} — ${workoutSnapshot.timeLabel}`
                      : 'No workout scheduled for today.'}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#EBF7F1] text-[#159B65]">
                {workoutSnapshot ? workoutSnapshot.status : 'None'}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                  <Droplets className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#26332D]">Drink Water</h4>
                  <p className="text-[11px] text-[#4A5B53]">
                    {waterIntake >= waterGoal
                      ? 'Daily hydration goal achieved'
                      : `${(waterGoal - waterIntake).toLocaleString()} ml remaining today`}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#EBF7F1] text-[#159B65]">
                Today
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                  <Moon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#26332D]">Wind-Down Sleep Alert</h4>
                  <p className="text-[11px] text-[#4A5B53]">
                    {sleepRemindersEnabled
                      ? `Target bedtime is ${sleepReminderTime} for ${sleepGoalLabel} rest`
                      : 'Sleep reminders are turned off.'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#EBF7F1] text-[#159B65]">
                {sleepRemindersEnabled ? sleepReminderTime : 'Off'}
              </span>
            </div>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#26332D] flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#159B65]" />
              <span>Recent Activity Feed</span>
            </h2>
            <Link to="/user/progress" className="text-xs font-bold text-[#159B65] hover:underline">
              View History
            </Link>
          </div>
          <div className="space-y-3">
            {activityItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 p-3 rounded-2xl hover:bg-[#F4F8F6] transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#26332D]">{item.title}</p>
                    <p className="text-[11px] text-[#4A5B53]">{item.description}</p>
                    <span className="text-[10px] text-[#4A5B53]">{item.timestamp}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboardPage;
