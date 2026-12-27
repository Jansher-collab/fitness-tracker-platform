import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { useNotificationStore } from '../../../store/notificationStore';
import { userService } from '../../../services/userService';
import { userDataService } from '../../../services/userDataService';
import {
  Scale,
  Globe,
  Lock,
  Clock,
  ShieldCheck,
  Download,
  Save,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

type LoadedSettings = {
  weekStartDay?: 'monday' | 'sunday';
  defaultView?: string;
  notifications?: { weeklyDigest?: boolean; soundEffects?: boolean };
  reminders?: { workout?: { time?: string } };
};

type ExportRecord = {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  userId?: string;
  metadata?: Record<string, unknown>;
};

const errorMessage = (error: unknown, fallback: string): string => {
  if (error && typeof error === 'object') {
    const record = error as Record<string, unknown>;
    const response = record.response;
    if (response && typeof response === 'object') {
      const data = (response as Record<string, unknown>).data;
      if (data && typeof data === 'object') {
        const message = (data as Record<string, unknown>).message;
        if (typeof message === 'string' && message) return message;
      }
    }
    if (typeof record.message === 'string' && record.message) return record.message;
  }
  return fallback;
};

export const SettingsPreferencesPage: React.FC = () => {
  const { user } = useAuthStore();
  const { addNotification } = useNotificationStore();

  // Unit System
  const [units, setUnits] = useState<'metric' | 'imperial'>('metric');

  // Language
  const [language, setLanguage] = useState('en');

  // UI Preferences (light palette only — no dark theme)
  const [weekStartDay, setWeekStartDay] = useState<'monday' | 'sunday'>('monday');
  const [defaultView, setDefaultView] = useState('dashboard');

  // Notification Preferences
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [soundEffects, setSoundEffects] = useState(true);

  // Reminder Preferences
  const [workoutReminderEnabled, setWorkoutReminderEnabled] = useState(true);
  const [workoutReminderTime, setWorkoutReminderTime] = useState('17:00');
  const [mealReminderEnabled, setMealReminderEnabled] = useState(true);
  const [waterReminderEnabled, setWaterReminderEnabled] = useState(true);
  const [waterReminderInterval, setWaterReminderInterval] = useState('2h');
  const [sleepReminderEnabled, setSleepReminderEnabled] = useState(true);
  const [sleepReminderTime, setSleepReminderTime] = useState('22:30');

  // Privacy & Consent Settings
  const [publicProfile, setPublicProfile] = useState(true);
  const [shareWorkouts, setShareWorkouts] = useState(true);
  const [showOnLeaderboard, setShowOnLeaderboard] = useState(true);
  const [allowTrainerContact, setAllowTrainerContact] = useState(true);
  const [analyticsConsent, setAnalyticsConsent] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState(false);

  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [{ preferences, profile }] = await Promise.all([userDataService.loadPreferences()]);
        if (!active) return;
        const settings = (profile?.metadata?.settings || {}) as LoadedSettings;
        setUnits(preferences.units || 'metric');
        setLanguage(preferences.language || 'en');
        setWeekStartDay(settings.weekStartDay || 'monday');
        setDefaultView(settings.defaultView || 'dashboard');
        setEmailAlerts(preferences.notifications?.email ?? true);
        setPushNotifications(preferences.notifications?.push ?? true);
        setWeeklyDigest(settings.notifications?.weeklyDigest ?? true);
        setSoundEffects(settings.notifications?.soundEffects ?? true);
        setWorkoutReminderEnabled(preferences.notifications?.workoutReminders ?? true);
        setWorkoutReminderTime(settings.reminders?.workout?.time || '17:00');
        setMealReminderEnabled(preferences.notifications?.mealReminders ?? true);
        setWaterReminderEnabled(preferences.waterRemindersEnabled ?? true);
        setWaterReminderInterval(preferences.waterReminderInterval || '2h');
        setSleepReminderEnabled(preferences.sleepRemindersEnabled ?? true);
        setSleepReminderTime(preferences.sleepBedtimeReminder || '22:30');
        setPublicProfile(preferences.privacy?.profileVisibility !== 'private');
        setShareWorkouts(preferences.privacy?.showActivity ?? true);
        setShowOnLeaderboard(preferences.social?.showBadges ?? true);
        setAllowTrainerContact(preferences.privacy?.allowTrainerView ?? true);
        setAnalyticsConsent(preferences.privacy?.dataSharing ?? true);
        setMarketingConsent(preferences.consent?.marketing ?? false);
        setLoadError(null);
      } catch {
        if (active) setLoadError('Your saved preferences could not be loaded from the server.');
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const userId = user?.id || user?._id;
    if (!userId) {
      addNotification({ type: 'error', message: 'Your account session is unavailable. Please sign in again.' });
      return;
    }
    setSaving(true);

    try {
      await userDataService.saveSettingsBundle(
        userId,
        {
          units,
          language,
          waterRemindersEnabled: waterReminderEnabled,
          waterReminderInterval,
          sleepRemindersEnabled: sleepReminderEnabled,
          sleepBedtimeReminder: sleepReminderTime,
          notifications: {
            email: emailAlerts,
            push: pushNotifications,
            workoutReminders: workoutReminderEnabled,
            mealReminders: mealReminderEnabled,
          },
          privacy: {
            profileVisibility: publicProfile ? 'public' : 'private',
            showActivity: shareWorkouts,
            allowTrainerView: allowTrainerContact,
            dataSharing: analyticsConsent,
          },
          social: {
            showBadges: showOnLeaderboard,
            allowMessages: allowTrainerContact,
          },
          consent: {
            marketing: marketingConsent,
          },
        },
        {
          weekStartDay,
          defaultView,
          notifications: { weeklyDigest, soundEffects },
          reminders: {
            workout: { enabled: workoutReminderEnabled, time: workoutReminderTime },
            meal: { enabled: mealReminderEnabled },
            water: { enabled: waterReminderEnabled, interval: waterReminderInterval },
            sleep: { enabled: sleepReminderEnabled, time: sleepReminderTime },
          },
        },
      );

      addNotification({
        type: 'success',
        message: 'All preferences were saved to your account.',
      });
    } catch (err: unknown) {
      addNotification({
        type: 'error',
        message: errorMessage(err, 'Preferences could not be saved. Please try again.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDataExport = async () => {
    setExporting(true);
    try {
      const [profileResult, waterResult, sleepResult, nutritionResult, workoutResult, foodResult, planResult] =
        await Promise.allSettled([
          userDataService.loadPreferences(),
          userDataService.getWaterLogs(),
          userDataService.getSleepLogs(),
          userDataService.getNutritionLogs(),
          userDataService.getWorkoutRecords(),
          userDataService.getFoods(),
          userService.getMealPlans({ limit: 200 }),
        ]);

      const rows: Record<string, unknown>[] = [];
      const asRecords = (result: PromiseSettledResult<ExportRecord[]>) =>
        result.status === 'fulfilled' && Array.isArray(result.value) ? result.value : [];
      const describe = (record: ExportRecord) => JSON.stringify(record?.metadata || {});

      if (profileResult.status === 'fulfilled') {
        const { profile, preferences } = profileResult.value;
        rows.push({
          Category: 'Profile',
          Record: profile?.fullName || profile?.name || '',
          Date: '',
          Details: JSON.stringify({
            email: profile?.email,
            fitnessLevel: profile?.fitnessLevel,
            fitnessGoals: profile?.fitnessGoals,
            height: profile?.height,
            weight: profile?.weight,
          }),
        });
        rows.push({ Category: 'Preferences', Record: 'Saved preferences', Date: '', Details: JSON.stringify(preferences) });
      }

      for (const record of asRecords(waterResult)) {
        rows.push({ Category: 'Water', Record: record.name || 'Water intake', Date: record.metadata?.date || '', Details: describe(record) });
      }
      for (const record of asRecords(sleepResult)) {
        rows.push({ Category: 'Sleep', Record: record.name || 'Sleep log', Date: record.metadata?.date || '', Details: describe(record) });
      }
      for (const record of asRecords(nutritionResult)) {
        rows.push({
          Category: 'Nutrition',
          Record: record.title || record.name || 'Nutrition log',
          Date: record.metadata?.date || '',
          Details: describe(record),
        });
      }
      for (const record of asRecords(workoutResult)) {
        rows.push({
          Category: 'Workout',
          Record: record.name || record.title || 'Workout record',
          Date: record.metadata?.scheduledDate || record.metadata?.completedAt || '',
          Details: describe(record),
        });
      }
      for (const record of asRecords(foodResult)) {
        // Only custom foods owned by this user are personal data; shared catalog items are public.
        if (record.userId && user?.id && String(record.userId) === user.id) {
          rows.push({ Category: 'CustomFood', Record: record.name || 'Custom food', Date: '', Details: describe(record) });
        }
      }
      for (const record of asRecords(planResult)) {
        rows.push({
          Category: 'MealPlan',
          Record: record.name || record.title || 'Meal plan',
          Date: '',
          Details: describe(record),
        });
      }

      userService.exportToCSV('user_privacy_data_export', rows);
      addNotification({
        type: 'info',
        message: `Your personal data archive (${rows.length} records) was generated and downloaded.`,
      });
    } catch {
      addNotification({ type: 'error', message: 'Your data export could not be generated.' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            System Preferences
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Settings & Preferences</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Customize measurement units, notification intervals, automated reminders, and data privacy consents.
          </p>
        </div>

        <button
          disabled={exporting}
          onClick={() => void handleDataExport()}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs font-bold text-[#26332D] disabled:opacity-50"
        >
          {exporting ? <RefreshCw className="w-4 h-4 animate-spin text-[#159B65]" /> : <Download className="w-4 h-4 text-[#159B65]" />}
          <span>{exporting ? 'Preparing export...' : 'Export My Data (GDPR)'}</span>
        </button>
      </div>

      {loadError && (
        <div className="p-4 rounded-2xl flex items-center gap-3 text-xs font-semibold bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2]">
          <AlertCircle className="w-4 h-4 text-[#159B65]" />
          <span>{loadError}</span>
        </div>
      )}

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Measurement Units & Localization */}
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <Scale className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-[#26332D]">Measurement Units & Locale</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="text-xs font-bold text-[#4A5B53] block mb-2">Measurement Units System</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setUnits('metric')}
                  className={`p-3 rounded-2xl border text-center transition-all ${
                    units === 'metric'
                      ? 'border-[#159B65] bg-[#EBF7F1] text-[#159B65] font-bold shadow-xs'
                      : 'border-[#DDE7E2] bg-[#F4F8F6] text-[#4A5B53]'
                  }`}
                >
                  <p className="text-xs">Metric Units</p>
                  <span className="text-[10px] block opacity-80 mt-0.5">kg, cm, km, ml</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUnits('imperial')}
                  className={`p-3 rounded-2xl border text-center transition-all ${
                    units === 'imperial'
                      ? 'border-[#159B65] bg-[#EBF7F1] text-[#159B65] font-bold shadow-xs'
                      : 'border-[#DDE7E2] bg-[#F4F8F6] text-[#4A5B53]'
                  }`}
                >
                  <p className="text-xs">Imperial Units</p>
                  <span className="text-[10px] block opacity-80 mt-0.5">lbs, inches, miles, oz</span>
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#4A5B53] block mb-2">Language Preference</label>
              <div className="relative">
                <Globe className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-3" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none"
                >
                  <option value="en">English (US)</option>
                  <option value="es">Español (Spanish)</option>
                  <option value="fr">Français (French)</option>
                  <option value="de">Deutsch (German)</option>
                  <option value="pt">Português (Portuguese)</option>
                  <option value="ja">日本語 (Japanese)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Reminder Preferences */}
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-[#26332D]">Smart Reminders Configuration</h2>
          </div>

          <div className="divide-y divide-[#DDE7E2]">
            {/* Workout Reminder */}
            <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#26332D]">Daily Workout Reminder</p>
                <p className="text-[11px] text-[#4A5B53]">Sends an alert prior to your scheduled training time.</p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="time"
                  disabled={!workoutReminderEnabled}
                  value={workoutReminderTime}
                  onChange={(e) => setWorkoutReminderTime(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setWorkoutReminderEnabled(!workoutReminderEnabled)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                    workoutReminderEnabled ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      workoutReminderEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Meal Reminder */}
            <div className="py-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#26332D]">Meal-Time Nutrition Reminders</p>
                <p className="text-[11px] text-[#4A5B53]">Prompts you to log breakfast, lunch, and dinner to maintain calorie records.</p>
              </div>
              <button
                type="button"
                onClick={() => setMealReminderEnabled(!mealReminderEnabled)}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                  mealReminderEnabled ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    mealReminderEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Water Reminder */}
            <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#26332D]">Hydration Frequency Reminders</p>
                <p className="text-[11px] text-[#4A5B53]">Recurring reminders during waking hours to drink water.</p>
              </div>
              <div className="flex items-center gap-3">
                <select
                  disabled={!waterReminderEnabled}
                  value={waterReminderInterval}
                  onChange={(e) => setWaterReminderInterval(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] disabled:opacity-50"
                >
                  <option value="1h">Every 1 Hour</option>
                  <option value="2h">Every 2 Hours</option>
                  <option value="3h">Every 3 Hours</option>
                </select>
                <button
                  type="button"
                  onClick={() => setWaterReminderEnabled(!waterReminderEnabled)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                    waterReminderEnabled ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      waterReminderEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Sleep Reminder */}
            <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#26332D]">Bedtime Wind-Down Alert</p>
                <p className="text-[11px] text-[#4A5B53]">Notifies you 30 minutes before your target bedtime to disconnect.</p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="time"
                  disabled={!sleepReminderEnabled}
                  value={sleepReminderTime}
                  onChange={(e) => setSleepReminderTime(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setSleepReminderEnabled(!sleepReminderEnabled)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                    sleepReminderEnabled ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      sleepReminderEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Privacy & Social Sharing Controls */}
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-[#26332D]">Privacy & Social Visibility</h2>
          </div>

          <div className="divide-y divide-[#DDE7E2]">
            <div className="py-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#26332D]">Public Community Profile</p>
                <p className="text-[11px] text-[#4A5B53]">Allow other community members to view your name and bio.</p>
              </div>
              <button
                type="button"
                onClick={() => setPublicProfile(!publicProfile)}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                  publicProfile ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    publicProfile ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#26332D]">Share Completed Workouts to Activity Feed</p>
                <p className="text-[11px] text-[#4A5B53]">Automatically post workout completion badges to your follower feed.</p>
              </div>
              <button
                type="button"
                onClick={() => setShareWorkouts(!shareWorkouts)}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                  shareWorkouts ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    shareWorkouts ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#26332D]">Display on Public Challenge Leaderboards</p>
                <p className="text-[11px] text-[#4A5B53]">Show your rank and points when participating in active challenges.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowOnLeaderboard(!showOnLeaderboard)}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                  showOnLeaderboard ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    showOnLeaderboard ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#26332D]">Certified Trainer Outreach</p>
                <p className="text-[11px] text-[#4A5B53]">Allow certified trainers to message you with personalized routine offers.</p>
              </div>
              <button
                type="button"
                onClick={() => setAllowTrainerContact(!allowTrainerContact)}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                  allowTrainerContact ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    allowTrainerContact ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Data Consent Management */}
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-[#26332D]">Data Consent & Compliance (GDPR / CCPA)</h2>
          </div>

          <div className="divide-y divide-[#DDE7E2]">
            <div className="py-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#26332D]">Anonymized Telemetry & Analytics Cookies</p>
                <p className="text-[11px] text-[#4A5B53]">Help us improve workout and crash telemetry without collecting personal data.</p>
              </div>
              <button
                type="button"
                onClick={() => setAnalyticsConsent(!analyticsConsent)}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                  analyticsConsent ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    analyticsConsent ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#26332D]">Promotional Offers & Newsletters</p>
                <p className="text-[11px] text-[#4A5B53]">Receive occasional updates about premium coaching discounts.</p>
              </div>
              <button
                type="button"
                onClick={() => setMarketingConsent(!marketingConsent)}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                  marketingConsent ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    marketingConsent ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#159B65] text-white text-xs font-bold shadow-md hover:bg-[#159B65] transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Preferences...' : 'Save All Preferences'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default SettingsPreferencesPage;
