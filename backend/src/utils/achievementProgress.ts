/** Derives user achievement state from live activity records; never trusts seeded progress. */
import mongoose from 'mongoose';

const DAY_MS = 86_400_000;

export interface AchievementSummary {
  totalXp: number;
  unlockedCount: number;
  totalBadges: number;
  currentStreak: number;
  longestStreak: number;
  completedWorkouts: number;
}

function finite(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function dateKey(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return null;
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function keyToTime(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

function timeToKey(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

function uniqueSortedDates(values: unknown[]): string[] {
  const keys = values
    .map(dateKey)
    .filter((key): key is string => Boolean(key))
    .sort()
    .filter((key, index, all) => key !== all[index - 1]);
  return keys;
}

function longestStreak(keys: string[]): number {
  let longest = 0;
  let run = 0;
  let previous: number | null = null;
  for (const key of keys) {
    const current = keyToTime(key);
    run = previous !== null && current === previous + DAY_MS ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = current;
  }
  return longest;
}

function currentStreak(keys: string[]): number {
  if (keys.length === 0) return 0;
  const today = timeToKey(Date.now());
  const yesterday = timeToKey(Date.now() - DAY_MS);
  const anchor = keys.includes(today) ? today : keys.includes(yesterday) ? yesterday : null;
  if (!anchor) return 0;

  let count = 0;
  let cursor = keyToTime(anchor);
  while (keys.includes(timeToKey(cursor))) {
    count += 1;
    cursor -= DAY_MS;
  }
  return count;
}

interface DerivedState {
  unlocked: boolean;
  progress: number;
  maxProgress: number;
  unlockedAt?: string;
  requirement: string;
}

function deriveState(
  record: any,
  metrics: {
    completedWorkouts: number;
    lastCompletedWorkoutDate?: string;
    activityDates: string[];
    bestStreak: number;
    goalProgress: number;
    completedGoalDate?: string;
    hydrationStreak: number;
    lastHydrationDate?: string;
    userId: string;
  }
): DerivedState {
  const metadata = record?.metadata && typeof record.metadata === 'object' ? record.metadata : {};
  const titleText = String(record?.name || record?.title || '');
  const name = titleText.toLowerCase();
  const namedTargetMatch = titleText.replace(/-/g, ' ').match(/\b(\d+)\s*(?:day|days|workout|workouts)\b/i);
  const namedTarget = namedTargetMatch ? Number(namedTargetMatch[1]) : null;
  const maxProgress = Math.max(
    1,
    Math.floor(finite(metadata.maxProgress, namedTarget && namedTarget > 0 ? namedTarget : 1))
  );

  if (name.includes('first workout')) {
    return {
      unlocked: metrics.completedWorkouts >= 1,
      progress: Math.min(1, metrics.completedWorkouts),
      maxProgress: 1,
      unlockedAt: metrics.completedWorkouts >= 1 ? metrics.lastCompletedWorkoutDate : undefined,
      requirement: 'Log one completed workout.',
    };
  }

  if (name.includes('streak')) {
    const unlocked = metrics.bestStreak >= maxProgress;
    return {
      unlocked,
      progress: Math.min(maxProgress, metrics.bestStreak),
      maxProgress,
      unlockedAt: unlocked ? metrics.activityDates[metrics.activityDates.length - 1] : undefined,
      requirement:
        maxProgress === 1
          ? 'Log activity on one day.'
          : `Log activity on ${maxProgress} consecutive days.`,
    };
  }

  if (name.includes('century') || name.includes('100 workouts')) {
    return {
      unlocked: metrics.completedWorkouts >= maxProgress,
      progress: Math.min(maxProgress, metrics.completedWorkouts),
      maxProgress,
      unlockedAt: metrics.completedWorkouts >= maxProgress ? metrics.lastCompletedWorkoutDate : undefined,
      requirement: `Complete ${maxProgress} logged workouts.`,
    };
  }

  if (name.includes('goal crusher') || name.includes('target weight')) {
    return {
      unlocked: metrics.goalProgress >= 100,
      progress: Math.min(100, Math.max(0, Math.round(metrics.goalProgress))),
      maxProgress: 100,
      unlockedAt: metrics.goalProgress >= 100 ? metrics.completedGoalDate : undefined,
      requirement: 'Reach 100% of a saved fitness goal.',
    };
  }

  if (name.includes('hydration') || name.includes('water')) {
    return {
      unlocked: metrics.hydrationStreak >= maxProgress,
      progress: Math.min(maxProgress, metrics.hydrationStreak),
      maxProgress,
      unlockedAt: metrics.hydrationStreak >= maxProgress ? metrics.lastHydrationDate : undefined,
      requirement:
        maxProgress === 1
          ? 'Meet your daily water target.'
          : `Meet your daily water target for ${maxProgress} consecutive days.`,
    };
  }

  // Unknown platform definitions stay locked; user-owned records can be evaluated directly.
  const isUserRecord = Boolean(record?.userId && String(record.userId) === metrics.userId);
  const storedProgress = isUserRecord ? Math.max(0, Math.floor(finite(metadata.progress, 0))) : 0;
  const unlocked = isUserRecord && Boolean(metadata.unlocked);
  return {
    unlocked,
    progress: Math.min(maxProgress, storedProgress),
    maxProgress,
    unlockedAt: unlocked ? metadata.unlockedAt || metadata.unlockedDate : undefined,
    requirement: String(metadata.requirement || 'Complete the requirement to unlock this badge.'),
  };
}

export async function deriveAchievementStates(
  userId: string,
  records: any[]
): Promise<{ achievements: any[]; summary: AchievementSummary }> {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('Database connection is not available for achievement derivation.');
  }
  const objectId = new mongoose.Types.ObjectId(userId);
  const [workouts, waters, sleeps, nutritionLogs, goals, profile] = await Promise.all([
    db.collection('workouts').find(
      { userId: objectId },
      { projection: { status: 1, metadata: 1, createdAt: 1, updatedAt: 1 } }
    ).toArray(),
    db.collection('water_logs').find(
      { userId: objectId },
      { projection: { metadata: 1, createdAt: 1, updatedAt: 1 } }
    ).toArray(),
    db.collection('sleep_logs').find(
      { userId: objectId },
      { projection: { metadata: 1, createdAt: 1, updatedAt: 1 } }
    ).toArray(),
    db.collection('nutrition_logs').find(
      { userId: objectId },
      { projection: { metadata: 1, createdAt: 1, updatedAt: 1 } }
    ).toArray(),
    db.collection('fitness_goals').find(
      { userId: objectId },
      { projection: { name: 1, title: 1, status: 1, metadata: 1, createdAt: 1, updatedAt: 1 } }
    ).toArray(),
    db.collection('users').findOne(
      { _id: objectId },
      { projection: { metadata: 1 } }
    ),
  ]);

  const completedWorkouts = workouts.filter(
    (workout: any) => String(workout.status || '').toLowerCase() === 'completed'
  );
  const completedDates = uniqueSortedDates(
    completedWorkouts.map((workout: any) => workout.metadata?.scheduledDate || workout.metadata?.date || workout.createdAt)
  );
  const activityDates = uniqueSortedDates([
    ...completedWorkouts.map((workout: any) => workout.metadata?.scheduledDate || workout.metadata?.date || workout.createdAt),
    ...waters.map((log: any) => log.metadata?.date || log.createdAt),
    ...sleeps.map((log: any) => log.metadata?.date || log.createdAt),
    ...nutritionLogs.map((log: any) => log.metadata?.date || log.createdAt),
  ]);
  const bestStreak = longestStreak(activityDates);

  const goalProgress = goals.reduce((max: number, goal: any) => {
    const completed = goal.metadata?.completed || String(goal.status || '').toLowerCase() === 'completed';
    return Math.max(max, completed ? 100 : finite(goal.metadata?.progressPercentage, 0));
  }, 0);
  const completedGoal = goals.find(
    (goal: any) =>
      goal.metadata?.completed || String(goal.status || '').toLowerCase() === 'completed'
  );

  const hydrationGoal = goals.find((goal: any) =>
    /water|hydration/i.test(String(goal.metadata?.category || goal.name || goal.title || ''))
  );
  const hydrationTarget = Math.max(
    1,
    finite(hydrationGoal?.metadata?.targetValue, finite((profile as any)?.metadata?.waterTargetMl, 2500))
  );
  const hydrationDates = uniqueSortedDates(
    waters
      .filter((log: any) => finite(log.metadata?.amount, 0) >= hydrationTarget)
      .map((log: any) => log.metadata?.date || log.createdAt)
  );
  const hydrationStreak = longestStreak(hydrationDates);

  const metrics = {
    completedWorkouts: completedWorkouts.length,
    lastCompletedWorkoutDate: completedDates[completedDates.length - 1],
    activityDates,
    bestStreak,
    goalProgress,
    completedGoalDate: completedGoal ? dateKey(completedGoal.updatedAt || completedGoal.createdAt) || undefined : undefined,
    hydrationStreak,
    lastHydrationDate: hydrationDates[hydrationDates.length - 1],
    userId,
  };

  // Prefer global templates over duplicate user-owned records so XP cannot be inflated by
  // a repeated title. Unique user-owned definitions are still evaluated normally.
  const isTemplate = (record: any): boolean => {
    const metadata = record?.metadata && typeof record.metadata === 'object' ? record.metadata : {};
    return Boolean(metadata.isPlatformTemplate) || !record?.userId;
  };
  const ordered = [...records].sort((a: any, b: any) => {
    const aTemplate = isTemplate(a) ? 1 : 0;
    const bTemplate = isTemplate(b) ? 1 : 0;
    return bTemplate - aTemplate;
  });
  const seen = new Set<string>();
  const achievements: any[] = [];
  let totalXp = 0;
  let unlockedCount = 0;

  for (const record of ordered) {
    const raw = typeof record?.toObject === 'function' ? record.toObject() : { ...record };
    const metadata = raw.metadata && typeof raw.metadata === 'object' ? raw.metadata : {};
    const title = String(raw.name || raw.title || 'Milestone');
    const key = title.trim().toLowerCase() || String(raw._id || '');
    if (seen.has(key)) continue;
    seen.add(key);

    const derived = deriveState(raw, metrics);
    const points = Math.max(0, Math.floor(finite(metadata.points, 0)));
    if (derived.unlocked) {
      totalXp += points;
      unlockedCount += 1;
    }

    achievements.push({
      ...raw,
      metadata: {
        ...metadata,
        tier: metadata.tier || 'Bronze',
        points,
        icon: metadata.icon || 'Medal',
        unlocked: derived.unlocked,
        unlockedAt: derived.unlockedAt,
        progress: derived.progress,
        maxProgress: derived.maxProgress,
        requirement: derived.requirement,
      },
    });
  }

  return {
    achievements,
    summary: {
      totalXp,
      unlockedCount,
      totalBadges: achievements.length,
      currentStreak: currentStreak(activityDates),
      longestStreak: bestStreak,
      completedWorkouts: completedWorkouts.length,
    },
  };
}
