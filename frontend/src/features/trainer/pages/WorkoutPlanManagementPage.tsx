import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import {
  trainerService,
  TrainerWorkoutPlan,
  ClientProfile,
} from '../../../services/trainerService';
import {
  Dumbbell,
  Plus,
  Search,
  Trash2,
  Edit,
  CheckCircle2,
  AlertCircle,
  X,
  Save,
  Download,
  Users,
  RefreshCw,
} from 'lucide-react';

interface ExerciseRow {
  name: string;
  sets: number;
  reps: number;
  weight: number;
  restSeconds: number;
  instructions: string;
}

export const WorkoutPlanManagementPage: React.FC = () => {
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<TrainerWorkoutPlan[]>([]);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [selectedClientFilter, setSelectedClientFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planTitle, setPlanTitle] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [assignedClientId, setAssignedClientId] = useState('');
  const [category, setCategory] = useState('Strength');
  const [targetMuscle, setTargetMuscle] = useState('Full Body');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [durationWeeks, setDurationWeeks] = useState(8);
  const [frequencyDays, setFrequencyDays] = useState(4);
  const [exercises, setExercises] = useState<ExerciseRow[]>([
    { name: 'Barbell Bench Press', sets: 4, reps: 8, weight: 80, restSeconds: 90, instructions: '1s pause on chest' },
    { name: 'Barbell Back Squat', sets: 4, reps: 6, weight: 110, restSeconds: 120, instructions: 'Deep parallel depth' },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TrainerWorkoutPlan | null>(null);

  const trainerId = user?.id || user?._id || '';

  const loadData = useCallback(() => {
    Promise.all([
      trainerService.getWorkoutPlans({ trainerId }),
      trainerService.getClients({ trainerId }),
    ])
      .then(([plansData, clientsData]) => {
        setPlans(plansData || []);
        setClients(clientsData || []);

        const clientParam = searchParams.get('clientId');
        if (clientParam) {
          setSelectedClientFilter(clientParam);
        }
      })
      .catch(() => {
        setToast({ type: 'error', message: 'Failed to load workout plans repository.' });
      })
      .finally(() => setLoading(false));
  }, [trainerId, searchParams]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredPlans = plans.filter((p) => {
    const titleMatch = (p.name || p.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    const clientMatch = selectedClientFilter === 'all' || p.userId === selectedClientFilter;
    return titleMatch && clientMatch;
  });

  const openCreateModal = () => {
    setEditingPlanId(null);
    setPlanTitle('');
    setPlanDesc('');
    setAssignedClientId(clients[0]?._id || '');
    setCategory('Strength');
    setTargetMuscle('Full Body');
    setDifficulty('Intermediate');
    setDurationWeeks(8);
    setFrequencyDays(4);
    setExercises([
      { name: 'Barbell Bench Press', sets: 4, reps: 8, weight: 80, restSeconds: 90, instructions: 'Controlled descent' },
      { name: 'Incline Dumbbell Press', sets: 3, reps: 10, weight: 26, restSeconds: 90, instructions: 'Full pec stretch' },
      { name: 'Barbell Romanian Deadlift', sets: 4, reps: 8, weight: 95, restSeconds: 90, instructions: 'Hips back, neutral spine' },
    ]);
    setIsModalOpen(true);
  };

  const openEditModal = (plan: TrainerWorkoutPlan) => {
    setEditingPlanId(plan._id || plan.id || null);
    setPlanTitle(plan.name || plan.title || '');
    setPlanDesc(plan.description || '');
    setAssignedClientId(plan.userId || '');
    setCategory(plan.metadata?.category || 'Strength');
    setTargetMuscle(plan.metadata?.targetMuscle || 'Full Body');
    setDifficulty(plan.metadata?.difficulty || 'Intermediate');
    setDurationWeeks(plan.metadata?.weeks || 8);
    setFrequencyDays(plan.metadata?.frequency || 4);
    setExercises(
      plan.metadata?.exercises && plan.metadata.exercises.length > 0
        ? plan.metadata.exercises.map((e) => ({
            name: e.name,
            sets: e.sets || 3,
            reps: e.reps || 10,
            weight: e.weight || 0,
            restSeconds: e.restSeconds || 60,
            instructions: e.instructions || '',
          }))
        : [{ name: 'Barbell Squat', sets: 4, reps: 8, weight: 80, restSeconds: 90, instructions: '' }]
    );
    setIsModalOpen(true);
  };

  const handleAddExerciseRow = () => {
    setExercises((prev) => [
      ...prev,
      { name: '', sets: 3, reps: 10, weight: 20, restSeconds: 60, instructions: '' },
    ]);
  };

  const handleRemoveExerciseRow = (index: number) => {
    setExercises((prev) => prev.filter((_, i) => i !== index));
  };

  const handleExerciseChange = (index: number, field: keyof ExerciseRow, value: string | number) => {
    setExercises((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTitle.trim()) {
      setToast({ type: 'error', message: 'Please provide a plan title.' });
      return;
    }
    if (!assignedClientId) {
      setToast({ type: 'error', message: 'Please select an assigned client for this program.' });
      return;
    }

    const assignedClient = clients.find((c) => c._id === assignedClientId);
    setIsSubmitting(true);

    const payload: Partial<TrainerWorkoutPlan> = {
      name: planTitle.trim(),
      title: planTitle.trim(),
      description: planDesc.trim(),
      userId: assignedClientId,
      trainerId,
      status: 'active',
      metadata: {
        category,
        targetMuscle,
        difficulty,
        weeks: Number(durationWeeks),
        frequency: Number(frequencyDays),
        clientName: assignedClient?.fullName || assignedClient?.name || 'Assigned Client',
        isTrainerAssigned: true,
        trainerName: user?.fullName || user?.name || 'Certified Trainer',
        exercises: exercises.filter((ex) => ex.name.trim() !== ''),
      },
    };

    try {
      if (editingPlanId) {
        const updated = await trainerService.updateWorkoutPlan(editingPlanId, payload);
        setPlans((prev) => prev.map((p) => ((p._id || p.id) === editingPlanId ? updated : p)));
        setToast({ type: 'success', message: 'Workout plan updated successfully!' });
      } else {
        const created = await trainerService.createWorkoutPlan(payload);
        setPlans((prev) => [created, ...prev]);
        setToast({ type: 'success', message: 'New workout plan assigned to client!' });
      }
      setIsModalOpen(false);
    } catch {
      setToast({ type: 'error', message: 'Failed to persist workout plan to backend.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDeletePlan = async () => {
    if (!deleteTarget) return;
    const id = String(deleteTarget._id || deleteTarget.id || '');
    try {
      await trainerService.deleteWorkoutPlan(id);
      setPlans((prev) => prev.filter((p) => (p._id || p.id) !== id));
      setToast({ type: 'success', message: 'Workout program deleted.' });
      setDeleteTarget(null);
    } catch {
      setToast({ type: 'error', message: 'Could not delete workout plan.' });
    }
  };

  const handleExportPlan = (plan: TrainerWorkoutPlan) => {
    const lines = [
      `Client: ${plan.metadata?.clientName || 'Assigned Athlete'}`,
      `Duration: ${plan.metadata?.weeks || 8} Weeks | Frequency: ${plan.metadata?.frequency || 4} days/week`,
      `Difficulty: ${plan.metadata?.difficulty || 'Intermediate'} | Target: ${plan.metadata?.targetMuscle || 'Full Body'}`,
      `Overview: ${plan.description || 'Custom periodized split created by certified coach.'}`,
    ];

    if (plan.metadata?.exercises) {
      plan.metadata.exercises.forEach((ex, idx) => {
        lines.push(
          `Exercise ${idx + 1}: ${ex.name} â€” ${ex.sets} Sets x ${ex.reps} Reps (${ex.weight ? ex.weight + ' kg' : 'Bodyweight'}), Rest: ${ex.restSeconds || 60}s. ${ex.instructions || ''}`
        );
      });
    }

    trainerService.exportToPDF(plan.name || plan.title || 'Workout Program', [
      { title: 'Prescription & Periodization Structure', lines },
    ]);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Toast Notification */}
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

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-2.5 py-0.5 rounded-full">
            Programming Hub
          </span>
          <h1 className="text-2xl font-extrabold text-[#26332D] mt-1">Workout Plan Management</h1>
          <p className="text-xs text-[#4A5B53] mt-0.5">
            Design periodized resistance splits, volume prescriptions, and automatically sync to client panels.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs sm:text-sm font-semibold hover:bg-[#159B65] transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Create Workout Plan</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search plans by program title or exercises..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-[#4A5B53] font-medium shrink-0">
            <Users className="w-3.5 h-3.5 text-[#159B65]" />
            <span>Filter Client:</span>
          </div>
          <select
            value={selectedClientFilter}
            onChange={(e) => setSelectedClientFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] bg-white focus:outline-none focus:border-[#159B65]"
          >
            <option value="all">All Clients ({clients.length})</option>
            {clients.map((c) => (
              <option key={c._id} value={c._id}>
                {c.fullName || c.name || c.email}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Plans List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px]">
          <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mb-3" />
          <p className="text-xs font-semibold text-[#4A5B53]">Loading custom workout routines...</p>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 border border-[#DDE7E2] text-center text-[#4A5B53]">
          <Dumbbell className="w-10 h-10 text-[#DDE7E2] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#26332D]">No Workout Plans Authored Yet</h3>
          <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
            Build your first resistance program with tailored sets, reps, and technical cues for your athletes.
          </p>
          <button
            onClick={openCreateModal}
            className="mt-4 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition-colors"
          >
            + Create First Plan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredPlans.map((plan) => {
            const planId = plan._id || plan.id || '';
            const exCount = plan.metadata?.exercises?.length || 0;
            return (
              <div
                key={planId}
                className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex flex-col justify-between hover:border-[#159B65]/40 transition-all space-y-4"
              >
                <div className="space-y-3">
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                          {plan.metadata?.category || 'Strength'}
                        </span>
                        <span className="text-[10px] font-semibold text-[#4A5B53]">
                          {plan.metadata?.difficulty || 'Intermediate'}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-[#26332D]">
                        {plan.name || plan.title || 'Workout Plan'}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleExportPlan(plan)}
                        className="p-1.5 rounded-lg text-[#4A5B53] hover:bg-[#F4F8F6] hover:text-[#26332D]"
                        title="Download PDF Prescription"
                      >
                        <Download className="w-4 h-4 text-[#159B65]" />
                      </button>
                      <button
                        onClick={() => openEditModal(plan)}
                        className="p-1.5 rounded-lg text-[#4A5B53] hover:bg-[#F4F8F6] hover:text-[#26332D]"
                        title="Edit Plan"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(plan)}
                        className="p-1.5 rounded-lg text-[#4A5B53] hover:bg-[#EBF7F1] hover:text-[#26332D]"
                        title="Delete Plan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-[#4A5B53] line-clamp-2">
                    {plan.description || 'Periodized routine targeted at muscular hypertrophy and biomechanical strength.'}
                  </p>

                  {/* Program Metrics Chips */}
                  <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[#F4F8F6] text-center border border-[#DDE7E2]/60 text-xs">
                    <div>
                      <span className="text-[10px] font-semibold text-[#4A5B53]">Duration</span>
                      <p className="font-bold text-[#26332D]">{plan.metadata?.weeks || 8} Weeks</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-[#4A5B53]">Frequency</span>
                      <p className="font-bold text-[#26332D]">{plan.metadata?.frequency || 4} Days/wk</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-[#4A5B53]">Exercises</span>
                      <p className="font-bold text-[#26332D]">{exCount} Movements</p>
                    </div>
                  </div>

                  {/* Assigned Client Tag */}
                  <div className="flex items-center gap-2 pt-1 text-xs text-[#4A5B53]">
                    <Users className="w-3.5 h-3.5 text-[#159B65]" />
                    <span>Assigned to: <strong className="text-[#26332D]">{plan.metadata?.clientName || 'Assigned Client'}</strong></span>
                  </div>

                  {/* Exercise Highlights preview */}
                  {plan.metadata?.exercises && plan.metadata.exercises.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-[#4A5B53] uppercase tracking-wider">
                        Prescribed Exercises
                      </span>
                      <div className="space-y-1">
                        {plan.metadata.exercises.slice(0, 3).map((ex, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-white border border-[#DDE7E2]"
                          >
                            <span className="font-medium text-[#26332D]">{ex.name}</span>
                            <span className="text-[11px] font-semibold text-[#159B65]">
                              {ex.sets} x {ex.reps} {ex.weight ? `(${ex.weight}kg)` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#DDE7E2] flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#159B65] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Active in User Panel</span>
                  </span>
                  <button
                    onClick={() => openEditModal(plan)}
                    className="text-xs font-semibold text-[#159B65] hover:underline"
                  >
                    Modify Routine â†’
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Plan Builder / Editor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 max-w-2xl w-full border border-[#DDE7E2] shadow-xl my-8 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2] shrink-0">
              <div>
                <h3 className="text-base font-extrabold text-[#26332D]">
                  {editingPlanId ? 'Edit Workout Plan' : 'Design New Workout Program'}
                </h3>
                <p className="text-xs text-[#4A5B53]">
                  Prescribe periodized exercises and sets directly synced to the athlete's account
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-[#4A5B53] hover:bg-[#F4F8F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="space-y-4 mt-4 overflow-y-auto pr-1 flex-1">
              {/* Title & Client */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Program Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Upper / Lower Hypertrophy Split"
                    value={planTitle}
                    onChange={(e) => setPlanTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Assign to Client *</label>
                  <select
                    required
                    value={assignedClientId}
                    onChange={(e) => setAssignedClientId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs bg-white text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  >
                    <option value="">Select Athlete</option>
                    {clients.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.fullName || c.name || c.email}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Category, Difficulty, Weeks, Days */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs bg-white text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  >
                    <option value="Strength">Strength</option>
                    <option value="Hypertrophy">Hypertrophy</option>
                    <option value="Fat Loss">Fat Loss</option>
                    <option value="Mobility & Core">Mobility & Core</option>
                    <option value="Endurance">Endurance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs bg-white text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                    <option value="Athlete">Athlete</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Weeks</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={durationWeeks}
                    onChange={(e) => setDurationWeeks(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Days/Wk</label>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={frequencyDays}
                    onChange={(e) => setFrequencyDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">Periodization Notes / Instructions</label>
                <textarea
                  rows={2}
                  value={planDesc}
                  onChange={(e) => setPlanDesc(e.target.value)}
                  placeholder="e.g. 4-week linear overload progression targeting mechanical tension..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65]"
                />
              </div>

              {/* Exercise Prescription Table */}
              <div className="space-y-2 pt-2 border-t border-[#DDE7E2]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#26332D]">Prescribed Exercises</span>
                  <button
                    type="button"
                    onClick={handleAddExerciseRow}
                    className="flex items-center gap-1 text-xs font-semibold text-[#159B65] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Movement</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {exercises.map((ex, index) => (
                    <div
                      key={index}
                      className="p-3 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6]/50 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Movement Name (e.g. Barbell Squat)"
                          value={ex.name}
                          onChange={(e) => handleExerciseChange(index, 'name', e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg border border-[#DDE7E2] text-xs text-[#26332D] bg-white focus:outline-none focus:border-[#159B65]"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveExerciseRow(index)}
                          className="p-1.5 text-[#4A5B53] hover:text-[#26332D] hover:bg-[#EBF7F1] rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-4 gap-2 text-xs">
                        <div>
                          <label className="block text-[10px] text-[#4A5B53]">Sets</label>
                          <input
                            type="number"
                            min={1}
                            value={ex.sets}
                            onChange={(e) => handleExerciseChange(index, 'sets', Number(e.target.value))}
                            className="w-full px-2 py-1 rounded-lg border border-[#DDE7E2] text-xs text-[#26332D] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#4A5B53]">Reps</label>
                          <input
                            type="number"
                            min={1}
                            value={ex.reps}
                            onChange={(e) => handleExerciseChange(index, 'reps', Number(e.target.value))}
                            className="w-full px-2 py-1 rounded-lg border border-[#DDE7E2] text-xs text-[#26332D] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#4A5B53]">Weight (kg)</label>
                          <input
                            type="number"
                            min={0}
                            value={ex.weight}
                            onChange={(e) => handleExerciseChange(index, 'weight', Number(e.target.value))}
                            className="w-full px-2 py-1 rounded-lg border border-[#DDE7E2] text-xs text-[#26332D] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#4A5B53]">Rest (s)</label>
                          <input
                            type="number"
                            min={0}
                            value={ex.restSeconds}
                            onChange={(e) => handleExerciseChange(index, 'restSeconds', Number(e.target.value))}
                            className="w-full px-2 py-1 rounded-lg border border-[#DDE7E2] text-xs text-[#26332D] bg-white"
                          />
                        </div>
                      </div>

                      <input
                        type="text"
                        placeholder="Technical cues (e.g. Pause 1s, focus on knee alignment)"
                        value={ex.instructions}
                        onChange={(e) => handleExerciseChange(index, 'instructions', e.target.value)}
                        className="w-full px-2.5 py-1 rounded-lg border border-[#DDE7E2] text-[11px] text-[#4A5B53] bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDE7E2] shrink-0">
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
                  <span>{isSubmitting ? 'Saving Plan...' : 'Save & Assign Plan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete assigned workout program?"
        description={`â€œ${deleteTarget?.title || 'This program'}â€ will be removed from the client's assigned plans.`}
        tone="danger"
        confirmLabel="Delete Program"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeletePlan}
      />
    </div>
  );
};

export default WorkoutPlanManagementPage;
