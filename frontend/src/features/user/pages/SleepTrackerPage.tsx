import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { useNotificationStore } from '../../../store/notificationStore';
import {
  userDataService,
  finiteNumber,
  localDateKey,
  roundTo,
} from '../../../services/userDataService';
import {
  Moon,
  Plus,
  Star,
  Calendar,
  Trash2,
  Bell,
  CheckCircle2,
  Activity,
  X,
  Save,
  RefreshCw,
  AlertCircle,
  Lightbulb,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

interface SleepEntry {
  id: string;
  date: string;
  bedtime: string;
  wakeTime: string;
  durationMinutes: number;
  quality: number; // 1-5
  note?: string;
  createdAt?: string;
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = String(value || '').split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return -1;
  return hours * 60 + minutes;
}

function calculateDurationMinutes(bedtime: string, wakeTime: string): number {
  const bed = timeToMinutes(bedtime);
  const wake = timeToMinutes(wakeTime);
  if (bed < 0 || wake < 0) return 0;
  let total = wake - bed;
  // Bedtimes are entered on the previous calendar day when wake-up is earlier.
  if (total <= 0) total += 24 * 60;
  return total;
}

function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(finiteNumber(minutes)));
  return `${Math.floor(safe / 60)}h ${safe % 60}m`;
}

export const SleepTrackerPage: React.FC = () => {
  const { user } = useAuthStore();
  const { addNotification } = useNotificationStore();

  const [sleepLogs, setSleepLogs] = useState<SleepEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [logDate, setLogDate] = useState(localDateKey());
  const [bedtime, setBedtime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [qualityRating, setQualityRating] = useState(4);
  const [sleepNotes, setSleepNotes] = useState('');

  const [sleepGoalHours, setSleepGoalHours] = useState(8);
  const [bedtimeReminder, setBedtimeReminder] = useState('22:30');
  const [remindersEnabled, setRemindersEnabled] = useState(true);

  const load = useCallback(async () => {
    const [records, { preferences }] = await Promise.all([
      userDataService.getSleepLogs(),
      userDataService.loadPreferences(),
    ]);
    const parsed = (Array.isArray(records) ? records : []).map((record) => {
      const meta = record.metadata || {};
      return {
        id: record._id || record.id || '',
        date: String(meta.date || ''),
        bedtime: String(meta.bedtime || '23:00'),
        wakeTime: String(meta.wakeTime || '07:00'),
        durationMinutes: finiteNumber(meta.durationMinutes),
        quality: Math.min(5, Math.max(1, Math.round(finiteNumber(meta.quality, 3)))),
        note: meta.note ? String(meta.note) : undefined,
        createdAt: record.createdAt,
      };
    });
    return {
      logs: parsed.sort((a, b) => b.date.localeCompare(a.date) || String(b.createdAt || '').localeCompare(String(a.createdAt || ''))),
      sleepGoalHours: roundTo(finiteNumber(preferences.sleepGoalMinutes, 480) / 60, 2) || 8,
      bedtimeReminder: preferences.sleepBedtimeReminder || '22:30',
      remindersEnabled: Boolean(preferences.sleepRemindersEnabled),
    };
  }, []);

  const applyLoaded = useCallback((data: Awaited<ReturnType<typeof load>>) => {
    setSleepLogs(data.logs);
    setSleepGoalHours(data.sleepGoalHours);
    setBedtimeReminder(data.bedtimeReminder);
    setRemindersEnabled(data.remindersEnabled);
    setLoadError(null);
  }, []);

  const refresh = useCallback(async () => {
    try {
      applyLoaded(await load());
    } catch {
      setSleepLogs([]);
      setLoadError('Your sleep history could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [applyLoaded, load]);

  useEffect(() => {
    let active = true;
    load()
      .then((data) => {
        if (!active) return;
        applyLoaded(data);
      })
      .catch(() => {
        if (!active) return;
        setSleepLogs([]);
        setLoadError('Your sleep history could not be loaded. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyLoaded, load]);

  const lastSevenDays = useMemo(() => {
    const days: { key: string; label: string }[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      days.push({ key: localDateKey(date), label: date.toLocaleDateString('en-US', { weekday: 'short' }) });
    }
    return days;
  }, []);

  const weeklyData = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const log of sleepLogs) {
      byDay.set(log.date, (byDay.get(log.date) || 0) + log.durationMinutes);
    }
    const target = roundTo(sleepGoalHours, 2);
    return lastSevenDays.map((day) => ({
      day: day.label,
      hours: roundTo((byDay.get(day.key) || 0) / 60, 2),
      target,
    }));
  }, [lastSevenDays, sleepGoalHours, sleepLogs]);

  const recentLogs = useMemo(() => {
    const allowed = new Set(lastSevenDays.map((day) => day.key));
    return sleepLogs.filter((log) => allowed.has(log.date));
  }, [lastSevenDays, sleepLogs]);

  const lastNight = sleepLogs[0] || null;
  const avgMinutes = recentLogs.length
    ? recentLogs.reduce((sum, log) => sum + log.durationMinutes, 0) / recentLogs.length
    : 0;
  const sleepDebtMinutes = recentLogs.reduce(
    (sum, log) => sum + Math.max(0, Math.round(sleepGoalHours * 60) - log.durationMinutes),
    0,
  );

  const openLogModal = () => {
    setLogDate(localDateKey());
    setBedtime('23:00');
    setWakeTime('07:00');
    setQualityRating(4);
    setSleepNotes('');
    setModalOpen(true);
  };

  const handleSaveSleep = async (e: React.FormEvent) => {
    e.preventDefault();
    const durationMinutes = calculateDurationMinutes(bedtime, wakeTime);
    if (durationMinutes <= 0 || durationMinutes > 16 * 60) {
      addNotification({ type: 'error', message: 'Enter a bedtime and wake time for a 1-16 hour sleep session.' });
      return;
    }
    setSaving(true);
    try {
      const created = await userDataService.addSleepLog({
        date: logDate,
        bedtime,
        wakeTime,
        durationMinutes,
        quality: qualityRating,
        note: sleepNotes.trim(),
      });
      if (!created?._id && !created?.id) throw new Error('Not persisted');
      applyLoaded(await load());
      setModalOpen(false);
      addNotification({
        type: 'success',
        message: `Sleep log saved: ${formatDuration(durationMinutes)} (${qualityRating}/5).`,
      });
    } catch (err: unknown) {
      const message =
        typeof err === 'object' && err !== null && 'response' in err
          ? ((err as { response?: { data?: { message?: string } } }).response?.data?.message ?? null)
          : null;
      addNotification({
        type: 'error',
        message: message || 'The sleep session could not be saved.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLog = async (id: string) => {
    setSaving(true);
    try {
      await userDataService.deleteSleepLog(id);
      applyLoaded(await load());
      addNotification({ type: 'info', message: 'Sleep record removed.' });
    } catch {
      addNotification({ type: 'error', message: 'The sleep record could not be removed.' });
    } finally {
      setSaving(false);
    }
  };

  const savePreferences = async () => {
    if (!user?._id) {
      addNotification({ type: 'error', message: 'You must be signed in to save sleep preferences.' });
      return;
    }
    if (!Number.isFinite(sleepGoalHours) || sleepGoalHours < 4 || sleepGoalHours > 12) {
      addNotification({ type: 'error', message: 'Choose a nightly sleep goal between 4 and 12 hours.' });
      return;
    }
    setSaving(true);
    try {
      await userDataService.savePreferences(user._id, {
        sleepGoalMinutes: Math.round(sleepGoalHours * 60),
        sleepRemindersEnabled: remindersEnabled,
        sleepBedtimeReminder: bedtimeReminder,
      });
      applyLoaded(await load());
      addNotification({ type: 'success', message: 'Sleep goal and reminder preferences saved.' });
    } catch (err: unknown) {
      const message =
        typeof err === 'object' && err !== null && 'response' in err
          ? ((err as { response?: { data?: { message?: string } } }).response?.data?.message ?? null)
          : null;
      addNotification({
        type: 'error',
        message: message || 'Sleep preferences could not be saved.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Recovery & Circadian Health
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Sleep Tracker & Analytics</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Nightly logs, goals and reminders are saved to your account and survive a page refresh.
          </p>
        </div>
        <button
          onClick={openLogModal}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#159B65] text-white text-xs font-bold shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Log Sleep Session</span>
        </button>
      </div>

      {loadError && (
        <div className="p-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-xs flex items-center gap-2 text-[#26332D]">
          <AlertCircle className="w-4 h-4 text-[#159B65]" />
          <span>{loadError}</span>
          <button onClick={() => void refresh()} className="ml-auto font-bold text-[#159B65] flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-[#4A5B53] uppercase">Last Night Duration</span>
            <p className="text-2xl font-black text-[#26332D] mt-1">
              {loading ? '—' : lastNight ? formatDuration(lastNight.durationMinutes) : 'No logs yet'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <Moon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-[#4A5B53] uppercase">7-Day Sleep Average</span>
            <p className="text-2xl font-black text-[#159B65] mt-1">
              {loading ? '—' : recentLogs.length ? formatDuration(avgMinutes) : '—'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-[#4A5B53] uppercase">Last Night Quality</span>
            <div className="flex items-center gap-1 mt-1 text-[#159B65]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${
                    lastNight && i < lastNight.quality ? 'fill-[#159B65]' : 'text-[#26332D]'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <Star className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-[#4A5B53] uppercase">7-Day Sleep Debt</span>
            <p className="text-2xl font-black text-[#159B65] mt-1">
              {loading ? '—' : sleepDebtMinutes > 0 ? formatDuration(sleepDebtMinutes) : 'None'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#26332D]">Weekly Sleep vs Saved Goal</h2>
              <p className="text-xs text-[#4A5B53]">Derived from your persisted nightly logs</p>
            </div>
          </div>
          {loading ? (
            <div className="h-60 flex items-center justify-center text-xs text-[#4A5B53] gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-[#159B65]" /> Loading sleep history...
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                  <XAxis dataKey="day" stroke="#4A5B53" fontSize={12} tickLine={false} />
                  <YAxis stroke="#4A5B53" fontSize={12} tickLine={false} domain={[0, 12]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #DDE7E2' }}
                  />
                  <Bar dataKey="hours" name="Sleep (Hours)" fill="#159B65" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="target" name="Goal (Hours)" fill="#DDE7E2" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Bell className="w-4 h-4 text-[#159B65]" />
              <h3 className="text-sm font-bold text-[#26332D]">Sleep Reminders & Goals</h3>
            </div>
            <p className="text-xs text-[#4A5B53] mb-4">
              Saved with your account, so your goal and wind-down alert stay the same after a refresh.
            </p>
            <div className="space-y-3">
              <label className="p-3 bg-[#F4F8F6] rounded-2xl border border-[#DDE7E2] flex items-center justify-between gap-3">
                <span>
                  <span className="text-[10px] text-[#4A5B53] block font-bold">Target Nightly Sleep</span>
                  <span className="text-xs font-bold text-[#26332D]">{sleepGoalHours} hours / night</span>
                </span>
                <input
                  type="number"
                  min="4"
                  max="12"
                  step="0.5"
                  value={sleepGoalHours}
                  onChange={(e) => setSleepGoalHours(Math.min(12, Math.max(4, finiteNumber(e.target.value, 8))))}
                  className="w-20 text-xs px-2 py-1.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D]"
                />
              </label>
              <label className="p-3 bg-[#F4F8F6] rounded-2xl border border-[#DDE7E2] flex items-center justify-between gap-3">
                <span>
                  <span className="text-[10px] text-[#4A5B53] block font-bold">Bedtime Wind-Down Alert</span>
                  <span className="text-xs font-bold text-[#26332D]">{bedtimeReminder}</span>
                </span>
                <input
                  type="time"
                  value={bedtimeReminder}
                  onChange={(e) => setBedtimeReminder(e.target.value)}
                  className="w-28 text-xs px-2 py-1.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D]"
                />
              </label>
              <div className="p-3 bg-[#F4F8F6] rounded-2xl border border-[#DDE7E2] flex items-center justify-between">
                <span className="text-[10px] text-[#4A5B53] font-bold">Reminder Enabled</span>
                <button
                  type="button"
                  onClick={() => setRemindersEnabled(!remindersEnabled)}
                  className={`w-10 h-5 rounded-full transition-colors relative p-0.5 ${
                    remindersEnabled ? 'bg-[#159B65]' : 'bg-[#DDE7E2]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      remindersEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void savePreferences()}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold disabled:opacity-50"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save Sleep Preferences
              </button>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDE7E2] text-xs text-[#4A5B53] flex items-start gap-2">
            <Lightbulb className="w-4 h-4 shrink-0 text-[#159B65] mt-0.5" />
            <span>Tip: Keep bedroom cool (18°C) and avoid blue light 45 minutes before sleep.</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-base font-bold text-[#26332D]">Nightly Sleep History Log</h2>
          <span className="text-[11px] text-[#4A5B53]">{sleepLogs.length} saved record(s)</span>
        </div>
        <p className="text-xs text-[#4A5B53] mb-4">Detailed records of recorded bedtimes, wake times, and notes.</p>

        {loading ? (
          <div className="py-8 text-center text-xs text-[#4A5B53] flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#159B65]" /> Loading sleep records...
          </div>
        ) : sleepLogs.length === 0 ? (
          <div className="py-10 text-center">
            <Calendar className="w-8 h-8 text-[#26332D] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#26332D]">No sleep logs yet</p>
            <p className="text-xs text-[#4A5B53]">Log a sleep session to start tracking recovery.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#DDE7E2] text-[#4A5B53] font-bold">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Bedtime</th>
                  <th className="py-2.5 px-3">Wake Time</th>
                  <th className="py-2.5 px-3">Duration</th>
                  <th className="py-2.5 px-3">Quality</th>
                  <th className="py-2.5 px-3">Notes</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2]">
                {sleepLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F4F8F6] transition-colors">
                    <td className="py-3 px-3 font-bold text-[#26332D]">{log.date}</td>
                    <td className="py-3 px-3 text-[#4A5B53]">{log.bedtime}</td>
                    <td className="py-3 px-3 text-[#4A5B53]">{log.wakeTime}</td>
                    <td className="py-3 px-3 font-bold text-[#159B65]">{formatDuration(log.durationMinutes)}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center text-[#159B65]">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${i < log.quality ? 'fill-[#159B65]' : 'text-[#26332D]'}`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[#4A5B53] truncate max-w-xs">{log.note || '—'}</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        disabled={saving}
                        onClick={() => void handleDeleteLog(log.id)}
                        className="p-1 text-[#26332D] hover:text-[#159B65] disabled:opacity-40"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#DDE7E2] shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <Moon className="w-5 h-5 text-[#159B65]" />
                <h3 className="text-base font-bold text-[#26332D]">Log Sleep Session</h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-lg text-[#26332D] hover:bg-[#F4F8F6]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSleep} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Wake-up Date</label>
                <input
                  type="date"
                  required
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Bedtime</label>
                  <input
                    type="time"
                    required
                    value={bedtime}
                    onChange={(e) => setBedtime(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Wake-up Time</label>
                  <input
                    type="time"
                    required
                    value={wakeTime}
                    onChange={(e) => setWakeTime(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  />
                </div>
              </div>
              <p className="text-[11px] text-[#4A5B53]">
                Calculated duration: {formatDuration(calculateDurationMinutes(bedtime, wakeTime))} (overnight time handled automatically).
              </p>

              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">
                  Sleep Quality Rating ({qualityRating} / 5 Stars)
                </label>
                <div className="flex items-center gap-2 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setQualityRating(star)}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= qualityRating ? 'text-[#159B65] fill-[#159B65]' : 'text-[#26332D]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Notes / Interruption Logs</label>
                <textarea
                  rows={2}
                  value={sleepNotes}
                  onChange={(e) => setSleepNotes(e.target.value)}
                  placeholder="e.g. Woke up at 3am, room was hot..."
                  className="w-full text-xs p-3 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDE7E2]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDE7E2] text-xs font-bold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Record Sleep'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SleepTrackerPage;
