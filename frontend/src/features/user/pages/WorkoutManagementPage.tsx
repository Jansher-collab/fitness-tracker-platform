import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import { useNotificationStore } from '../../../store/notificationStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { userService } from '../../../services/userService';
import {
  Dumbbell,
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Edit,
  Play,
  X,
  Save,
} from 'lucide-react';

const errorMessage = (error: unknown, fallback: string): string => {
  if (error && typeof error === 'object') {
    const record = error as Record<string, unknown>;
    if (typeof record.message === 'string' && record.message) return record.message;
  }
  return fallback;
};

interface ExerciseItem {
  name: string;
  sets: number;
  reps: number;
  weight: number;
}

interface WorkoutItem {
  _id?: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string; // 'completed' | 'pending'
  userId?: string;
  metadata?: {
    category: string;
    targetMuscle: string;
    durationMinutes: number;
    difficulty: string;
    scheduledDate: string;
    caloriesBurned?: number;
    exercises?: ExerciseItem[];
  };
}

export const WorkoutManagementPage: React.FC = () => {
  const { user } = useAuthStore();
  const { addNotification } = useNotificationStore();

  const [workouts, setWorkouts] = useState<WorkoutItem[]>([]);
  const [, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'pending'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modal State (Create / Edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [workoutName, setWorkoutName] = useState('');
  const [category, setCategory] = useState('Strength');
  const [targetMuscle, setTargetMuscle] = useState('Upper Body');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);

  // Load Workouts from backend
  const fetchWorkoutsRequest = () => {
    const { user: currentUser } = useAuthStore.getState();
    return userService.getWorkouts({ userId: currentUser?.id || currentUser?._id });
  };

  const fetchWorkouts = async () => {
    setLoading(true);
    try {
      const data = await userService.getWorkouts({ userId: user?.id || user?._id });
      setWorkouts(Array.isArray(data) ? data : []);
      setLoadError(null);
    } catch {
      setWorkouts([]);
      setLoadError('Saved workouts could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchWorkoutsRequest()
      .then((data) => {
        if (!active) return;
        setWorkouts(Array.isArray(data) ? data : []);
        setLoadError(null);
      })
      .catch(() => {
        if (!active) return;
        setWorkouts([]);
        setLoadError('Saved workouts could not be loaded. Please try again.');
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
    setWorkoutName('');
    setCategory('Strength');
    setTargetMuscle('Upper Body');
    setDurationMinutes(45);
    setDifficulty('Intermediate');
    setScheduledDate(new Date().toISOString().split('T')[0]);
    setDescription('');
    setExercises([{ name: '', sets: 3, reps: 10, weight: 0 }]);
    setModalOpen(true);
  };

  const openEditModal = (workout: WorkoutItem) => {
    setEditingId(workout._id || workout.id || null);
    setWorkoutName(workout.name || workout.title || '');
    setCategory(workout.metadata?.category || 'Strength');
    setTargetMuscle(workout.metadata?.targetMuscle || 'Upper Body');
    setDurationMinutes(workout.metadata?.durationMinutes || 45);
    setDifficulty(workout.metadata?.difficulty || 'Intermediate');
    setScheduledDate(workout.metadata?.scheduledDate || new Date().toISOString().split('T')[0]);
    setDescription(workout.description || '');
    setExercises(workout.metadata?.exercises || []);
    setModalOpen(true);
  };

  const handleAddExerciseRow = () => {
    setExercises([...exercises, { name: '', sets: 3, reps: 10, weight: 20 }]);
  };

  const handleRemoveExerciseRow = (index: number) => {
    setExercises(exercises.filter((_, i) => i !== index));
  };

  const handleExerciseChange = (
    index: number,
    field: keyof ExerciseItem,
    value: ExerciseItem[keyof ExerciseItem],
  ) => {
    const updated = [...exercises];
    updated[index] = { ...updated[index], [field]: value };
    setExercises(updated);
  };

  const handleSaveWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workoutName.trim()) {
      addNotification({ type: 'error', message: 'Please provide a workout name.' });
      return;
    }

    const payload = {
      name: workoutName.trim(),
      title: workoutName.trim(),
      description,
      status: 'pending',
      metadata: {
        category,
        targetMuscle,
        durationMinutes: Number(durationMinutes),
        difficulty,
        scheduledDate,
        caloriesBurned: Math.round(Number(durationMinutes) * 8.5),
        exercises,
      },
    };

    try {
      if (editingId) {
        await userService.updateWorkout(editingId, payload);
        setWorkouts(
          workouts.map((w) => (w._id === editingId || w.id === editingId ? { ...w, ...payload } : w))
        );
        addNotification({ type: 'success', message: 'Workout updated successfully!' });
      } else {
        const created = await userService.createWorkout(payload);
        if (created) {
          setWorkouts([created, ...workouts]);
        } else {
          await fetchWorkouts();
        }
        addNotification({ type: 'success', message: 'New workout created successfully!' });
      }
      setModalOpen(false);
    } catch (err: unknown) {
      addNotification({ type: 'error', message: errorMessage(err, 'Failed to save workout.') });
    }
  };

  const confirmDeleteWorkout = async () => {
    if (!deleteTarget) return;
    try {
      await userService.deleteWorkout(deleteTarget.id);
      setWorkouts(workouts.filter((w) => w._id !== deleteTarget.id && w.id !== deleteTarget.id));
      addNotification({ type: 'info', message: 'Workout deleted successfully.' });
      setDeleteTarget(null);
    } catch {
      addNotification({ type: 'error', message: 'The workout could not be deleted.' });
    }
  };

  const toggleStatus = async (workout: WorkoutItem) => {
    const newStatus = workout.status === 'completed' ? 'pending' : 'completed';
    const id = workout._id || workout.id;
    if (!id) return;
    try {
      await userService.updateWorkout(id, { status: newStatus });
      setWorkouts(
        workouts.map((w) => (w._id === id || w.id === id ? { ...w, status: newStatus } : w))
      );
      addNotification({
        type: 'success',
        message: `Workout marked as ${newStatus}!`,
      });
    } catch {
      setWorkouts(
        workouts.map((w) => (w._id === id || w.id === id ? { ...w, status: newStatus } : w))
      );
    }
  };

  // Filtered workouts list
  const filteredWorkouts = workouts.filter((w) => {
    const matchesStatus = filterStatus === 'all' || w.status === filterStatus;
    const matchesCat = categoryFilter === 'all' || w.metadata?.category === categoryFilter;
    const matchesSearch =
      w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.metadata?.targetMuscle || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesCat && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Workout Hub
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Workout Management</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Build customized routines, configure exercises, sets, reps and track workout completion history.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#159B65] text-white text-xs font-bold shadow-md hover:bg-[#159B65] transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Workout</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2]">
          {(['all', 'completed', 'pending'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterStatus(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                filterStatus === tab
                  ? 'bg-white text-[#159B65] shadow-xs'
                  : 'text-[#4A5B53] hover:text-[#26332D]'
              }`}
            >
              {tab === 'all' ? 'All Workouts' : tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-[#26332D] focus:outline-none"
          >
            <option value="all">All Categories</option>
            <option value="Strength">Strength</option>
            <option value="Cardio">Cardio & HIIT</option>
            <option value="Flexibility">Flexibility & Yoga</option>
            <option value="Full Body">Full Body</option>
          </select>

          {/* Search Box */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#4A5B53] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search routines or muscles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Workouts Grid */}
      {filteredWorkouts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2] shadow-sm">
          <div className="w-14 h-14 bg-[#EBF7F1] text-[#159B65] rounded-2xl flex items-center justify-center mx-auto mb-3">
            <Dumbbell className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-[#26332D]">No Workouts Found</h3>
          <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
            {loadError || 'No saved workouts match your filters. Create a routine to get started.'}
          </p>
          <button
            onClick={openCreateModal}
            className="mt-4 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65]"
          >
            Create Workout
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredWorkouts.map((workout) => {
            const isCompleted = workout.status === 'completed';
            const exerciseCount = workout.metadata?.exercises?.length || 0;

            return (
              <div
                key={workout._id || workout.id}
                className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        isCompleted
                          ? 'bg-[#EBF7F1] text-[#159B65]'
                          : 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                      }`}
                    >
                      {isCompleted ? <><CheckCircle2 className="w-3 h-3" /> Completed</> : 'Pending'}
                    </span>
                    <span className="text-[11px] font-semibold text-[#4A5B53]">
                      {workout.metadata?.difficulty || 'Intermediate'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-[#26332D] leading-tight">{workout.name}</h3>
                  <p className="text-xs text-[#4A5B53] mt-1 line-clamp-2 leading-relaxed">
                    {workout.description || 'No description saved.'}
                  </p>

                  {/* Badges / Metrics */}
                  <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                    <div className="p-2 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]">
                      <span className="block text-[10px] text-[#4A5B53]">Duration</span>
                      <span className="text-xs font-bold text-[#26332D]">
                        {workout.metadata?.durationMinutes ? `${workout.metadata.durationMinutes}m` : '—'}
                      </span>
                    </div>
                    <div className="p-2 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]">
                      <span className="block text-[10px] text-[#4A5B53]">Exercises</span>
                      <span className="text-xs font-bold text-[#159B65]">{exerciseCount}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]">
                      <span className="block text-[10px] text-[#4A5B53]">Est. Burn</span>
                      <span className="text-xs font-bold text-[#159B65]">
                        {workout.metadata?.caloriesBurned ? `${workout.metadata.caloriesBurned} kcal` : '—'}
                      </span>
                    </div>
                  </div>

                  {/* Exercises Peek */}
                  {workout.metadata?.exercises && workout.metadata.exercises.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-[#DDE7E2] space-y-1.5">
                      <p className="text-[11px] font-bold text-[#26332D]">Exercise Preview:</p>
                      {workout.metadata.exercises.slice(0, 3).map((ex, i) => (
                        <div key={i} className="flex justify-between text-xs text-[#4A5B53]">
                          <span className="truncate pr-2">• {ex.name}</span>
                          <span className="font-mono text-[11px] shrink-0">
                            {ex.sets} × {ex.reps} ({ex.weight}kg)
                          </span>
                        </div>
                      ))}
                      {workout.metadata.exercises.length > 3 && (
                        <p className="text-[10px] text-[#159B65] font-semibold">
                          +{workout.metadata.exercises.length - 3} more exercises
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Action Footer */}
                <div className="mt-5 pt-4 border-t border-[#DDE7E2] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => toggleStatus(workout)}
                      className={`p-2 rounded-xl border text-xs font-semibold transition-colors ${
                        isCompleted
                          ? 'border-[#DDE7E2] text-[#159B65] bg-[#EBF7F1] hover:bg-[#EBF7F1]'
                          : 'border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6]'
                      }`}
                      title={isCompleted ? 'Mark Pending' : 'Mark Completed'}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => openEditModal(workout)}
                      className="p-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
                      title="Edit Routine"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget({ id: workout._id || workout.id || '', name: workout.name || workout.title || 'this routine' })}
                      className="p-2 rounded-xl border border-[#DDE7E2] text-[#26332D] hover:bg-[#EBF7F1] transition-colors"
                      title="Delete Routine"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <Link
                    to={`/user/active-timer?routine=${encodeURIComponent(workout._id || workout.id || '')}`}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Start</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Workout Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-[#DDE7E2] shadow-2xl space-y-4 my-8 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#26332D]">
                  {editingId ? 'Edit Workout Routine' : 'Create New Workout Routine'}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#26332D] hover:text-[#26332D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWorkout} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Workout Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Chest & Triceps Blast"
                    value={workoutName}
                    onChange={(e) => setWorkoutName(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Target Muscle Group</label>
                  <input
                    type="text"
                    placeholder="e.g. Chest, Triceps, Anterior Delts"
                    value={targetMuscle}
                    onChange={(e) => setTargetMuscle(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none"
                  >
                    <option value="Strength">Strength & Hypertrophy</option>
                    <option value="Cardio">Cardio</option>
                    <option value="HIIT">HIIT & Metabolic</option>
                    <option value="Flexibility">Flexibility & Recovery</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#4A5B53] block mb-1">Duration (Minutes)</label>
                  <input
                    type="number"
                    min="10"
                    max="180"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#4A5B53] block mb-1">Description / Notes</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Warm-up details, tempo guidelines, or form reminders..."
                  className="w-full text-xs p-3 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Configure Exercises List */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-[#26332D]">Configure Exercises (Sets, Reps, Weight)</label>
                  <button
                    type="button"
                    onClick={handleAddExerciseRow}
                    className="text-xs font-bold text-[#159B65] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Exercise</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {exercises.map((ex, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]"
                    >
                      <input
                        type="text"
                        placeholder="Exercise name"
                        value={ex.name}
                        onChange={(e) => handleExerciseChange(index, 'name', e.target.value)}
                        className="flex-1 text-xs px-2.5 py-1.5 rounded-lg border border-[#DDE7E2] bg-white focus:outline-none"
                      />
                      <div className="w-16">
                        <input
                          type="number"
                          placeholder="Sets"
                          min="1"
                          max="20"
                          value={ex.sets}
                          onChange={(e) => handleExerciseChange(index, 'sets', Number(e.target.value))}
                          className="w-full text-xs px-2 py-1.5 rounded-lg border border-[#DDE7E2] bg-white text-center focus:outline-none"
                          title="Sets"
                        />
                      </div>
                      <span className="text-xs text-[#26332D]">×</span>
                      <div className="w-16">
                        <input
                          type="number"
                          placeholder="Reps"
                          min="1"
                          max="100"
                          value={ex.reps}
                          onChange={(e) => handleExerciseChange(index, 'reps', Number(e.target.value))}
                          className="w-full text-xs px-2 py-1.5 rounded-lg border border-[#DDE7E2] bg-white text-center focus:outline-none"
                          title="Reps"
                        />
                      </div>
                      <div className="w-20">
                        <input
                          type="number"
                          placeholder="kg"
                          step="0.5"
                          min="0"
                          value={ex.weight}
                          onChange={(e) => handleExerciseChange(index, 'weight', Number(e.target.value))}
                          className="w-full text-xs px-2 py-1.5 rounded-lg border border-[#DDE7E2] bg-white text-center focus:outline-none"
                          title="Weight (kg)"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveExerciseRow(index)}
                        className="p-1 text-[#26332D] hover:text-[#26332D]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#DDE7E2]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-xs font-bold text-[#4A5B53] hover:bg-[#F4F8F6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingId ? 'Update Workout' : 'Save Workout'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete workout routine?"
        description={`“${deleteTarget?.name || 'This routine'}” will be permanently removed from your saved workouts.`}
        tone="danger"
        confirmLabel="Delete Routine"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteWorkout}
      />
    </div>
  );
};

export default WorkoutManagementPage;
