import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { useNotificationStore } from '../../../store/notificationStore';
import { userDataService, type GenericRecord, finiteNumber, localDateKey } from '../../../services/userDataService';
import {
  Droplets,
  Minus,
  Trash2,
  Bell,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';

interface WaterLogEntry {
  id: string;
  time: string;
  amount: number;
  date: string;
}

export const WaterIntakeTrackerPage: React.FC = () => {
  const { user } = useAuthStore();
  const { addNotification } = useNotificationStore();

  const [waterGoal, setWaterGoal] = useState(2500);
  const [editingGoal, setEditingGoal] = useState(false);
  const [newGoalInput, setNewGoalInput] = useState('2500');
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [reminderInterval, setReminderInterval] = useState('2h');
  const [logs, setLogs] = useState<WaterLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [weeklyTotals, setWeeklyTotals] = useState<Record<string, number>>({});

  const todayKey = localDateKey();

  const load = useCallback(async () => {
    const [{ preferences }, records] = await Promise.all([
      userDataService.loadPreferences(),
      userDataService.getWaterLogs(),
    ]);
    const goal = finiteNumber(preferences.waterGoalMl, 2500) || 2500;
    const all = (records || [])
      .map((record: GenericRecord) => ({
        id: record._id || record.id || '',
        time: String(record.metadata?.time || ''),
        amount: finiteNumber(record.metadata?.amount),
        date: String(record.metadata?.date || ''),
      }))
      .filter((entry) => entry.id);
    const totals: Record<string, number> = {};
    for (const entry of all) {
      if (!entry.date) continue;
      totals[entry.date] = (totals[entry.date] || 0) + entry.amount;
    }
    return {
      goal,
      remindersEnabled: Boolean(preferences.waterRemindersEnabled),
      reminderInterval: preferences.waterReminderInterval || '2h',
      logs: all.filter((entry) => entry.date === todayKey).sort((a, b) => (a.time < b.time ? 1 : -1)),
      weeklyTotals: totals,
    };
  }, [todayKey]);

  useEffect(() => {
    let active = true;
    load()
      .then((data) => {
        if (!active) return;
        setWaterGoal(data.goal);
        setNewGoalInput(String(data.goal));
        setRemindersEnabled(data.remindersEnabled);
        setReminderInterval(data.reminderInterval);
        setLogs(data.logs);
        setWeeklyTotals(data.weeklyTotals);
        setLoadError(null);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Your hydration data could not be loaded. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [load]);

  const totalConsumed = useMemo(() => logs.reduce((acc, log) => acc + log.amount, 0), [logs]);
  const percentRaw = waterGoal > 0 ? Math.round((totalConsumed / waterGoal) * 100) : 0;
  const visualPercent = Math.min(100, Math.max(0, percentRaw));
  const remaining = Math.max(0, waterGoal - totalConsumed);
  const exceeded = Math.max(0, totalConsumed - waterGoal);

  const weeklyHistory = useMemo(() => {
    const days: { key: string; label: string }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push({
        key: localDateKey(d),
        label: i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      });
    }
    return days;
  }, []);

  const applyLoaded = (data: Awaited<ReturnType<typeof load>>) => {
    setWaterGoal(data.goal);
    setNewGoalInput(String(data.goal));
    setRemindersEnabled(data.remindersEnabled);
    setReminderInterval(data.reminderInterval);
    setLogs(data.logs);
    setWeeklyTotals(data.weeklyTotals);
    setLoadError(null);
  };

  const handleQuickAdd = async (amount: number) => {
    if (amount <= 0) return;
    setSaving(true);
    try {
      await userDataService.addWaterLog(amount);
      applyLoaded(await load());
      addNotification({ type: 'success', message: `Logged +${amount} ml of water.` });
    } catch {
      addNotification({ type: 'error', message: 'The water entry could not be saved.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveLast = async () => {
    if (logs.length === 0) return;
    const last = logs[0];
    setSaving(true);
    try {
      await userDataService.deleteWaterLog(last.id);
      applyLoaded(await load());
      addNotification({ type: 'info', message: `Removed ${last.amount} ml from today's intake.` });
    } catch {
      addNotification({ type: 'error', message: 'The water entry could not be removed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLog = async (id: string, amount: number) => {
    setSaving(true);
    try {
      await userDataService.deleteWaterLog(id);
      applyLoaded(await load());
      addNotification({ type: 'info', message: `Removed ${amount} ml entry.` });
    } catch {
      addNotification({ type: 'error', message: 'The water entry could not be removed.' });
    } finally {
      setSaving(false);
    }
  };

  const persistPreferences = async (patch: Parameters<typeof userDataService.savePreferences>[1]) => {
    if (!user?._id) return;
    setSaving(true);
    try {
      await userDataService.savePreferences(user._id, patch);
      addNotification({ type: 'success', message: 'Hydration settings saved.' });
    } catch {
      addNotification({ type: 'error', message: 'Hydration settings could not be saved.' });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateGoal = () => {
    const val = Number(newGoalInput);
    if (!Number.isFinite(val) || val < 500 || val > 10000) {
      addNotification({ type: 'error', message: 'Enter a goal between 500 and 10,000 ml.' });
      return;
    }
    setWaterGoal(val);
    setEditingGoal(false);
    void persistPreferences({ waterGoalMl: val });
  };

  const chartData = weeklyHistory.map((day) => ({
    day: day.label,
    amount: day.key === todayKey ? totalConsumed : finiteNumber(weeklyTotals[day.key]),
    goal: waterGoal,
  }));

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Hydration Protocol
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Water Intake Tracker</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Every entry is saved to your account and shared with your dashboard.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {editingGoal ? (
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="500"
                max="10000"
                step="100"
                value={newGoalInput}
                onChange={(e) => setNewGoalInput(e.target.value)}
                className="w-24 text-xs px-2.5 py-1.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] font-bold"
              />
              <button
                onClick={handleUpdateGoal}
                className="px-3 py-1.5 bg-[#159B65] text-white text-xs font-bold rounded-xl"
              >
                Save
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setNewGoalInput(String(waterGoal));
                setEditingGoal(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#EBF7F1] text-[#159B65] text-xs font-bold border border-[#DDE7E2]"
            >
              Goal: {waterGoal} ml (Edit)
            </button>
          )}
        </div>
      </div>

      {loadError && (
        <div className="p-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-xs font-medium text-[#26332D] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#159B65]" />
          <span>{loadError}</span>
          <button onClick={() => void load()} className="ml-auto font-bold text-[#159B65] flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-5 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col items-center justify-center text-center">
          <div className="relative w-40 h-56 rounded-3xl border-4 border-[#DDE7E2] bg-white/70 overflow-hidden shadow-inner flex flex-col justify-end p-2">
            <div
              className="w-full bg-[#159B65] rounded-2xl transition-all duration-700 ease-out flex items-center justify-center text-white font-black text-sm"
              style={{ height: `${visualPercent}%` }}
            >
              {visualPercent >= 20 && `${percentRaw}%`}
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-black text-[#26332D]">{loading ? '—' : totalConsumed}</span>
            <span className="text-xs text-[#4A5B53]"> / {waterGoal} ml</span>
            <p className={`mt-1 text-xs font-bold ${exceeded > 0 ? 'text-[#26332D]' : 'text-[#159B65]'}`}>
              {exceeded > 0
                ? `${exceeded} ml over today's goal`
                : remaining > 0
                  ? `${remaining} ml remaining today`
                  : 'Daily goal achieved'}
            </p>
          </div>
        </div>

        <div className="md:col-span-7 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#26332D] uppercase mb-1">Quick Log Water</h2>
            <p className="text-xs text-[#4A5B53] mb-4">Tap a container to record hydration instantly.</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Standard Glass', amount: 250 },
                { label: 'Gym Shaker', amount: 500 },
                { label: 'Large Flask', amount: 750 },
                { label: 'Big Jug', amount: 1000 },
              ].map((c) => (
                <button
                  key={c.amount}
                  type="button"
                  disabled={saving}
                  onClick={() => void handleQuickAdd(c.amount)}
                  className="p-3.5 rounded-2xl border border-[#DDE7E2] bg-[#F4F8F6] hover:bg-[#EBF7F1] text-left transition-all disabled:opacity-50"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#26332D]">{c.label}</span>
                    <span className="text-xs font-black text-[#159B65]">+{c.amount}ml</span>
                  </div>
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={logs.length === 0 || saving}
              onClick={() => void handleRemoveLast()}
              className="mt-3 w-full py-2.5 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs font-bold text-[#26332D] flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Minus className="w-4 h-4 text-[#159B65]" /> Remove last entry
            </button>
          </div>
          <div className="mt-4 pt-4 border-t border-[#DDE7E2] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#159B65]" />
              <span className="text-xs font-bold text-[#26332D]">Hydration Reminders</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const next = !remindersEnabled;
                  setRemindersEnabled(next);
                  void persistPreferences({ waterRemindersEnabled: next });
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  remindersEnabled ? 'bg-[#159B65] text-white' : 'bg-[#F4F8F6] text-[#4A5B53]'
                }`}
              >
                {remindersEnabled ? 'On' : 'Off'}
              </button>
              <select
                value={reminderInterval}
                onChange={(e) => {
                  setReminderInterval(e.target.value);
                  void persistPreferences({ waterReminderInterval: e.target.value });
                }}
                className="text-xs px-2.5 py-1 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6]"
              >
                <option value="1h">Every 1 Hour</option>
                <option value="2h">Every 2 Hours</option>
                <option value="3h">Every 3 Hours</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
          <h2 className="text-sm font-bold text-[#26332D] mb-1">Past 7 Days Consumption</h2>
          <p className="text-xs text-[#4A5B53] mb-4">Recorded daily volume compared with your saved goal</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                <XAxis dataKey="day" stroke="#4A5B53" fontSize={12} tickLine={false} />
                <YAxis stroke="#4A5B53" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #DDE7E2' }} />
                <ReferenceLine y={waterGoal} stroke="#4A5B53" strokeDasharray="4 4" />
                <Bar dataKey="amount" name="Consumed (ml)" fill="#159B65" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="md:col-span-5 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#26332D] mb-1">Today's Intake Log</h2>
            <p className="text-xs text-[#4A5B53] mb-3">{logs.length} entries recorded today</p>
            {loading ? (
              <div className="py-6 text-center text-xs text-[#4A5B53] flex items-center justify-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#159B65]" /> Loading entries...
              </div>
            ) : logs.length === 0 ? (
              <div className="py-6 text-center">
                <Droplets className="w-8 h-8 text-[#26332D] mx-auto mb-2" />
                <p className="text-xs text-[#4A5B53]">No water logged today yet.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {logs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs">
                    <div className="flex items-center gap-2">
                      <Droplets className="w-3.5 h-3.5 text-[#159B65]" />
                      <span className="font-bold text-[#26332D]">+{log.amount} ml</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#4A5B53]">{log.time}</span>
                      <button onClick={() => void handleDeleteLog(log.id, log.amount)} className="text-[#26332D] p-0.5">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="pt-3 border-t border-[#DDE7E2] text-center">
            <span className="text-[11px] text-[#4A5B53] flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#159B65]" /> Entries persist after reload.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WaterIntakeTrackerPage;
