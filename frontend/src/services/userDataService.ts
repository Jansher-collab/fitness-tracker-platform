import { apiClient } from './apiClient';
import { useAuthStore } from '../store/authStore';
import type { User } from '../types/auth.types';

/**
 * Shared persistence helpers for Phase 1 User Panel features.
 * All record ownership is enforced by the backend from the authenticated JWT;
 * no client-supplied userId is trusted for create/update/delete operations.
 */

export interface UserPreferences {
  units: 'metric' | 'imperial';
  language: string;
  waterGoalMl: number;
  waterRemindersEnabled: boolean;
  waterReminderInterval: string;
  sleepGoalMinutes: number;
  sleepRemindersEnabled: boolean;
  sleepBedtimeReminder: string;
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  macroSplit?: 'balanced' | 'high_protein' | 'low_carb' | 'keto';
  calculatedBmi?: number;
  calculatedBmr?: number;
  calculatedTdee?: number;
  biometrics: {
    age: number;
    gender: 'male' | 'female';
    heightCm: number;
    weightKg: number;
    activityLevel: string;
    goal: string;
  };
  privacy: {
    profileVisibility: 'public' | 'private';
    showActivity: boolean;
    allowTrainerView: boolean;
    dataSharing: boolean;
  };
  social: {
    showBadges: boolean;
    showChallenges: boolean;
    allowMessages: boolean;
  };
  consent: {
    terms: boolean;
    privacy: boolean;
    marketing: boolean;
  };
  notifications: {
    email: boolean;
    push: boolean;
    workoutReminders: boolean;
    mealReminders: boolean;
  };
}

export type PreferencesPatch = Omit<
  Partial<UserPreferences>,
  'biometrics' | 'privacy' | 'social' | 'consent' | 'notifications'
> & {
  biometrics?: Partial<UserPreferences['biometrics']>;
  privacy?: Partial<UserPreferences['privacy']>;
  social?: Partial<UserPreferences['social']>;
  consent?: Partial<UserPreferences['consent']>;
  notifications?: Partial<UserPreferences['notifications']>;
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  units: 'metric',
  language: 'en',
  waterGoalMl: 2500,
  waterRemindersEnabled: true,
  waterReminderInterval: '2h',
  sleepGoalMinutes: 480,
  sleepRemindersEnabled: true,
  sleepBedtimeReminder: '22:30',
  calorieTarget: 2000,
  proteinTarget: 120,
  carbsTarget: 220,
  fatTarget: 65,
  biometrics: {
    age: 30,
    gender: 'male',
    heightCm: 175,
    weightKg: 75,
    activityLevel: 'moderate',
    goal: 'maintain',
  },
  privacy: {
    profileVisibility: 'public',
    showActivity: true,
    allowTrainerView: true,
    dataSharing: false,
  },
  social: {
    showBadges: true,
    showChallenges: true,
    allowMessages: true,
  },
  consent: {
    terms: false,
    privacy: false,
    marketing: false,
  },
  notifications: {
    email: true,
    push: true,
    workoutReminders: true,
    mealReminders: true,
  },
};

export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function finiteNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export interface GoalProgressSummary {
  direction: 'increasing' | 'decreasing';
  startValue: number;
  currentValue: number;
  targetValue: number;
  progressPercentage: number;
  remainingValue: number;
  completed: boolean;
}

/** Direction-aware goal math shared by the goals page and dashboard cards. */
export function calculateGoalProgress(input: {
  startValue?: unknown;
  currentValue?: unknown;
  targetValue?: unknown;
  direction?: unknown;
  category?: unknown;
}): GoalProgressSummary {
  const direction =
    input.direction === 'decreasing' || input.direction === 'increasing'
      ? input.direction
      : String(input.category || '').toLowerCase().includes('weight loss')
        ? 'decreasing'
        : 'increasing';
  const targetValue = finiteNumber(input.targetValue);
  const currentValue = finiteNumber(input.currentValue);
  const startValue = finiteNumber(input.startValue, currentValue);
  const span = Math.abs(targetValue - startValue);
  const completed =
    direction === 'decreasing' ? currentValue <= targetValue : currentValue >= targetValue;
  let progressPercentage = 0;
  if (span > 0) {
    const achieved = direction === 'decreasing' ? startValue - currentValue : currentValue - startValue;
    progressPercentage = Math.min(100, Math.max(0, Math.round((achieved / span) * 100)));
  } else if (completed) {
    progressPercentage = 100;
  }
  const rawRemaining =
    direction === 'decreasing' ? currentValue - targetValue : targetValue - currentValue;
  return {
    direction,
    startValue: roundTo(startValue, 2),
    currentValue: roundTo(currentValue, 2),
    targetValue: roundTo(targetValue, 2),
    progressPercentage: completed ? 100 : progressPercentage,
    remainingValue: Math.max(0, roundTo(rawRemaining, 2)),
    completed,
  };
}

export interface GenericRecord {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  status?: string;
  userId?: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

async function unwrap<T = unknown>(promise: Promise<{ data?: { data?: T } }>): Promise<T> {
  const res = await promise;
  return (res?.data?.data ?? []) as T;
}

export const userDataService = {
  /** Returns the live profile with merged user preferences. */
  async loadPreferences(): Promise<{ profile: User; preferences: UserPreferences }> {
    const res = await apiClient.get('/auth/me');
    const profile = (res?.data?.data || {}) as User;
    const stored = profile?.metadata?.preferences || {};
    const preferences: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      ...stored,
      biometrics: { ...DEFAULT_PREFERENCES.biometrics, ...(stored.biometrics || {}) },
      privacy: { ...DEFAULT_PREFERENCES.privacy, ...(stored.privacy || {}) },
      social: { ...DEFAULT_PREFERENCES.social, ...(stored.social || {}) },
      consent: { ...DEFAULT_PREFERENCES.consent, ...(stored.consent || {}) },
      notifications: { ...DEFAULT_PREFERENCES.notifications, ...(stored.notifications || {}) },
    };
    return { profile, preferences };
  },

  /** Merges preferences into the authenticated user's MongoDB metadata. */
  async savePreferences(userId: string, patch: PreferencesPatch): Promise<UserPreferences> {
    const current = useAuthStore.getState().user;
    const base: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      ...(current?.metadata?.preferences || {}),
    };
    const merged: UserPreferences = {
      ...base,
      ...patch,
      biometrics: { ...base.biometrics, ...(patch.biometrics || {}) },
      privacy: { ...base.privacy, ...(patch.privacy || {}) },
      social: { ...base.social, ...(patch.social || {}) },
      consent: { ...base.consent, ...(patch.consent || {}) },
      notifications: { ...base.notifications, ...(patch.notifications || {}) },
    };
    const res = await apiClient.patch(`/users/${userId}`, {
      metadata: { preferences: merged },
    });
    const updated = res?.data?.data;
    if (updated) {
      useAuthStore.getState().setUser(updated);
    }
    return merged;
  },

  /** Persists shared preference groups and UI settings in one authenticated PATCH. */
  async saveSettingsBundle(
    userId: string,
    preferencesPatch: PreferencesPatch,
    settingsPatch: Record<string, unknown>
  ): Promise<{ preferences: UserPreferences; settings: Record<string, unknown> }> {
    const current = useAuthStore.getState().user;
    const base: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      ...(current?.metadata?.preferences || {}),
    };
    const mergeGroup = <K extends keyof UserPreferences>(key: K) => ({
      ...(base[key] as Record<string, unknown>),
      ...((preferencesPatch[key] as Record<string, unknown>) || {}),
    });
    const preferences: UserPreferences = {
      ...base,
      ...preferencesPatch,
      biometrics: mergeGroup('biometrics') as UserPreferences['biometrics'],
      privacy: mergeGroup('privacy') as UserPreferences['privacy'],
      social: mergeGroup('social') as UserPreferences['social'],
      consent: mergeGroup('consent') as UserPreferences['consent'],
      notifications: mergeGroup('notifications') as UserPreferences['notifications'],
    };
    const settings = {
      ...((current?.metadata?.settings as Record<string, unknown>) || {}),
      ...settingsPatch,
    };
    const res = await apiClient.patch(`/users/${userId}`, {
      metadata: { preferences, settings },
    });
    const updated = res?.data?.data;
    if (updated) {
      useAuthStore.getState().setUser(updated);
    }
    return { preferences, settings };
  },

  // ----- Water -----
  async getWaterLogs(): Promise<GenericRecord[]> {
    return unwrap<GenericRecord[]>(apiClient.get('/water', { params: { limit: 200 } }));
  },
  async addWaterLog(amount: number, note = ''): Promise<GenericRecord> {
    const now = new Date();
    return unwrap<GenericRecord>(
      apiClient.post('/water', {
        name: 'Water intake',
        title: `Water intake ${amount} ml`,
        status: 'active',
        metadata: {
          amount,
          date: localDateKey(now),
          time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          note,
        },
      }),
    );
  },
  async deleteWaterLog(id: string): Promise<void> {
    await apiClient.delete(`/water/${id}`);
  },

  // ----- Sleep -----
  async getSleepLogs(): Promise<GenericRecord[]> {
    return unwrap<GenericRecord[]>(apiClient.get('/sleep', { params: { limit: 200 } }));
  },
  async addSleepLog(payload: {
    date: string;
    bedtime: string;
    wakeTime: string;
    durationMinutes: number;
    quality: number;
    note?: string;
  }): Promise<GenericRecord> {
    return unwrap<GenericRecord>(
      apiClient.post('/sleep', {
        name: 'Sleep log',
        title: `Sleep ${payload.durationMinutes} min`,
        status: 'active',
        metadata: payload,
      }),
    );
  },
  async deleteSleepLog(id: string): Promise<void> {
    await apiClient.delete(`/sleep/${id}`);
  },

  // ----- Nutrition -----
  async getNutritionLogs(): Promise<GenericRecord[]> {
    return unwrap<GenericRecord[]>(apiClient.get('/nutrition', { params: { limit: 200 } }));
  },
  async addNutritionLog(payload: {
    date: string;
    mealType: string;
    foodName: string;
    foodId?: string;
    servings: number;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }): Promise<GenericRecord> {
    return unwrap<GenericRecord>(
      apiClient.post('/nutrition', {
        name: `${payload.mealType} nutrition log`,
        title: payload.foodName,
        status: 'active',
        metadata: payload,
      }),
    );
  },
  async deleteNutritionLog(id: string): Promise<void> {
    await apiClient.delete(`/nutrition/${id}`);
  },

  // ----- Food database -----
  async getFoods(): Promise<GenericRecord[]> {
    return unwrap<GenericRecord[]>(apiClient.get('/food', { params: { limit: 200 } }));
  },
  async createCustomFood(payload: {
    name: string;
    servingSize: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    category?: string;
  }): Promise<GenericRecord> {
    return unwrap<GenericRecord>(
      apiClient.post('/food', {
        name: payload.name,
        title: payload.name,
        description: 'Custom food created by the owner',
        status: 'active',
        metadata: { ...payload, isCustomFood: true },
      }),
    );
  },
  async updateCustomFood(id: string, payload: Record<string, unknown>): Promise<GenericRecord> {
    return unwrap<GenericRecord>(apiClient.patch(`/food/${id}`, payload));
  },
  async deleteCustomFood(id: string): Promise<void> {
    await apiClient.delete(`/food/${id}`);
  },

  // ----- Progress tracking and body transformation -----
  async getProgressRecords(recordType?: string): Promise<GenericRecord[]> {
    return unwrap<GenericRecord[]>(
      apiClient.get('/progress', {
        params: { limit: 200, ...(recordType ? { recordType } : {}) },
      })
    );
  },
  async createProgressRecord(payload: Record<string, unknown>): Promise<GenericRecord> {
    return unwrap<GenericRecord>(apiClient.post('/progress', payload));
  },
  async updateProgressRecord(id: string, payload: Record<string, unknown>): Promise<GenericRecord> {
    return unwrap<GenericRecord>(apiClient.patch(`/progress/${id}`, payload));
  },
  async deleteProgressRecord(id: string): Promise<void> {
    await apiClient.delete(`/progress/${id}`);
  },

  // ----- Fitness goals -----
  async getGoals(): Promise<GenericRecord[]> {
    return unwrap<GenericRecord[]>(apiClient.get('/goals', { params: { limit: 200 } }));
  },
  async createGoal(payload: Record<string, unknown>): Promise<GenericRecord> {
    return unwrap<GenericRecord>(apiClient.post('/goals', payload));
  },
  async updateGoal(id: string, payload: Record<string, unknown>): Promise<GenericRecord> {
    return unwrap<GenericRecord>(apiClient.patch(`/goals/${id}`, payload));
  },
  async updateGoalProgress(
    id: string,
    value: number,
    date?: string,
    note?: string
  ): Promise<GenericRecord> {
    return unwrap<GenericRecord>(apiClient.patch(`/goals/${id}/progress`, { value, date, note }));
  },
  async deleteGoal(id: string): Promise<void> {
    await apiClient.delete(`/goals/${id}`);
  },

  // ----- Authenticated image uploads -----
  async uploadPrivateImage(
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<string> {
    const formData = new FormData();
    formData.append('image', file);
    const res = await apiClient.post('/uploads/private-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (!onProgress || !event.total) return;
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      },
    });
    return res?.data?.data?.url as string;
  },
  async uploadPostImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('image', file);
    const res = await apiClient.post('/uploads/post-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res?.data?.data?.url as string;
  },
  /** Loads a private image with the JWT and returns a revocable object URL. */
  async loadPrivateImage(url: string): Promise<string> {
    const token = localStorage.getItem('accessToken');
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Private image could not be loaded.');
    return URL.createObjectURL(await res.blob());
  },

  // ----- Community interactions (server-owned identity and counters) -----
  async createCommunityPost(payload: Record<string, unknown>): Promise<GenericRecord> {
    return unwrap<GenericRecord>(apiClient.post('/community', payload));
  },
  async getCommunityPosts(params: Record<string, unknown> = {}): Promise<GenericRecord[]> {
    return unwrap<GenericRecord[]>(
      apiClient.get('/community', { params: { limit: 200, ...params } })
    );
  },
  async getChallenges(params: Record<string, unknown> = {}): Promise<GenericRecord[]> {
    return unwrap<GenericRecord[]>(
      apiClient.get('/challenges', { params: { limit: 200, ...params } })
    );
  },
  async getChallengeLeaderboard(): Promise<GenericRecord[]> {
    return unwrap<GenericRecord[]>(apiClient.get('/challenges/leaderboard'));
  },
  async toggleCommunityLike(postId: string): Promise<{ liked: boolean; likesCount: number }> {
    return unwrap<{ liked: boolean; likesCount: number }>(apiClient.post(`/community/${postId}/like`));
  },
  async addCommunityComment(postId: string, content: string): Promise<GenericRecord> {
    return unwrap<GenericRecord>(apiClient.post(`/community/${postId}/comments`, { content }));
  },
  async reportCommunityPost(postId: string, reason: string): Promise<GenericRecord> {
    return unwrap<GenericRecord>(apiClient.post(`/community/${postId}/report`, { reason }));
  },
  async getFollowing(): Promise<string[]> {
    return unwrap<string[]>(apiClient.get('/community/following'));
  },
  async toggleCommunityFollow(userId: string): Promise<{ following: boolean; followedUserIds: string[] }> {
    return unwrap<{ following: boolean; followedUserIds: string[] }>(
      apiClient.post(`/community/follow/${userId}`)
    );
  },
  async deleteCommunityPost(id: string): Promise<void> {
    await apiClient.delete(`/community/${id}`);
  },

  // ----- Exercise catalog (Admin-managed records are read-only here) -----
  async getExercises(): Promise<GenericRecord[]> {
    return unwrap<GenericRecord[]>(apiClient.get('/exercises', { params: { limit: 200 } }));
  },

  // ----- Workout sessions -----
  async getWorkoutRecords(): Promise<GenericRecord[]> {
    return unwrap<GenericRecord[]>(apiClient.get('/workouts', { params: { limit: 200 } }));
  },
  async createWorkoutRecord(payload: Record<string, unknown>): Promise<GenericRecord> {
    return unwrap<GenericRecord>(apiClient.post('/workouts', payload));
  },
  async updateWorkoutRecord(id: string, payload: Record<string, unknown>): Promise<GenericRecord> {
    return unwrap<GenericRecord>(apiClient.patch(`/workouts/${id}`, payload));
  },
};
