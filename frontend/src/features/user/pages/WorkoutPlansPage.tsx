import React, { useCallback, useEffect, useState } from 'react';
import { useNotificationStore } from '../../../store/notificationStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { userService } from '../../../services/userService';
import {
  CalendarCheck,
  Plus,
  Clock,
  CheckCircle2,
  Trash2,
  UserCheck,
  X,
  AlertCircle,
  RefreshCw,
  Edit,
} from 'lucide-react';

interface DaySchedule {
  day: string;
  focus: string;
  exercises: string[];
  durationMinutes: number;
}

interface WorkoutPlan {
  id: string;
  title: string;
  goal: string;
  weeks: number;
  frequency: number;
  difficulty: string;
  isTrainerAssigned: boolean;
  trainerName?: string;
  isActive: boolean;
  description: string;
  schedule: DaySchedule[];
  metadata: Record<string, unknown>;
}

type PlanMetadata = {
  goal?: string;
  weeks?: number;
  frequency?: number;
  difficulty?: string;
  isTrainerAssigned?: boolean;
  trainerName?: string;
  isActive?: boolean;
  schedule?: DaySchedule[];
};

type WorkoutRecord = {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  description?: string;
  metadata?: PlanMetadata;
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

const mapWorkoutToPlan = (record: WorkoutRecord): WorkoutPlan => ({
  id: String(record._id || record.id || ''),
  title: record.title || record.name || 'Untitled workout plan',
  goal: record.metadata?.goal || 'General Fitness',
  weeks: Number(record.metadata?.weeks || 4),
  frequency: Number(record.metadata?.frequency || 3),
  difficulty: record.metadata?.difficulty || 'Beginner',
  isTrainerAssigned: Boolean(record.metadata?.isTrainerAssigned),
  trainerName: record.metadata?.trainerName,
  isActive: Boolean(record.metadata?.isActive),
  description: record.description || '',
  schedule: Array.isArray(record.metadata?.schedule) ? record.metadata?.schedule : [],
  metadata: record.metadata || {},
});

export const WorkoutPlansPage: React.FC = () => {
  const { addNotification } = useNotificationStore();

  const [filterType, setFilterType] = useState<'all' | 'custom' | 'trainer'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form State
  const [planTitle, setPlanTitle] = useState('');
  const [planGoal, setPlanGoal] = useState('Muscle Hypertrophy');
  const [durationWeeks, setDurationWeeks] = useState(8);
  const [frequencyDays, setFrequencyDays] = useState(4);
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [description, setDescription] = useState('');

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const records = await userService.getWorkouts({ limit: 200 });
      setPlans((records || []).map(mapWorkoutToPlan));
    } catch (err: unknown) {
      setError(errorMessage(err, 'Unable to load workout plans. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    userService
      .getWorkouts({ limit: 200 })
      .then((records) => {
        if (active) setPlans((records || []).map(mapWorkoutToPlan));
      })
      .catch((err: unknown) => {
        if (active) setError(errorMessage(err, 'Unable to load workout plans. Please try again.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredPlans = plans.filter((p) => {
    if (filterType === 'trainer') return p.isTrainerAssigned;
    if (filterType === 'custom') return !p.isTrainerAssigned;
    return true;
  });

  const handleSetActivePlan = async (plan: WorkoutPlan) => {
    setSaving(true);
    try {
      await Promise.all(
        plans
          .filter((p) => p.isActive && p.id !== plan.id)
          .map((p) => userService.updateWorkout(p.id, { metadata: { ...p.metadata, isActive: false } })),
      );
      const updated = await userService.updateWorkout(plan.id, {
        metadata: { ...plan.metadata, isActive: true },
      });
      setPlans((prev) =>
        prev.map((p) => (p.id === plan.id ? mapWorkoutToPlan(updated) : { ...p, isActive: false })),
      );
      addNotification({ type: 'success', message: 'Active routine updated and saved.' });
    } catch (err: unknown) {
      addNotification({ type: 'error', message: errorMessage(err, 'Could not update active routine.') });
    } finally {
      setSaving(false);
    }
  };

  const confirmDeletePlan = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await userService.deleteWorkout(deleteTarget.id);
      setPlans((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      addNotification({ type: 'success', message: 'Workout plan deleted.' });
      setDeleteTarget(null);
    } catch (err: unknown) {
      addNotification({ type: 'error', message: errorMessage(err, 'Could not delete workout plan.') });
    } finally {
      setDeleting(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setPlanTitle('');
    setPlanGoal('Muscle Hypertrophy');
    setDurationWeeks(8);
    setFrequencyDays(4);
    setDifficulty('Intermediate');
    setDescription('');
    setModalOpen(true);
  };

  const openEditModal = (plan: WorkoutPlan) => {
    setEditingId(plan.id);
    setPlanTitle(plan.title);
    setPlanGoal(plan.goal);
    setDurationWeeks(plan.weeks);
    setFrequencyDays(plan.frequency);
    setDifficulty(plan.difficulty);
    setDescription(plan.description);
    setModalOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTitle.trim()) {
      addNotification({ type: 'error', message: 'Please provide a plan title.' });
      return;
    }

    const existing = plans.find((p) => p.id === editingId);
    const payload = {
      name: planTitle.trim(),
      title: planTitle.trim(),
      description: description.trim(),
      status: 'active',
      metadata: {
        ...(existing?.metadata || {}),
        goal: planGoal,
        weeks: Number(durationWeeks),
        frequency: Number(frequencyDays),
        difficulty,
        isTrainerAssigned: existing?.isTrainerAssigned || false,
        trainerName: existing?.trainerName,
        isActive: existing?.isActive || false,
        schedule: existing?.schedule || [],
      },
    };

    setSaving(true);
    try {
      if (editingId) {
        const updated = await userService.updateWorkout(editingId, payload);
        setPlans((prev) => prev.map((p) => (p.id === editingId ? mapWorkoutToPlan(updated) : p)));
        addNotification({ type: 'success', message: 'Workout plan updated successfully!' });
      } else {
        const created = await userService.createWorkout(payload);
        setPlans((prev) => [mapWorkoutToPlan(created), ...prev]);
        addNotification({ type: 'success', message: 'Custom workout plan created successfully!' });
      }
      setModalOpen(false);
    } catch (err: unknown) {
      addNotification({ type: 'error', message: errorMessage(err, 'Failed to save workout plan.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Structured Routines
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Workout Plans & Splits</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Build multi-week training programs, inspect weekly schedules, or activate trainer-assigned routines.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#159B65] text-white text-xs font-bold shadow-md hover:bg-[#159B65] transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Create Workout Plan</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 p-1 bg-white rounded-2xl border border-[#DDE7E2] w-fit">
        {(['all', 'custom', 'trainer'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilterType(tab)}
            className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
              filterType === tab
                ? 'bg-[#159B65] text-white shadow-xs'
                : 'text-[#4A5B53] hover:text-[#26332D]'
            }`}
          >
            {tab === 'all' ? 'All Plans' : tab === 'custom' ? 'My Custom Plans' : 'Trainer Assigned'}
          </button>
        ))}
      </div>

      {/* Loading / Error States */}
      {loading && (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2]">
          <div className="w-8 h-8 border-4 border-[#DDE7E2] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-[#4A5B53]">Loading workout plans...</p>
        </div>
      )}
      {!loading && error && (
        <div className="bg-white rounded-3xl p-8 text-center border border-[#DDE7E2] space-y-3">
          <AlertCircle className="w-8 h-8 text-[#26332D] mx-auto" />
          <p className="text-sm text-[#26332D]">{error}</p>
          <button
            onClick={() => void loadPlans()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EBF7F1] text-[#159B65] text-xs font-bold"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}
      {!loading && !error && filteredPlans.length === 0 && (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2]">
          <CalendarCheck className="w-8 h-8 text-[#159B65] mx-auto mb-2" />
          <p className="text-sm font-bold text-[#26332D]">No workout plans found</p>
          <p className="text-xs text-[#4A5B53] mt-1">Create a custom plan or ask your trainer to assign one.</p>
        </div>
      )}

      {/* Plans List */}
      <div className="space-y-6">
        {filteredPlans.map((plan) => (
          <div
            key={plan.id}
            className={`bg-white rounded-3xl p-6 sm:p-8 border transition-all ${
              plan.isActive ? 'border-[#159B65] ring-2 ring-[#159B65]/10 shadow-md' : 'border-[#DDE7E2] shadow-sm'
            }`}
          >
            {/* Top Bar of Plan Card */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DDE7E2]">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  {plan.isActive && (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65] flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Active Routine</span>
                    </span>
                  )}
                  {plan.isTrainerAssigned ? (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65] flex items-center gap-1">
                      <UserCheck className="w-3 h-3" />
                      <span>{plan.trainerName}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#F4F8F6] text-[#4A5B53]">
                      Custom User Plan
                    </span>
                  )}
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F4F8F6] text-[#4A5B53]">
                    {plan.difficulty}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-[#26332D]">{plan.title}</h2>
                <p className="text-xs text-[#4A5B53] mt-1">{plan.description}</p>
              </div>

              <div className="flex items-center gap-2">
                {!plan.isActive ? (
                  <button
                    onClick={() => void handleSetActivePlan(plan)}
                    disabled={saving}
                    className="px-4 py-2 rounded-xl bg-[#EBF7F1] text-[#159B65] hover:bg-[#159B65] hover:text-white text-xs font-bold transition-colors disabled:opacity-50"
                  >
                    Set as Active Routine
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#159B65] px-3 py-1 bg-[#EBF7F1] rounded-xl">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Current Program
                  </span>
                )}
                {!plan.isTrainerAssigned && (
                  <>
                    <button
                      onClick={() => openEditModal(plan)}
                      className="p-2 text-[#26332D] hover:bg-[#EBF7F1] rounded-xl transition-colors"
                      title="Edit Plan"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget({ id: plan.id, title: plan.title })}
                      className="p-2 text-[#26332D] hover:text-[#26332D] hover:bg-[#EBF7F1] rounded-xl transition-colors"
                      title="Delete Plan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
              <div className="p-3 bg-[#F4F8F6] rounded-2xl border border-[#DDE7E2]">
                <span className="text-[10px] text-[#4A5B53] block">Duration</span>
                <span className="text-xs font-bold text-[#26332D]">{plan.weeks} Weeks</span>
              </div>
              <div className="p-3 bg-[#F4F8F6] rounded-2xl border border-[#DDE7E2]">
                <span className="text-[10px] text-[#4A5B53] block">Frequency</span>
                <span className="text-xs font-bold text-[#26332D]">{plan.frequency} Days / Week</span>
              </div>
              <div className="p-3 bg-[#F4F8F6] rounded-2xl border border-[#DDE7E2]">
                <span className="text-[10px] text-[#4A5B53] block">Primary Goal</span>
                <span className="text-xs font-bold text-[#159B65]">{plan.goal}</span>
              </div>
              <div className="p-3 bg-[#F4F8F6] rounded-2xl border border-[#DDE7E2]">
                <span className="text-[10px] text-[#4A5B53] block">Intensity</span>
                <span className="text-xs font-bold text-[#26332D]">{plan.difficulty}</span>
              </div>
            </div>

            {/* Weekly Schedule Days Breakdown */}
            <div>
              <h3 className="text-xs font-bold text-[#26332D] uppercase tracking-wider mb-3">
                Weekly Training Breakdown (Monday — Sunday)
              </h3>
              {plan.schedule.length === 0 ? (
                <p className="text-xs text-[#4A5B53]">No day-by-day schedule has been stored for this plan yet.</p>
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {plan.schedule.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-white border border-[#DDE7E2] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-[#26332D]">{item.day}</span>
                        {item.durationMinutes > 0 ? (
                          <span className="text-[10px] font-semibold text-[#159B65] flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>{item.durationMinutes}m</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-[#26332D]">Rest</span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#159B65]">{item.focus}</p>
                      {item.exercises.length > 0 && (
                        <ul className="mt-2 space-y-1 text-[11px] text-[#4A5B53]">
                          {item.exercises.map((ex, i) => (
                            <li key={i} className="truncate">• {ex}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Create Workout Plan Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-[#DDE7E2] shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-[#159B65]" />
                <h3 className="text-lg font-bold text-[#26332D]">
                  {editingId ? 'Edit Custom Workout Plan' : 'Create Custom Workout Plan'}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-[#26332D] hover:text-[#26332D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Plan Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 12-Week Powerlifting & Hypertrophy"
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Primary Goal</label>
                  <select
                    value={planGoal}
                    onChange={(e) => setPlanGoal(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  >
                    <option value="Muscle Hypertrophy">Muscle Hypertrophy</option>
                    <option value="Strength Power">Strength Power</option>
                    <option value="Fat Loss & Conditioning">Fat Loss & Conditioning</option>
                    <option value="Endurance & Marathon">Endurance & Marathon</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Duration (Weeks)</label>
                  <input
                    type="number"
                    min="1"
                    max="52"
                    value={durationWeeks}
                    onChange={(e) => setDurationWeeks(Number(e.target.value))}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Weekly Days</label>
                  <input
                    type="number"
                    min="1"
                    max="7"
                    value={frequencyDays}
                    onChange={(e) => setFrequencyDays(Number(e.target.value))}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Description / Guidelines</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Target audience, progression scheme, recovery protocols..."
                  className="w-full text-xs p-3 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#DDE7E2]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-xs font-bold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete workout plan?"
        description={`“${deleteTarget?.title || 'This plan'}” will be permanently removed from your saved routines.`}
        tone="danger"
        confirmLabel="Delete Plan"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeletePlan}
      />
    </div>
  );
};

export default WorkoutPlansPage;
