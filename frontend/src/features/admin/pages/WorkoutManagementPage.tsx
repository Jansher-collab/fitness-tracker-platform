import React, { useState, useEffect } from 'react';
import { adminService, AdminWorkoutRecord } from '../../../services/adminService';
import {
  Dumbbell,
  Search,
  Plus,
  FileDown,
  RefreshCw,
  Eye,
  Edit2,
  Trash2,
  Clock,
  Flame,
  CheckCircle2,
  AlertCircle,
  X,
  Target,
  Sparkles,
} from 'lucide-react';

export const WorkoutManagementPageAdmin: React.FC = () => {
  const [workouts, setWorkouts] = useState<AdminWorkoutRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [viewWorkout, setViewWorkout] = useState<AdminWorkoutRecord | null>(null);
  const [editWorkout, setEditWorkout] = useState<AdminWorkoutRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteWorkoutId, setDeleteWorkoutId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'Strength',
    difficulty: 'Intermediate',
    durationMinutes: 45,
    targetMuscle: 'Full Body',
    isPlatformTemplate: true,
  });

  const fetchWorkouts = () => adminService.getWorkouts();

  const loadWorkouts = async () => {
    setLoading(true);
    try {
      const data = await fetchWorkouts();
      setWorkouts(data);
    } catch {
      setToast({ type: 'error', message: 'Failed to retrieve workout repository.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchWorkouts()
      .then((data) => {
        if (active) setWorkouts(data);
      })
      .catch(() => {
        if (active) setToast({ type: 'error', message: 'Failed to retrieve workout repository.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setToast({ type: 'error', message: 'Workout routine name is required.' });
      return;
    }

    setActionLoading(true);
    try {
      await adminService.createWorkout({
        name: formData.name,
        title: formData.name,
        description: formData.description,
        status: 'active',
        metadata: {
          category: formData.category,
          difficulty: formData.difficulty,
          durationMinutes: Number(formData.durationMinutes),
          targetMuscle: formData.targetMuscle,
          isPlatformTemplate: formData.isPlatformTemplate,
          exercises: [
            { name: 'Warmup Mobility & Activation', sets: 2, reps: 15, restSeconds: 45 },
            { name: 'Primary Compound Lift', sets: 4, reps: 10, restSeconds: 90 },
            { name: 'Secondary Hypertrophy Movement', sets: 3, reps: 12, restSeconds: 60 },
            { name: 'Cooldown & Decompression', sets: 1, reps: 1, restSeconds: 30 },
          ],
        },
      });

      setToast({ type: 'success', message: 'Platform workout template created successfully.' });
      setShowAddModal(false);
      setFormData({
        name: '',
        description: '',
        category: 'Strength',
        difficulty: 'Intermediate',
        durationMinutes: 45,
        targetMuscle: 'Full Body',
        isPlatformTemplate: true,
      });
      loadWorkouts();
    } catch {
      setToast({ type: 'error', message: 'Failed to create platform workout.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editWorkout) return;

    setActionLoading(true);
    try {
      await adminService.updateWorkout(editWorkout._id, {
        name: editWorkout.name,
        title: editWorkout.name,
        description: editWorkout.description,
        status: editWorkout.status,
        metadata: {
          ...editWorkout.metadata,
        },
      });
      setToast({ type: 'success', message: 'Workout routine updated successfully.' });
      setEditWorkout(null);
      loadWorkouts();
    } catch {
      setToast({ type: 'error', message: 'Failed to update workout record.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteWorkout = async () => {
    if (!deleteWorkoutId) return;
    setActionLoading(true);
    try {
      await adminService.deleteWorkout(deleteWorkoutId);
      setWorkouts((prev) => prev.filter((w) => w._id !== deleteWorkoutId));
      setToast({ type: 'success', message: 'Workout routine permanently removed.' });
      setDeleteWorkoutId(null);
    } catch {
      setToast({ type: 'error', message: 'Failed to delete workout.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = workouts.map((w) => ({
      ID: w._id,
      Name: w.name || w.title,
      Category: w.metadata?.category || 'General',
      Difficulty: w.metadata?.difficulty || 'Intermediate',
      DurationMin: w.metadata?.durationMinutes || 45,
      TargetMuscle: w.metadata?.targetMuscle || 'Full Body',
      Status: w.status,
      IsTemplate: w.metadata?.isPlatformTemplate ? 'Yes' : 'No',
      Created: w.createdAt ? new Date(w.createdAt).toLocaleDateString() : 'N/A',
    }));
    adminService.exportToCSV('platform-workout-repository', exportData);
  };

  // Filter & Search
  const filteredWorkouts = workouts.filter((w) => {
    const nameMatch = (w.name || w.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (w.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const categoryMatch = categoryFilter === 'all' || (w.metadata?.category || '').toLowerCase() === categoryFilter.toLowerCase();
    const difficultyMatch = difficultyFilter === 'all' || (w.metadata?.difficulty || '').toLowerCase() === difficultyFilter.toLowerCase();
    return nameMatch && categoryMatch && difficultyMatch;
  });

  const totalCount = workouts.length;
  const templateCount = workouts.filter((w) => w.metadata?.isPlatformTemplate).length;
  const strengthCount = workouts.filter((w) => (w.metadata?.category || '').toLowerCase().includes('strength')).length;
  const hiitCount = workouts.filter((w) => (w.metadata?.category || '').toLowerCase().includes('hiit') || (w.metadata?.category || '').toLowerCase().includes('cardio')).length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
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
          <button onClick={() => setToast(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Workout Repository & Management</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Maintain curated master workouts, training templates, and athlete exercise protocols.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>New Master Template</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Total Workouts</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{totalCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Master Templates</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{templateCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center font-bold">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Strength Routines</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{strengthCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center font-bold">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Cardio / HIIT</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{hiitCount}</div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search workouts, muscles, keywords..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] focus:outline-none placeholder:text-[#26332D]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Categories</option>
            <option value="strength">Strength</option>
            <option value="hiit">HIIT</option>
            <option value="cardio">Cardio</option>
            <option value="mobility">Mobility</option>
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>

          <button
            onClick={loadWorkouts}
            className="p-2 rounded-xl border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
            title="Reload repository"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Workouts Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] p-12 text-center">
          <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
          <p className="text-xs text-[#4A5B53] font-medium">Synchronizing workout repository...</p>
        </div>
      ) : filteredWorkouts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] p-12 text-center">
          <Dumbbell className="w-12 h-12 text-[#26332D] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#26332D]">No workouts found</h3>
          <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
            Try adjusting search terms or add a new master workout template.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredWorkouts.map((w) => (
            <div
              key={w._id}
              className="bg-white rounded-2xl border border-[#DDE7E2] p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                      <Dumbbell className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#26332D] text-sm leading-snug line-clamp-1">
                        {w.name || w.title || 'Workout Routine'}
                      </h3>
                      <div className="flex items-center gap-2 text-[11px] text-[#4A5B53] mt-0.5">
                        <span>{w.metadata?.category || 'Strength'}</span>
                        <span>•</span>
                        <span className="capitalize">{w.metadata?.difficulty || 'Intermediate'}</span>
                      </div>
                    </div>
                  </div>
                  {w.metadata?.isPlatformTemplate && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF7F1] text-[#159B65] border border-[#159B65]/20 shrink-0">
                      Master
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#4A5B53] mt-3 line-clamp-2 leading-relaxed">
                  {w.description || 'Comprehensive training protocol designed to maximize functional hypertrophy, metabolic conditioning and muscular stamina.'}
                </p>

                <div className="grid grid-cols-2 gap-2 mt-4 bg-[#F4F8F6] p-2.5 rounded-xl border border-[#DDE7E2] text-[11px]">
                  <div className="flex items-center gap-1.5 text-[#26332D]">
                    <Clock className="w-3.5 h-3.5 text-[#159B65]" />
                    <span>{w.metadata?.durationMinutes || 45} mins</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#26332D]">
                    <Target className="w-3.5 h-3.5 text-[#159B65]" />
                    <span>{w.metadata?.targetMuscle || 'Full Body'}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-[#DDE7E2] flex items-center justify-between">
                <span className="text-[11px] text-[#4A5B53]">
                  {w.metadata?.exercises?.length || 4} Exercises
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setViewWorkout(w)}
                    className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                    title="View Breakdown"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setEditWorkout(w)}
                    className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                    title="Edit Routine"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteWorkoutId(w._id)}
                    className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#26332D] hover:bg-[#EBF7F1] transition"
                    title="Delete Workout"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: View Routine Details */}
      {viewWorkout && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-lg w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#26332D]">{viewWorkout.name || viewWorkout.title}</h3>
                  <p className="text-[11px] text-[#4A5B53]">{viewWorkout.metadata?.category || 'Strength'} Routine</p>
                </div>
              </div>
              <button onClick={() => setViewWorkout(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-3 gap-2 bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] text-center">
                <div>
                  <span className="text-[#4A5B53] block text-[10px] uppercase font-bold">Duration</span>
                  <span className="font-bold text-[#26332D]">{viewWorkout.metadata?.durationMinutes || 45} min</span>
                </div>
                <div>
                  <span className="text-[#4A5B53] block text-[10px] uppercase font-bold">Difficulty</span>
                  <span className="font-bold text-[#159B65] capitalize">{viewWorkout.metadata?.difficulty || 'Intermediate'}</span>
                </div>
                <div>
                  <span className="text-[#4A5B53] block text-[10px] uppercase font-bold">Target</span>
                  <span className="font-bold text-[#26332D]">{viewWorkout.metadata?.targetMuscle || 'Full Body'}</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-[#26332D] block mb-1">Routine Description</span>
                <p className="text-[#4A5B53] bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] leading-relaxed">
                  {viewWorkout.description || 'Targeted training program structured for progressive overload and physiological adaptation.'}
                </p>
              </div>

              <div>
                <span className="font-bold text-[#26332D] block mb-2">Exercise Sequence Protocol</span>
                <div className="space-y-2">
                  {(viewWorkout.metadata?.exercises || [
                    { name: 'Dynamic Warmup & Band Pulls', sets: 2, reps: 15, restSeconds: 45 },
                    { name: 'Barbell Back Squat', sets: 4, reps: 8, restSeconds: 90 },
                    { name: 'Romanian Deadlift', sets: 3, reps: 10, restSeconds: 75 },
                    { name: 'Hanging Leg Raises', sets: 3, reps: 15, restSeconds: 60 },
                  ]).map((ex, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[11px]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-[#F4F8F6] text-[#4A5B53] font-bold flex items-center justify-center text-[10px]">
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-[#26332D]">{ex.name}</span>
                      </div>
                      <div className="text-[#4A5B53] font-medium">
                        {ex.sets} Sets × {ex.reps} Reps • {ex.restSeconds || 60}s rest
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#DDE7E2] flex items-center justify-end">
              <button
                onClick={() => setViewWorkout(null)}
                className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add New Workout Template */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">New Platform Master Workout</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkout} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Workout Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Upper Body Hypertrophy Blitz"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="Strength">Strength</option>
                    <option value="HIIT">HIIT</option>
                    <option value="Cardio">Cardio</option>
                    <option value="Hypertrophy">Hypertrophy</option>
                    <option value="Mobility">Mobility</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Difficulty</label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Duration (minutes)</label>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={formData.durationMinutes}
                    onChange={(e) => setFormData({ ...formData, durationMinutes: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Target Muscle Group</label>
                  <input
                    type="text"
                    placeholder="Full Body, Chest, Back..."
                    value={formData.targetMuscle}
                    onChange={(e) => setFormData({ ...formData, targetMuscle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Outline purpose and coaching cues for this workout..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Creating...' : 'Publish Master Routine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Workout Routine */}
      {editWorkout && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Edit Workout Routine</h3>
              <button onClick={() => setEditWorkout(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateWorkout} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Workout Title</label>
                <input
                  type="text"
                  required
                  value={editWorkout.name || editWorkout.title || ''}
                  onChange={(e) => setEditWorkout({ ...editWorkout, name: e.target.value, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Category</label>
                  <select
                    value={editWorkout.metadata?.category || 'Strength'}
                    onChange={(e) =>
                      setEditWorkout({
                        ...editWorkout,
                        metadata: { ...editWorkout.metadata, category: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="Strength">Strength</option>
                    <option value="HIIT">HIIT</option>
                    <option value="Cardio">Cardio</option>
                    <option value="Hypertrophy">Hypertrophy</option>
                    <option value="Mobility">Mobility</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Difficulty</label>
                  <select
                    value={editWorkout.metadata?.difficulty || 'Intermediate'}
                    onChange={(e) =>
                      setEditWorkout({
                        ...editWorkout,
                        metadata: { ...editWorkout.metadata, difficulty: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Duration (minutes)</label>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={editWorkout.metadata?.durationMinutes ?? 45}
                    onChange={(e) =>
                      setEditWorkout({
                        ...editWorkout,
                        metadata: { ...editWorkout.metadata, durationMinutes: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Target Muscle</label>
                  <input
                    type="text"
                    value={editWorkout.metadata?.targetMuscle || 'Full Body'}
                    onChange={(e) =>
                      setEditWorkout({
                        ...editWorkout,
                        metadata: { ...editWorkout.metadata, targetMuscle: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editWorkout.description || ''}
                  onChange={(e) => setEditWorkout({ ...editWorkout, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditWorkout(null)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete Workout */}
      {deleteWorkoutId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#26332D] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#26332D]">Remove Workout Routine?</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              This routine will be removed from the platform repository.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteWorkoutId(null)}
                className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteWorkout}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:bg-[#26332D] disabled:opacity-50"
              >
                {actionLoading ? 'Removing...' : 'Delete Routine'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkoutManagementPageAdmin;
