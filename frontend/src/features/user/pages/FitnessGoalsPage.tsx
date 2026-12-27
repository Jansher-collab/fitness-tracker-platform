import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNotificationStore } from '../../../store/notificationStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import {
  Target,
  Plus,
  Trophy,
  CheckCircle2,
  Trash2,
  Edit,
  Clock,
  X,
  Save,
  AlertCircle,
  RefreshCw,
  Pause,
  Play,
  History,
} from 'lucide-react';
import {
  calculateGoalProgress,
  finiteNumber,
  localDateKey,
  userDataService,
  type GenericRecord,
} from '../../../services/userDataService';
import { getErrorMessage } from '../../../utils/errorMessage';

interface RawGoalHistoryEntry {
  date?: unknown;
  value?: unknown;
  note?: unknown;
}

interface GoalHistoryEntry {
  date: string;
  value: number;
  note?: string;
}

interface FitnessGoal {
  id: string;
  title: string;
  category: string;
  startValue: number;
  currentValue: number;
  targetValue: number;
  unit: string;
  deadline: string;
  status: string;
  direction: 'increasing' | 'decreasing';
  history: GoalHistoryEntry[];
}

function normalizeGoal(record: GenericRecord): FitnessGoal {
  const metadata = record.metadata || {};
  const category = String(metadata.category || 'General');
  const history = Array.isArray(metadata.history)
    ? metadata.history.map((entry: RawGoalHistoryEntry) => ({
        date: String(entry?.date || '').slice(0, 10),
        value: finiteNumber(entry?.value),
        note: String(entry?.note || ''),
      }))
    : [];
  return {
    id: String(record._id || record.id || ''),
    title: String(record.title || record.name || 'Fitness goal'),
    category,
    startValue: finiteNumber(metadata.startValue, finiteNumber(metadata.currentValue)),
    currentValue: finiteNumber(metadata.currentValue),
    targetValue: finiteNumber(metadata.targetValue),
    unit: String(metadata.unit || ''),
    deadline: String(metadata.deadline || ''),
    status: String(record.status || 'active'),
    direction: metadata.direction === 'decreasing' ? 'decreasing' : 'increasing',
    history,
  };
}

export const FitnessGoalsPage: React.FC = () => {
  const { addNotification } = useNotificationStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [progressValues, setProgressValues] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategory, setGoalCategory] = useState('Weight Loss');
  const [direction, setDirection] = useState<'increasing' | 'decreasing'>('decreasing');
  const [startVal, setStartVal] = useState('');
  const [currentVal, setCurrentVal] = useState('');
  const [targetVal, setTargetVal] = useState('');
  const [unit, setUnit] = useState('kg');
  const [deadline, setDeadline] = useState(localDateKey());

  const loadGoals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const records = await userDataService.getGoals();
      setGoals(records.map(normalizeGoal).filter((goal) => goal.id));
    } catch (loadError: unknown) {
      setError(getErrorMessage(loadError, 'Fitness goals could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    userDataService.getGoals()
      .then((records) => {
        if (!active) return;
        setGoals(records.map(normalizeGoal).filter((goal) => goal.id));
        setError('');
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(getErrorMessage(loadError, 'Fitness goals could not be loaded.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setGoalTitle('');
    setGoalCategory('Weight Loss');
    setDirection('decreasing');
    setStartVal('');
    setCurrentVal('');
    setTargetVal('');
    setUnit('kg');
    setDeadline(localDateKey());
    setModalOpen(true);
  };

  const openEditModal = (goal: FitnessGoal) => {
    setEditingId(goal.id);
    setGoalTitle(goal.title);
    setGoalCategory(goal.category);
    setDirection(goal.direction);
    setStartVal(String(goal.startValue));
    setCurrentVal(String(goal.currentValue));
    setTargetVal(String(goal.targetValue));
    setUnit(goal.unit);
    setDeadline(goal.deadline);
    setModalOpen(true);
  };

  const handleSaveGoal = async (event: React.FormEvent) => {
    event.preventDefault();
    const startValue = Number(startVal);
    const currentValue = Number(currentVal);
    const targetValue = Number(targetVal);
    if (
      !goalTitle.trim() ||
      !Number.isFinite(startValue) ||
      !Number.isFinite(currentValue) ||
      !Number.isFinite(targetValue) ||
      targetValue <= 0
    ) {
      addNotification({ type: 'error', message: 'Enter a title and valid numeric goal values.' });
      return;
    }

    setSaving(true);
    const payload = {
      name: goalTitle.trim(),
      title: goalTitle.trim(),
      description: 'User fitness goal',
      status: 'active',
      metadata: {
        category: goalCategory,
        direction,
        startValue,
        currentValue,
        targetValue,
        unit: unit.trim(),
        deadline,
      },
    };
    try {
      if (editingId) {
        await userDataService.updateGoal(editingId, payload);
        addNotification({ type: 'success', message: 'Goal updated successfully.' });
      } else {
        await userDataService.createGoal(payload);
        addNotification({ type: 'success', message: 'New fitness goal saved.' });
      }
      setModalOpen(false);
      await loadGoals();
    } catch (saveError: unknown) {
      addNotification({
        type: 'error',
        message: getErrorMessage(saveError, 'The goal could not be saved.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogProgress = async (goal: FitnessGoal) => {
    const raw = progressValues[goal.id];
    const value = Number(raw);
    if (raw === undefined || raw === '' || !Number.isFinite(value) || value < 0) {
      addNotification({ type: 'error', message: 'Enter a valid progress value.' });
      return;
    }
    try {
      await userDataService.updateGoalProgress(goal.id, value, localDateKey());
      addNotification({ type: 'success', message: 'Goal progress and history updated.' });
      setProgressValues((current) => ({ ...current, [goal.id]: '' }));
      await loadGoals();
    } catch (saveError: unknown) {
      addNotification({
        type: 'error',
        message: getErrorMessage(saveError, 'Progress could not be updated.'),
      });
    }
  };

  const handleToggleStatus = async (goal: FitnessGoal) => {
    const nextStatus = goal.status === 'paused' ? 'active' : 'paused';
    try {
      await userDataService.updateGoal(goal.id, { status: nextStatus });
      await loadGoals();
    } catch (statusError: unknown) {
      addNotification({
        type: 'error',
        message: getErrorMessage(statusError, 'Goal status could not be updated.'),
      });
    }
  };

  const confirmDeleteGoal = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await userDataService.deleteGoal(deleteTarget.id);
      addNotification({ type: 'success', message: 'Goal removed.' });
      setDeleteTarget(null);
      await loadGoals();
    } catch (deleteError: unknown) {
      addNotification({
        type: 'error',
        message: getErrorMessage(deleteError, 'The goal could not be deleted.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  const completedGoals = useMemo(
    () =>
      goals.filter((goal) =>
        calculateGoalProgress({
          startValue: goal.startValue,
          currentValue: goal.currentValue,
          targetValue: goal.targetValue,
          direction: goal.direction,
        }).completed
      ),
    [goals]
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Target Milestones
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Fitness Goals & Targets</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Goals, progress entries and history are persisted to your account and shared with your dashboard.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void loadGoals()}
            title="Reload goals"
            className="p-3 rounded-2xl border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6]"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#159B65] text-white text-xs font-bold shadow-md hover:bg-[#159B65]"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Goal</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-white border border-[#DDE7E2] text-[#26332D] rounded-2xl p-4 text-sm flex items-center justify-between gap-3">
          <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</span>
          <button onClick={() => void loadGoals()} className="text-xs font-bold underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl p-10 border border-[#DDE7E2] text-center text-sm text-[#4A5B53]">
          Loading your saved goals…
        </div>
      ) : (
        <>
          {completedGoals.length > 0 && (
            <div className="bg-[#159B65] text-white rounded-3xl p-6 shadow-md flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold">
                    Goal Achievement — {completedGoals[0].title} completed!
                  </h3>
                  <p className="text-xs text-white/90 mt-0.5">
                    Calculated from your saved starting value, current progress and goal direction.
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-white text-[#159B65] shrink-0">
                100%
              </span>
            </div>
          )}

          {goals.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 border border-[#DDE7E2] text-center text-sm text-[#4A5B53]">
              No goals saved yet. Create your first goal to start tracking progress and history.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {goals.map((goal) => {
                const progress = calculateGoalProgress({
                  startValue: goal.startValue,
                  currentValue: goal.currentValue,
                  targetValue: goal.targetValue,
                  direction: goal.direction,
                });
                const isDone = progress.completed;
                return (
                  <div
                    key={goal.id}
                    className="bg-white rounded-3xl p-6 sm:p-7 border border-[#DDE7E2] shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                          {goal.category} • {progress.direction}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                          {isDone ? <><CheckCircle2 className="w-3 h-3" /> Achieved</> : goal.status === 'paused' ? 'Paused' : 'In Progress'}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-[#26332D] leading-snug">{goal.title}</h3>

                      <div className="mt-4">
                        <div className="flex justify-between items-baseline text-xs mb-1.5">
                          <span className="font-bold text-[#26332D]">
                            {progress.currentValue} / {progress.targetValue} {goal.unit}
                          </span>
                          <span className="font-black text-sm text-[#159B65]">{progress.progressPercentage}%</span>
                        </div>
                        <div className="w-full bg-[#F4F8F6] h-3 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#159B65] transition-all duration-500"
                            style={{ width: `${progress.progressPercentage}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#4A5B53] mt-3 gap-2">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#159B65]" />
                          <span>{goal.deadline ? `Deadline: ${goal.deadline}` : 'No deadline'}</span>
                        </span>
                        <span>
                          {isDone
                            ? 'Completed'
                            : `${progress.remainingValue} ${goal.unit} to go`}
                        </span>
                      </div>

                      {goal.history.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-[#DDE7E2]">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A5B53] flex items-center gap-1">
                            <History className="w-3 h-3" /> Recent progress entries
                          </span>
                          <div className="mt-2 space-y-1">
                            {goal.history.slice(-3).reverse().map((entry, index) => (
                              <div key={`${entry.date}-${index}`} className="flex justify-between text-[11px] text-[#4A5B53]">
                                <span>{entry.date || '—'}{entry.note ? ` — ${entry.note}` : ''}</span>
                                <span className="font-bold text-[#159B65]">{entry.value} {goal.unit}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#DDE7E2] space-y-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          placeholder="New value"
                          value={progressValues[goal.id] ?? ''}
                          onChange={(event) =>
                            setProgressValues((current) => ({ ...current, [goal.id]: event.target.value }))
                          }
                          className="flex-1 min-w-0 text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                        />
                        <button
                          onClick={() => void handleLogProgress(goal)}
                          className="px-3 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65]"
                        >
                          Log progress
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <button
                          onClick={() => openEditModal(goal)}
                          className="text-xs font-bold text-[#159B65] hover:underline flex items-center gap-1"
                        >
                          <Edit className="w-3 h-3" /> Edit goal
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => void handleToggleStatus(goal)}
                            className="p-1.5 text-[#26332D] hover:text-[#159B65] rounded-lg hover:bg-[#EBF7F1]"
                            title={goal.status === 'paused' ? 'Resume goal' : 'Pause goal'}
                          >
                            {goal.status === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => setDeleteTarget({ id: goal.id, title: goal.title })}
                            className="p-1.5 text-[#26332D] hover:text-[#26332D] rounded-lg hover:bg-[#EBF7F1]"
                            title="Delete goal"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#DDE7E2] shadow-2xl space-y-4 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-[#159B65]" />
                <h3 className="text-base font-bold text-[#26332D]">
                  {editingId ? 'Edit Goal' : 'Create New Fitness Goal'}
                </h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-lg text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Goal Name</label>
                <input
                  type="text"
                  required
                  value={goalTitle}
                  onChange={(event) => setGoalTitle(event.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Category</label>
                  <select
                    value={goalCategory}
                    onChange={(event) => {
                      const category = event.target.value;
                      setGoalCategory(category);
                      if (category === 'Weight Loss') setDirection('decreasing');
                    }}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  >
                    <option value="Weight Loss">Weight Loss</option>
                    <option value="Muscle Building">Muscle Building</option>
                    <option value="Workouts">Workouts / Weekly Sessions</option>
                    <option value="Strength">Strength PR</option>
                    <option value="Daily Activity">Daily Activity & Hydration</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Direction</label>
                  <select
                    value={direction}
                    onChange={(event) => setDirection(event.target.value as 'increasing' | 'decreasing')}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  >
                    <option value="increasing">Increasing (reach or exceed)</option>
                    <option value="decreasing">Decreasing (drop to or below)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Start', value: startVal, setter: setStartVal },
                  { label: 'Current', value: currentVal, setter: setCurrentVal },
                  { label: 'Target', value: targetVal, setter: setTargetVal },
                ].map((field) => (
                  <div key={field.label}>
                    <label className="text-[11px] font-bold text-[#4A5B53] block mb-1">{field.label}</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      required
                      value={field.value}
                      onChange={(event) => field.setter(event.target.value)}
                      className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Unit</label>
                  <input
                    type="text"
                    required
                    value={unit}
                    onChange={(event) => setUnit(event.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Target Deadline</label>
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={(event) => setDeadline(event.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDE7E2]">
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
                  className="px-5 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] disabled:opacity-60 flex items-center gap-2"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving…' : 'Save Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete fitness goal?"
        description={`“${deleteTarget?.title || 'This goal'}” will be permanently removed from your saved goals.`}
        tone="danger"
        confirmLabel="Delete Goal"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteGoal}
      />
    </div>
  );
};

export default FitnessGoalsPage;
