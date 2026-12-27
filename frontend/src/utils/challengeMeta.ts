/**
 * Shared challenge metadata resolution.
 *
 * Seeded challenges store their target in `metadata`, while older records may
 * only describe it in the title. Never substitute a universal km/workout goal.
 */
export interface ChallengeMeta {
  category: string;
  targetValue: number;
  targetUnit: string;
  durationDays: number;
  rewardBadge: string;
  rewardPoints: number;
  participantsCount: number;
}

const UNIT_RULES: Array<{ test: RegExp; unit: string }> = [
  { test: /step/i, unit: 'steps' },
  { test: /hydrat|water|litre|liter/i, unit: 'liters' },
  { test: /kilomet|km\b|run|marathon|distance/i, unit: 'km' },
  { test: /push[- ]?up/i, unit: 'pushups' },
  { test: /sit[- ]?up|crunch/i, unit: 'reps' },
  { test: /workout|session/i, unit: 'workouts' },
  { test: /nutrition|meal|calorie/i, unit: 'meals' },
];

function inferUnit(text: string, category: string): string {
  for (const rule of UNIT_RULES) {
    if (rule.test.test(text) || rule.test.test(category)) return rule.unit;
  }
  return 'workouts';
}

function inferTarget(text: string, unit: string): number {
  const match = text.replace(/,/g, '').match(/(\d+)\s*(?:steps|liters|litres|km|kilometers|pushups|workouts|days)/);
  if (match) return Number(match[1]);
  return unit === 'liters' ? 3 : 30;
}

export function resolveChallengeMeta(recordInput: unknown): ChallengeMeta {
  const record = (
    recordInput && typeof recordInput === 'object' ? recordInput : {}
  ) as Record<string, unknown>;
  const rawMetadata = record?.metadata;
  const metadata: Record<string, unknown> =
    rawMetadata && typeof rawMetadata === 'object' ? (rawMetadata as Record<string, unknown>) : {};
  const text = `${record?.name || record?.title || ''} ${record?.description || ''} ${metadata.category || ''}`;
  const category = String(metadata.category || record?.category || 'General');
  const targetUnit = String(metadata.targetUnit || record?.unit || inferUnit(text, category));
  const targetValue = Number(
    metadata.targetValue ?? record?.targetValue ?? inferTarget(text, targetUnit)
  );
  const durationMatch = text.match(/(\d+)\s*[- ]?day/i);

  return {
    category,
    targetValue: Number.isFinite(targetValue) && targetValue > 0 ? targetValue : 30,
    targetUnit,
    durationDays: Number(metadata.durationDays || record?.durationDays || (durationMatch ? durationMatch[1] : 30)),
    rewardBadge: String(metadata.rewardBadge || record?.badgeName || 'Challenge Finisher'),
    rewardPoints: Number(metadata.rewardPoints ?? record?.rewardPoints ?? 500),
    participantsCount: Number(metadata.participantsCount ?? record?.participantsCount ?? 0),
  };
}
