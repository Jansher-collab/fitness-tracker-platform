/** Shared direction-aware goal math used by the Fitness Goals API. */

export type GoalDirection = 'increasing' | 'decreasing';

export interface GoalProgressInput {
  startValue?: unknown;
  currentValue?: unknown;
  targetValue?: unknown;
  direction?: unknown;
  category?: unknown;
}

export interface GoalProgressResult {
  direction: GoalDirection;
  startValue: number;
  currentValue: number;
  targetValue: number;
  progressPercentage: number;
  remainingValue: number;
  completed: boolean;
}

function finite(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function resolveGoalDirection(
  direction: unknown,
  category: unknown = ''
): GoalDirection {
  if (direction === 'decreasing' || direction === 'increasing') return direction;
  const normalized = String(category || '').toLowerCase();
  if (
    normalized.includes('weight loss') ||
    normalized.includes('fat loss') ||
    normalized.includes('reduction')
  ) {
    return 'decreasing';
  }
  return 'increasing';
}

export function calculateGoalProgress(input: GoalProgressInput): GoalProgressResult {
  const direction = resolveGoalDirection(input.direction, input.category);
  const targetValue = finite(input.targetValue);
  const currentValue = finite(input.currentValue);
  const startValue = finite(input.startValue, currentValue);
  const span = Math.abs(targetValue - startValue);

  const completed =
    direction === 'decreasing' ? currentValue <= targetValue : currentValue >= targetValue;

  let progressPercentage = 0;
  if (span > 0) {
    const achieved =
      direction === 'decreasing' ? startValue - currentValue : currentValue - startValue;
    progressPercentage = Math.min(100, Math.max(0, Math.round((achieved / span) * 100)));
  } else if (completed) {
    progressPercentage = 100;
  }

  const rawRemaining =
    direction === 'decreasing' ? currentValue - targetValue : targetValue - currentValue;
  const remainingValue = Math.max(0, Math.round(rawRemaining * 100) / 100);

  return {
    direction,
    startValue: Math.round(startValue * 100) / 100,
    currentValue: Math.round(currentValue * 100) / 100,
    targetValue: Math.round(targetValue * 100) / 100,
    progressPercentage: completed ? 100 : progressPercentage,
    remainingValue,
    completed,
  };
}

/**
 * Builds the persisted goal metadata block. Existing values merge first so a
 * partial progress patch never discards history, deadline or unit.
 */
export function deriveGoalMetadata(
  input: Record<string, any> = {},
  existing: Record<string, any> = {}
): Record<string, any> {
  const merged = { ...existing, ...input };
  const startValue =
    merged.startValue !== undefined && merged.startValue !== null
      ? merged.startValue
      : merged.currentValue;
  const progress = calculateGoalProgress({
    ...merged,
    startValue,
    category: merged.category,
  });

  return {
    ...merged,
    startValue: progress.startValue,
    currentValue: progress.currentValue,
    targetValue: progress.targetValue,
    direction: progress.direction,
    progressPercentage: progress.progressPercentage,
    remainingValue: progress.remainingValue,
    completed: progress.completed,
    history: Array.isArray(merged.history) ? merged.history : [],
  };
}
