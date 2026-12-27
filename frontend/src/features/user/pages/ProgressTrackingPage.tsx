import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNotificationStore } from '../../../store/notificationStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import {
  TrendingUp,
  Plus,
  Scale,
  Ruler,
  Trash2,
  CheckCircle2,
  ArrowDownRight,
  ArrowUpRight,
  X,
  Save,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { finiteNumber, localDateKey, roundTo, userDataService, type GenericRecord } from '../../../services/userDataService';
import { getErrorMessage } from '../../../utils/errorMessage';

interface ProgressRecord {
  id: string;
  date: string;
  weight: number;
  waist: number;
  chest: number;
  hips: number;
  biceps: number;
  notes: string;
}

function normalizeRecord(record: GenericRecord): ProgressRecord {
  const metadata = record.metadata || {};
  return {
    id: String(record._id || record.id || ''),
    date: metadata.date
      ? String(metadata.date).slice(0, 10)
      : String(record.createdAt || '').slice(0, 10),
    weight: finiteNumber(metadata.weight, 0),
    waist: finiteNumber(metadata.waist ?? metadata.waistCm, 0),
    chest: finiteNumber(metadata.chest, 0),
    hips: finiteNumber(metadata.hips, 0),
    biceps: finiteNumber(metadata.biceps, 0),
    notes: String(metadata.notes || ''),
  };
}

function isMeasurement(record: GenericRecord): boolean {
  const metadata = record.metadata || {};
  return metadata.recordType === 'measurement' || (Boolean(metadata.date) && metadata.weight !== undefined);
}

export const ProgressTrackingPage: React.FC = () => {
  const { addNotification } = useNotificationStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [records, setRecords] = useState<ProgressRecord[]>([]);
  const [goalWeight, setGoalWeight] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [logDate, setLogDate] = useState(localDateKey());
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [chest, setChest] = useState('');
  const [hips, setHips] = useState('');
  const [biceps, setBiceps] = useState('');
  const [notes, setNotes] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; date: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchRecords = useCallback(
    () =>
      Promise.all([
        userDataService.getProgressRecords(),
        userDataService.getGoals(),
      ]),
    []
  );

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [progress, goals] = await fetchRecords();
      const measurements = progress
        .filter(isMeasurement)
        .map(normalizeRecord)
        .filter((record) => record.date && record.weight > 0)
        .sort((a, b) => b.date.localeCompare(a.date));
      setRecords(measurements);

      const weightGoal = goals.find((goal) => {
        const metadata = goal.metadata || {};
        return (
          String(metadata.category || '').toLowerCase().includes('weight') ||
          metadata.direction === 'decreasing'
        );
      });
      const target = weightGoal?.metadata?.targetValue;
      setGoalWeight(target === undefined || target === null ? null : finiteNumber(target, 0));
    } catch (loadError: unknown) {
      setError(getErrorMessage(loadError, 'Progress records could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [fetchRecords]);

  useEffect(() => {
    let active = true;
    fetchRecords()
      .then(([progress, goals]) => {
        if (!active) return;
        const measurements = progress
          .filter(isMeasurement)
          .map(normalizeRecord)
          .filter((record) => record.date && record.weight > 0)
          .sort((a, b) => b.date.localeCompare(a.date));
        setRecords(measurements);

        const weightGoal = goals.find((goal) => {
          const metadata = goal.metadata || {};
          return (
            String(metadata.category || '').toLowerCase().includes('weight') ||
            metadata.direction === 'decreasing'
          );
        });
        const target = weightGoal?.metadata?.targetValue;
        setGoalWeight(target === undefined || target === null ? null : finiteNumber(target, 0));
        setError('');
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError, 'Progress records could not be loaded.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchRecords]);

  const openModal = () => {
    const latest = records[0];
    setLogDate(localDateKey());
    setWeight(latest ? String(latest.weight) : '');
    setWaist(latest ? String(latest.waist) : '');
    setChest(latest ? String(latest.chest) : '');
    setHips(latest ? String(latest.hips) : '');
    setBiceps(latest ? String(latest.biceps) : '');
    setNotes('');
    setModalOpen(true);
  };

  const handleSaveProgress = async (event: React.FormEvent) => {
    event.preventDefault();
    if (records.some((record) => record.date === logDate)) {
      addNotification({
        type: 'error',
        message: `A measurement for ${logDate} already exists. Delete it before adding another.`,
      });
      return;
    }

    setSaving(true);
    try {
      await userDataService.createProgressRecord({
        name: 'Body measurement',
        title: `Measurements ${logDate}`,
        description: 'User-recorded body measurements',
        status: 'active',
        metadata: {
          recordType: 'measurement',
          date: logDate,
          weight: Number(weight),
          waist: Number(waist) || undefined,
          chest: Number(chest) || undefined,
          hips: Number(hips) || undefined,
          biceps: Number(biceps) || undefined,
          notes: notes.trim(),
        },
      });
      addNotification({
        type: 'success',
        message: `Saved progress record for ${logDate}.`,
      });
      setModalOpen(false);
      await loadRecords();
    } catch (saveError: unknown) {
      addNotification({
        type: 'error',
        message: getErrorMessage(saveError, 'The progress record could not be saved.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteRecord = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await userDataService.deleteProgressRecord(deleteTarget.id);
      addNotification({ type: 'success', message: 'Progress record deleted.' });
      setDeleteTarget(null);
      await loadRecords();
    } catch (deleteError: unknown) {
      addNotification({
        type: 'error',
        message: getErrorMessage(deleteError, 'The progress record could not be deleted.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => {
    const chronological = [...records].sort((a, b) => a.date.localeCompare(b.date));
    const first = chronological[0];
    const current = records[0];
    const weightDelta = first && current ? roundTo(current.weight - first.weight, 1) : 0;
    const waistDelta =
      first && current && first.waist > 0 && current.waist > 0
        ? roundTo(current.waist - first.waist, 1)
        : 0;
    return {
      currentWeight: current?.weight ?? 0,
      currentWaist: current?.waist ?? 0,
      weightDelta,
      waistDelta,
      firstWeight: first?.weight ?? 0,
    };
  }, [records]);

  const chartData = useMemo(
    () =>
      [...records]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((record) => ({
          date: record.date.slice(5),
          weight: record.weight,
          waist: record.waist || undefined,
          goal: goalWeight ?? undefined,
        })),
    [records, goalWeight]
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Biometric Evolution
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Progress & Body Measurements</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Log regular weigh-ins and body circumferences. Every entry is stored against your account.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => void loadRecords()}
            title="Reload records"
            className="p-3 rounded-2xl border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6] transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={openModal}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#159B65] text-white text-xs font-bold shadow-md hover:bg-[#159B65] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Record New Measurements</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-white border border-[#DDE7E2] text-[#26332D] rounded-2xl p-4 text-sm flex items-center justify-between gap-3">
          <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</span>
          <button onClick={() => void loadRecords()} className="text-xs font-bold underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl p-10 border border-[#DDE7E2] text-center text-sm text-[#4A5B53]">
          Loading your saved measurements…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold text-[#4A5B53] uppercase">Latest Weight</span>
                <p className="text-2xl font-black text-[#26332D] mt-1">{stats.currentWeight || '—'} kg</p>
                {records.length > 1 && (
                  <span className="text-[10px] text-[#159B65] font-bold flex items-center gap-0.5 mt-0.5">
                    {stats.weightDelta <= 0 ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                    <span>{stats.weightDelta > 0 ? '+' : ''}{stats.weightDelta} kg overall</span>
                  </span>
                )}
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                <Scale className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold text-[#4A5B53] uppercase">Latest Waist</span>
                <p className="text-2xl font-black text-[#26332D] mt-1">{stats.currentWaist || '—'} cm</p>
                {records.length > 1 && stats.waistDelta !== 0 && (
                  <span className="text-[10px] text-[#159B65] font-bold flex items-center gap-0.5 mt-0.5">
                    {stats.waistDelta <= 0 ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                    <span>{stats.waistDelta > 0 ? '+' : ''}{stats.waistDelta} cm overall</span>
                  </span>
                )}
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                <Ruler className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold text-[#4A5B53] uppercase">Saved Goal Weight</span>
                <p className="text-2xl font-black text-[#159B65] mt-1">{goalWeight !== null ? `${goalWeight} kg` : '—'}</p>
                <span className="text-[10px] text-[#4A5B53] block mt-0.5">
                  {goalWeight !== null && stats.currentWeight
                    ? `${Math.max(0, roundTo(stats.currentWeight - goalWeight, 1))} kg to go`
                    : 'Create a goal to see a target'}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold text-[#4A5B53] uppercase">Measurement Logs</span>
                <p className="text-2xl font-black text-[#26332D] mt-1">{records.length}</p>
                <span className="text-[10px] text-[#159B65] font-semibold mt-0.5">Persisted weigh-ins</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm min-w-0">
            <div className="flex items-center justify-between mb-4 gap-3">
              <div>
                <h2 className="text-base font-bold text-[#26332D]">Weight & Waist Trajectory</h2>
                <p className="text-xs text-[#4A5B53]">
                  {chartData.length
                    ? 'Chronological view of your saved measurements and active weight goal'
                    : 'Your chart appears after the first saved measurement'}
                </p>
              </div>
            </div>

            {chartData.length ? (
              <div className="h-72 w-full min-w-0 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 18, left: 0, bottom: 28 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                    <XAxis dataKey="date" stroke="#4A5B53" fontSize={12} tickLine={false} interval="preserveStartEnd" />
                    <YAxis
                      stroke="#4A5B53"
                      fontSize={12}
                      tickLine={false}
                      width={48}
                      domain={['dataMin - 2', 'dataMax + 2']}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '12px',
                        border: '1px solid #DDE7E2',
                        boxShadow: '0 8px 20px rgba(38, 51, 45, 0.08)',
                      }}
                      labelFormatter={(label) => `Recorded: ${label}`}
                      formatter={(value, name) => [
                        `${value ?? '—'} ${String(name).includes('Weight') ? 'kg' : 'cm'}`,
                        name ?? '',
                      ]}
                    />
                    <Legend
                      verticalAlign="bottom"
                      height={38}
                      wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      name="Weight (kg)"
                      stroke="#159B65"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#159B65' }}
                      connectNulls
                    />
                    <Line
                      type="monotone"
                      dataKey="waist"
                      name="Waist (cm)"
                      stroke="#159B65"
                      strokeDasharray="3 3"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#FFFFFF', stroke: '#159B65' }}
                      connectNulls
                    />
                    {goalWeight !== null && (
                      <Line
                        type="monotone"
                        dataKey="goal"
                        name={`Goal (${goalWeight} kg)`}
                        stroke="#4A5B53"
                        strokeDasharray="5 5"
                        strokeWidth={2}
                        dot={false}
                        connectNulls
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-sm text-[#4A5B53] border border-dashed border-[#DDE7E2] rounded-2xl">
                No saved measurements yet.
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
            <h2 className="text-base font-bold text-[#26332D] mb-1">Historical Measurement Log</h2>
            <p className="text-xs text-[#4A5B53] mb-4">Only records owned by your account are shown.</p>

            {records.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DDE7E2] p-8 text-center text-sm text-[#4A5B53]">
                No measurement history yet. Use “Record New Measurements” to add your first entry.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[760px]">
                  <thead>
                    <tr className="border-b border-[#DDE7E2] text-[#4A5B53] font-bold">
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Weight (kg)</th>
                      <th className="py-2.5 px-3">Waist (cm)</th>
                      <th className="py-2.5 px-3">Chest (cm)</th>
                      <th className="py-2.5 px-3">Hips (cm)</th>
                      <th className="py-2.5 px-3">Biceps (cm)</th>
                      <th className="py-2.5 px-3">Notes</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDE7E2]">
                    {records.map((record) => (
                      <tr key={record.id} className="hover:bg-[#F4F8F6] transition-colors">
                        <td className="py-3 px-3 font-bold text-[#26332D]">{record.date}</td>
                        <td className="py-3 px-3 font-black text-[#159B65]">{record.weight} kg</td>
                        <td className="py-3 px-3 text-[#26332D]">{record.waist || '—'}</td>
                        <td className="py-3 px-3 text-[#4A5B53]">{record.chest || '—'}</td>
                        <td className="py-3 px-3 text-[#4A5B53]">{record.hips || '—'}</td>
                        <td className="py-3 px-3 text-[#4A5B53]">{record.biceps || '—'}</td>
                        <td className="py-3 px-3 text-[#4A5B53] truncate max-w-xs">{record.notes || '—'}</td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => setDeleteTarget({ id: record.id, date: record.date })}
                            className="p-1 text-[#26332D] hover:text-[#26332D] transition-colors"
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
        </>
      )}

      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#DDE7E2] shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-[#159B65]" />
                <h3 className="text-base font-bold text-[#26332D]">Record Body Measurements</h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-lg text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProgress} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Weigh-in Date</label>
                <input
                  type="date"
                  required
                  max={localDateKey()}
                  value={logDate}
                  onChange={(event) => setLogDate(event.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Body Weight (kg)', value: weight, setter: setWeight, required: true, step: '0.1' },
                  { label: 'Waist (cm)', value: waist, setter: setWaist, required: false, step: '0.5' },
                  { label: 'Chest (cm)', value: chest, setter: setChest, required: false, step: '0.5' },
                  { label: 'Hips (cm)', value: hips, setter: setHips, required: false, step: '0.5' },
                ].map((field) => (
                  <div key={field.label}>
                    <label className="text-xs font-bold text-[#4A5B53] block mb-1">{field.label}</label>
                    <input
                      type="number"
                      step={field.step}
                      min="0"
                      required={field.required}
                      value={field.value}
                      onChange={(event) => field.setter(event.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] font-bold text-[#159B65] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Biceps (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={biceps}
                  onChange={(event) => setBiceps(event.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Check-in Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Water retention, pump, how clothes are fitting..."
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
                  className="px-5 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] disabled:opacity-60 flex items-center gap-2"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving…' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete progress record?"
        description={`The body measurement entry from ${deleteTarget?.date || 'this date'} will be permanently removed.`}
        tone="danger"
        confirmLabel="Delete Record"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteRecord}
      />
    </div>
  );
};

export default ProgressTrackingPage;
