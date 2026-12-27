import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import {
  trainerService,
  ClientProfile,
} from '../../../services/trainerService';
import {
  Users,
  Plus,
  Scale,
  Activity,
  CheckCircle2,
  AlertCircle,
  X,
  Save,
  RefreshCw,
  ArrowDownRight,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface ProgressLog {
  _id: string;
  name?: string;
  description?: string;
  createdAt?: string;
  metadata?: {
    date?: string;
    weight?: number;
    bodyFatPercentage?: number;
    waistCm?: number;
    adherenceRate?: number;
    notes?: string;
    coachFeedback?: string;
  };
}

export const ClientProgressMonitoringPage: React.FC = () => {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [progressLogs, setProgressLogs] = useState<ProgressLog[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Note Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [weightInput, setWeightInput] = useState(75.5);
  const [bfInput, setBfInput] = useState(18.5);
  const [waistInput, setWaistInput] = useState(82);
  const [noteText, setNoteText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trainerId = user?.id || user?._id || '';
  const [initialClientId] = useState(() => searchParams.get('clientId'));

  const loadData = useCallback(() => {
    trainerService
      .getClients({ trainerId })
      .then((clientsData) => {
        setClients(clientsData || []);

        const initialClient =
          clientsData?.find((c: ClientProfile) => c._id === initialClientId) || clientsData?.[0];

        if (initialClient) {
          setSelectedClientId(initialClient._id);
          return trainerService.getClientProgress(initialClient._id).then((logs) => {
            setProgressLogs(logs || []);
          });
        }
      })
      .catch(() => {
        setToast({ type: 'error', message: 'Failed to synchronize client progress metrics.' });
      })
      .finally(() => setLoading(false));
  }, [trainerId, initialClientId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectClient = async (clientId: string) => {
    setSelectedClientId(clientId);
    setSearchParams({ clientId });
    try {
      const logs = await trainerService.getClientProgress(clientId);
      setProgressLogs(logs || []);
    } catch {
      setToast({ type: 'error', message: 'Could not fetch logs for athlete.' });
    }
  };

  const currentClient = clients.find((c) => c._id === selectedClientId) || clients[0];

  // Derive weight/body-fat trend strictly from persisted progress logs (chronological)
  const sortedLogs = [...progressLogs].sort((a, b) => {
    const da = new Date(a.metadata?.date || a.createdAt || 0).getTime();
    const db = new Date(b.metadata?.date || b.createdAt || 0).getTime();
    return da - db;
  });

  const weightTrendData = sortedLogs
    .filter((p) => typeof p.metadata?.weight === 'number' || typeof p.metadata?.bodyFatPercentage === 'number')
    .map((p) => ({
      date: p.metadata?.date || p.createdAt?.split('T')[0] || 'Entry',
      weight: p.metadata?.weight ?? null,
      bodyFat: p.metadata?.bodyFatPercentage ?? null,
    }));

  const consistencyData = sortedLogs.map((p, index) => ({
    week: p.metadata?.date || p.createdAt?.split('T')[0] || `Entry ${index + 1}`,
    rate: typeof p.metadata?.adherenceRate === 'number' ? p.metadata.adherenceRate : 100,
  }));

  const latestLog = sortedLogs[sortedLogs.length - 1];
  const firstLog = sortedLogs[0];
  const latestWeight =
    typeof latestLog?.metadata?.weight === 'number'
      ? latestLog.metadata.weight
      : typeof currentClient?.weight === 'number'
      ? currentClient.weight
      : null;
  const weightDelta =
    sortedLogs.length >= 2 &&
    typeof latestLog?.metadata?.weight === 'number' &&
    typeof firstLog?.metadata?.weight === 'number'
      ? Number((latestLog.metadata.weight - firstLog.metadata.weight).toFixed(1))
      : null;
  const latestBodyFat =
    typeof latestLog?.metadata?.bodyFatPercentage === 'number' ? latestLog.metadata.bodyFatPercentage : null;
  const bodyFatDelta =
    sortedLogs.length >= 2 &&
    typeof latestLog?.metadata?.bodyFatPercentage === 'number' &&
    typeof firstLog?.metadata?.bodyFatPercentage === 'number'
      ? Number((latestLog.metadata.bodyFatPercentage - firstLog.metadata.bodyFatPercentage).toFixed(1))
      : null;

  const handleSaveObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentClient) return;

    setIsSubmitting(true);
    const today = new Date().toISOString().split('T')[0];
    const payload = {
      name: `${currentClient.fullName || 'Client'} Check-in - ${today}`,
      userId: currentClient._id,
      trainerId,
      status: 'active',
      metadata: {
        date: today,
        weight: Number(weightInput),
        bodyFatPercentage: Number(bfInput),
        waistCm: Number(waistInput),
        coachFeedback: noteText,
        recordedByTrainer: true,
      },
    };

    try {
      const created = await trainerService.logClientFeedback(payload);
      setProgressLogs((prev) => [created, ...prev]);
      setToast({ type: 'success', message: 'Biometric observation logged successfully!' });
      setIsModalOpen(false);
      setNoteText('');
    } catch {
      setToast({ type: 'error', message: 'Failed to record observation.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportPDF = () => {
    if (!currentClient) return;
    const latestEntry = weightTrendData[weightTrendData.length - 1];
    const lines = [
      `Athlete: ${currentClient.fullName || currentClient.name || 'Athlete'} (${currentClient.email})`,
      `Current Weight: ${latestWeight !== null ? `${latestWeight} kg` : 'Not logged'} | Fitness Level: ${currentClient.fitnessLevel || 'Not specified'}`,
      `Primary Goals: ${currentClient.fitnessGoals?.length ? currentClient.fitnessGoals.join(', ') : 'None listed'}`,
      `Latest Biometric Log: Weight: ${latestEntry?.weight ?? 'N/A'} kg, Est Body Fat: ${latestEntry?.bodyFat ?? latestBodyFat ?? 'N/A'}%`,
      `Observations History:`,
      ...(progressLogs.length > 0
        ? progressLogs.map(
            (l) =>
              `- ${l.metadata?.date || 'Entry'}: Weight ${l.metadata?.weight ?? 'N/A'} kg - ${l.metadata?.notes || l.metadata?.coachFeedback || 'Biometrics logged'}`
          )
        : ['No observation records logged yet.']),
    ];

    trainerService.exportToPDF(`${currentClient.fullName || 'Client'}_Progress_Report`, [
      { title: 'Athletic Transformation & Biometric Dossier', lines },
    ]);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Toast */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/30'
              : 'bg-[#EBF7F1] text-[#26332D] border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-xs font-semibold underline ml-4 hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header Banner & Athlete Selector */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-2.5 py-0.5 rounded-full">
            Performance Analytics
          </span>
          <h1 className="text-2xl font-extrabold text-[#26332D] mt-1">Client Progress Monitoring</h1>
          <p className="text-xs text-[#4A5B53] mt-0.5">
            Evaluate weight trajectories, adherence rates, and body composition transformation metrics.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedClientId}
            onChange={(e) => handleSelectClient(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-bold bg-white text-[#26332D] focus:outline-none focus:border-[#159B65]"
          >
            {clients.map((c) => (
              <option key={c._id} value={c._id}>
                Athlete: {c.fullName || c.name || c.email}
              </option>
            ))}
          </select>

          <button
            onClick={handleExportPDF}
            className="px-3 py-2 rounded-xl bg-white border border-[#DDE7E2] text-xs font-semibold text-[#159B65] hover:bg-[#EBF7F1] transition-colors"
          >
            Export PDF
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition-colors shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Check-in</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px]">
          <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mb-3" />
          <p className="text-xs font-semibold text-[#4A5B53]">Loading transformation records...</p>
        </div>
      ) : !currentClient ? (
        <div className="bg-white rounded-2xl p-12 border border-[#DDE7E2] text-center text-[#4A5B53]">
          <Users className="w-10 h-10 text-[#DDE7E2] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#26332D]">No client selected</h3>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Athlete Profile Overview Card */}
          <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#159B65] text-white font-extrabold text-xl flex items-center justify-center shadow-sm">
                {currentClient.fullName?.charAt(0) || currentClient.name?.charAt(0) || 'A'}
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold text-[#26332D]">
                    {currentClient.fullName || currentClient.name || 'Athlete'}
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                    {currentClient.fitnessLevel || 'Intermediate'}
                  </span>
                </div>
                <p className="text-xs text-[#4A5B53]">{currentClient.email}</p>
                <div className="flex items-center gap-1.5 pt-1 text-xs text-[#4A5B53]">
                  <span>Goals:</span>
                  {(currentClient.fitnessGoals || ['Strength Training', 'Fat Loss']).map((g, i) => (
                    <span key={i} className="font-semibold text-[#26332D]">
                      {g}{i < (currentClient.fitnessGoals?.length || 2) - 1 ? ',' : ''}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Metric Badges */}
            <div className="grid grid-cols-3 gap-3 text-center sm:w-auto w-full">
              <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]">
                <span className="text-[10px] font-bold uppercase text-[#4A5B53]">Current Weight</span>
                <p className="text-base font-extrabold text-[#26332D] mt-0.5">
                  {latestWeight !== null ? `${latestWeight} kg` : 'Not logged'}
                </p>
                <span className="text-[10px] text-[#159B65] font-semibold flex items-center justify-center gap-0.5">
                  {weightDelta !== null ? (
                    <>
                      <ArrowDownRight className="w-3 h-3" />
                      {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
                    </>
                  ) : (
                    `${sortedLogs.length} check-in(s)`
                  )}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]">
                <span className="text-[10px] font-bold uppercase text-[#4A5B53]">Est. Body Fat</span>
                <p className="text-base font-extrabold text-[#26332D] mt-0.5">
                  {latestBodyFat !== null ? `${latestBodyFat}%` : 'Not logged'}
                </p>
                <span className="text-[10px] text-[#159B65] font-semibold flex items-center justify-center gap-0.5">
                  {bodyFatDelta !== null ? (
                    <>
                      <ArrowDownRight className="w-3 h-3" />
                      {bodyFatDelta > 0 ? `+${bodyFatDelta}` : bodyFatDelta}%
                    </>
                  ) : (
                    'From check-ins'
                  )}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]">
                <span className="text-[10px] font-bold uppercase text-[#4A5B53]">Logged Entries</span>
                <p className="text-base font-extrabold text-[#159B65] mt-0.5">{sortedLogs.length}</p>
                <span className="text-[10px] text-[#4A5B53] font-medium">
                  {latestLog?.metadata?.waistCm ? `Waist ${latestLog.metadata.waistCm} cm` : 'Persisted records'}
                </span>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Weight Progression Chart */}
            <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#DDE7E2]">
                <div>
                  <h3 className="text-base font-bold text-[#26332D]">Weight & Body Composition Trend</h3>
                  <p className="text-xs text-[#4A5B53]">Biometric timeline progression (kg)</p>
                </div>
                <Scale className="w-5 h-5 text-[#159B65]" />
              </div>

              <div className="h-56 w-full">
                {weightTrendData.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#4A5B53] bg-[#F4F8F6]/60 rounded-xl border border-dashed border-[#DDE7E2] p-4">
                    <Scale className="w-6 h-6 text-[#159B65] mb-2" />
                    <p className="font-semibold text-[#26332D]">No weight logs recorded yet</p>
                    <p className="mt-1">Log a biometric check-in to plot this athlete&apos;s progression curve.</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weightTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#159B65" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#159B65" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#4A5B53' }} axisLine={false} />
                      <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11, fill: '#4A5B53' }} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderRadius: '12px',
                          border: '1px solid #DDE7E2',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="weight"
                        name="Weight (kg)"
                        stroke="#159B65"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#colorWeight)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Routine Adherence Chart */}
            <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#DDE7E2]">
                <div>
                  <h3 className="text-base font-bold text-[#26332D]">Check-in & Adherence Timeline</h3>
                  <p className="text-xs text-[#4A5B53]">Recorded check-in activity across sessions</p>
                </div>
                <Activity className="w-5 h-5 text-[#159B65]" />
              </div>

              <div className="h-56 w-full">
                {consistencyData.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#4A5B53] bg-[#F4F8F6]/60 rounded-xl border border-dashed border-[#DDE7E2] p-4">
                    <Activity className="w-6 h-6 text-[#159B65] mb-2" />
                    <p className="font-semibold text-[#26332D]">No check-in history yet</p>
                    <p className="mt-1">Check-in adherence bars appear automatically as entries are recorded.</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={consistencyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                      <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#4A5B53' }} axisLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#4A5B53' }} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderRadius: '12px',
                          border: '1px solid #DDE7E2',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="rate" name="Check-in Score %" fill="#159B65" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Observations & Check-ins History Table */}
          <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div>
                <h3 className="text-base font-bold text-[#26332D]">Coach Observations & Biometric Logs</h3>
                <p className="text-xs text-[#4A5B53]">
                  Historical weigh-ins, circumference measurements, and coach progression feedback
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="text-xs font-semibold text-[#159B65] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Entry</span>
              </button>
            </div>

            <div className="space-y-3">
              {progressLogs.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#4A5B53]">
                  No specific observation notes recorded for this athlete yet. Click "Add Entry" to log a check-in.
                </div>
              ) : (
                progressLogs.map((log) => (
                  <div
                    key={log._id}
                    className="p-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#26332D]">
                          {log.name || 'Check-in'}
                        </span>
                        <span className="text-[10px] text-[#4A5B53]">
                          {log.metadata?.date || log.createdAt?.split('T')[0]}
                        </span>
                      </div>
                      <p className="text-xs text-[#4A5B53]">
                        {log.metadata?.notes || log.metadata?.coachFeedback || log.description || 'Biometrics updated.'}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-xs shrink-0 font-semibold text-[#26332D]">
                      {log.metadata?.weight && (
                        <span className="px-2.5 py-1 rounded-lg bg-white border border-[#DDE7E2]">
                          Weight: {log.metadata.weight} kg
                        </span>
                      )}
                      {log.metadata?.waistCm && (
                        <span className="px-2.5 py-1 rounded-lg bg-white border border-[#DDE7E2]">
                          Waist: {log.metadata.waistCm} cm
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Observation Check-in Modal */}
      {isModalOpen && currentClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-[#DDE7E2] shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div>
                <h3 className="text-base font-extrabold text-[#26332D]">Log Athlete Check-in</h3>
                <p className="text-xs text-[#4A5B53]">
                  Athlete: <strong className="text-[#26332D]">{currentClient.fullName || currentClient.name}</strong>
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-[#4A5B53] hover:bg-[#F4F8F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveObservation} className="space-y-3.5 mt-4">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={weightInput}
                    onChange={(e) => setWeightInput(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDE7E2] text-xs font-bold text-[#26332D]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">Body Fat %</label>
                  <input
                    type="number"
                    step="0.1"
                    value={bfInput}
                    onChange={(e) => setBfInput(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDE7E2] text-xs font-bold text-[#26332D]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">Waist (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={waistInput}
                    onChange={(e) => setWaistInput(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDE7E2] text-xs font-bold text-[#26332D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">
                  Coach Feedback / Biomechanical Notes
                </label>
                <textarea
                  rows={3}
                  required
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="e.g. Squat depth verified on video. Prescribed +50g carbs on training days..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDE7E2]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4A5B53] hover:bg-[#F4F8F6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50 shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Saving...' : 'Record Observation'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientProgressMonitoringPage;
