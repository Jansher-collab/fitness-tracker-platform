export interface ExerciseImageInput {
  name?: string;
  title?: string;
  image?: string;
  metadata?: {
    imageUrl?: string;
    image?: string;
    category?: string;
    muscleGroup?: string;
    equipment?: string;
  };
}

const MUSCLE_AND_CATEGORY_IMAGES: Record<string, string> = {
  chest: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=800&q=80',
  legs: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80',
  back: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=800&q=80',
  shoulders: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80',
  arms: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=800&q=80',
  core: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80',
  hiit: 'https://images.unsplash.com/photo-1550345332-09e3ac987658?auto=format&fit=crop&w=800&q=80',
  cardio: 'https://images.unsplash.com/photo-1550345332-09e3ac987658?auto=format&fit=crop&w=800&q=80',
  mobility: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80',
  strength: 'https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=800&q=80',
};

const KEYWORD_IMAGES: Array<[RegExp, string]> = [
  [/bench|press|push/i, 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=800&q=80'],
  [/squat|lunge|deadlift|rdl|leg/i, 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80'],
  [/pull|row|lat|back/i, 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=800&q=80'],
  [/shoulder|delt|overhead|lateral/i, 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80'],
  [/sprint|hiit|treadmill|run|cardio/i, 'https://images.unsplash.com/photo-1550345332-09e3ac987658?auto=format&fit=crop&w=800&q=80'],
  [/plank|crunch|leg raise|core|ab|yoga|stretch/i, 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80'],
];

const DEFAULT_EXERCISE_IMAGE =
  'https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=800&q=80';

/**
 * Resolves the best available exercise card photograph: explicit metadata URL
 * first, then movement/muscle-group curated photography. Pair with ResilientImage
 * so offline or blocked environments automatically fall back to /images/fitness-fallback.svg.
 */
export function resolveExerciseImage(exercise: ExerciseImageInput): string {
  const meta = exercise.metadata || {};
  const explicit = String(meta.imageUrl || meta.image || exercise.image || '').trim();
  if (explicit) return explicit;

  const muscle = String(meta.muscleGroup || '').trim().toLowerCase();
  if (muscle && MUSCLE_AND_CATEGORY_IMAGES[muscle]) {
    return MUSCLE_AND_CATEGORY_IMAGES[muscle];
  }

  const category = String(meta.category || '').trim().toLowerCase();
  if (category && MUSCLE_AND_CATEGORY_IMAGES[category]) {
    return MUSCLE_AND_CATEGORY_IMAGES[category];
  }

  const label = `${exercise.name || ''} ${exercise.title || ''}`;
  for (const [pattern, url] of KEYWORD_IMAGES) {
    if (pattern.test(label)) return url;
  }

  return DEFAULT_EXERCISE_IMAGE;
}
