import React, { useState, useEffect } from 'react';
import { adminService, AdminExerciseRecord } from '../../../services/adminService';
import ResilientImage from '../../../components/common/ResilientImage';
import { resolveExerciseImage } from '../../../utils/exerciseImages';
import {
  Activity,
  Search,
  Plus,
  FileDown,
  RefreshCw,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Target,
  Zap,
  Layers,
  Video,
} from 'lucide-react';

export const ExerciseManagementPage: React.FC = () => {
  const [exercises, setExercises] = useState<AdminExerciseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [muscleFilter, setMuscleFilter] = useState('all');
  const [equipmentFilter, setEquipmentFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [viewExercise, setViewExercise] = useState<AdminExerciseRecord | null>(null);
  const [editExercise, setEditExercise] = useState<AdminExerciseRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteExerciseId, setDeleteExerciseId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    muscleGroup: 'Chest',
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    caloriesPerMinute: 7,
    instructions: '',
    videoUrl: '',
    imageUrl: '',
  });

  const fetchExercises = () => adminService.getExercises();

  const loadExercises = async () => {
    try {
      const data = await fetchExercises();
      setExercises(data);
    } catch {
      setToast({ type: 'error', message: 'Failed to retrieve exercise library.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchExercises()
      .then((data) => {
        if (active) setExercises(data);
      })
      .catch(() => {
        if (active) setToast({ type: 'error', message: 'Failed to retrieve exercise library.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRefresh = () => {
    setLoading(true);
    void loadExercises();
  };

  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setToast({ type: 'error', message: 'Exercise movement name is required.' });
      return;
    }

    setActionLoading(true);
    try {
      await adminService.createExercise({
        name: formData.name,
        title: formData.name,
        description: formData.instructions,
        status: 'active',
        metadata: {
          muscleGroup: formData.muscleGroup,
          equipment: formData.equipment,
          difficulty: formData.difficulty,
          caloriesPerMinute: Number(formData.caloriesPerMinute),
          instructions: formData.instructions,
          videoUrl: formData.videoUrl,
          imageUrl: formData.imageUrl.trim() || undefined,
        },
      });
      setToast({ type: 'success', message: 'Exercise movement registered successfully.' });
      setShowAddModal(false);
      setFormData({
        name: '',
        muscleGroup: 'Chest',
        equipment: 'Barbell',
        difficulty: 'Intermediate',
        caloriesPerMinute: 7,
        instructions: '',
        videoUrl: '',
        imageUrl: '',
      });
      loadExercises();
    } catch {
      setToast({ type: 'error', message: 'Failed to create exercise.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editExercise) return;

    setActionLoading(true);
    try {
      await adminService.updateExercise(editExercise._id, {
        name: editExercise.name,
        title: editExercise.name,
        description: editExercise.description,
        status: editExercise.status,
        metadata: {
          ...editExercise.metadata,
        },
      });
      setToast({ type: 'success', message: 'Exercise movement updated.' });
      setEditExercise(null);
      setLoading(true);
      await loadExercises();
    } catch {
      setToast({ type: 'error', message: 'Failed to update exercise.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteExercise = async () => {
    if (!deleteExerciseId) return;
    setActionLoading(true);
    try {
      await adminService.deleteExercise(deleteExerciseId);
      setExercises((prev) => prev.filter((ex) => ex._id !== deleteExerciseId));
      setToast({ type: 'success', message: 'Exercise permanently deleted.' });
      setDeleteExerciseId(null);
    } catch {
      setToast({ type: 'error', message: 'Failed to remove exercise.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = exercises.map((e) => ({
      ID: e._id,
      Name: e.name || e.title,
      MuscleGroup: e.metadata?.muscleGroup || 'Full Body',
      Equipment: e.metadata?.equipment || 'Bodyweight',
      Difficulty: e.metadata?.difficulty || 'Intermediate',
      CalBurnPerMin: e.metadata?.caloriesPerMinute || 6,
      Status: e.status,
    }));
    adminService.exportToCSV('exercise-library-directory', exportData);
  };

  // Filter & Search
  const filteredExercises = exercises.filter((e) => {
    const matchesSearch =
      (e.name || e.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesMuscle =
      muscleFilter === 'all' ||
      (e.metadata?.muscleGroup || '').toLowerCase() === muscleFilter.toLowerCase();
    const matchesEquipment =
      equipmentFilter === 'all' ||
      (e.metadata?.equipment || '').toLowerCase() === equipmentFilter.toLowerCase();
    return matchesSearch && matchesMuscle && matchesEquipment;
  });

  const totalCount = exercises.length;
  const barbellCount = exercises.filter((e) => (e.metadata?.equipment || '').toLowerCase().includes('barbell')).length;
  const bodyweightCount = exercises.filter((e) => (e.metadata?.equipment || '').toLowerCase().includes('bodyweight')).length;
  const dumbbellCount = exercises.filter((e) => (e.metadata?.equipment || '').toLowerCase().includes('dumbbell')).length;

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
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Exercise Library & Movement DB</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Curate movement standards, target anatomy, equipment requirements and biomechanical cues.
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
            <span>Add Movement</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Total Movements</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{totalCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Barbell Lifts</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{barbellCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Dumbbell Work</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{dumbbellCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Bodyweight / Calisthenics</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{bodyweightCount}</div>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search exercises, cues, muscles..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] focus:outline-none placeholder:text-[#26332D]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <select
            value={muscleFilter}
            onChange={(e) => setMuscleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Muscle Groups</option>
            <option value="chest">Chest</option>
            <option value="back">Back</option>
            <option value="legs">Legs</option>
            <option value="shoulders">Shoulders</option>
            <option value="arms">Arms</option>
            <option value="core">Core / Abs</option>
          </select>

          <select
            value={equipmentFilter}
            onChange={(e) => setEquipmentFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Equipment</option>
            <option value="barbell">Barbell</option>
            <option value="dumbbell">Dumbbell</option>
            <option value="cable">Cable</option>
            <option value="machine">Machine</option>
            <option value="bodyweight">Bodyweight</option>
          </select>

          <button
            onClick={handleRefresh}
            className="p-2 rounded-xl border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
            title="Reload library"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Exercises Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#4A5B53] font-medium">Loading exercise directory...</p>
          </div>
        ) : filteredExercises.length === 0 ? (
          <div className="p-12 text-center">
            <Activity className="w-12 h-12 text-[#26332D] mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#26332D]">No exercises found</h3>
            <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
              No exercise movements matched your current search and filter settings.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDE7E2] bg-[#F4F8F6]/60">
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Exercise Name</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Target Muscle</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Equipment</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Difficulty</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Calorie Burn</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2] text-xs">
                {filteredExercises.map((ex) => (
                  <tr key={ex._id} className="hover:bg-[#F4F8F6]/50 transition">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <ResilientImage
                          src={resolveExerciseImage({
                            name: ex.name,
                            title: ex.title,
                            metadata: ex.metadata as Record<string, string>,
                          })}
                          alt={ex.name || ex.title || 'Exercise'}
                          className="w-10 h-10 rounded-xl object-cover border border-[#DDE7E2] bg-[#F4F8F6] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#26332D]">{ex.name || ex.title}</div>
                          <div className="text-[11px] text-[#4A5B53] line-clamp-1 max-w-md">
                            {ex.description || ex.metadata?.instructions || 'Standard biomechanical movement.'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-medium text-[#26332D]">
                      <span className="px-2 py-0.5 rounded-md bg-[#EBF7F1] text-[#159B65] font-semibold text-[11px]">
                        {ex.metadata?.muscleGroup || 'Full Body'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-[#4A5B53]">
                      {ex.metadata?.equipment || 'Bodyweight'}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="capitalize font-medium text-[#26332D]">
                        {ex.metadata?.difficulty || 'Intermediate'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-[#4A5B53]">
                      ~{ex.metadata?.caloriesPerMinute || 7} kcal/min
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewExercise(ex)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                          title="View Biomechanics Cues"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditExercise(ex)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                          title="Edit Movement"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteExerciseId(ex._id)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#26332D] hover:bg-[#EBF7F1] transition"
                          title="Delete Exercise"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: View Movement Cues */}
      {viewExercise && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-lg w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">{viewExercise.name || viewExercise.title}</h3>
              <button onClick={() => setViewExercise(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-3 gap-2 bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] text-center">
                <div>
                  <span className="text-[#4A5B53] block text-[10px] uppercase font-bold">Target Muscle</span>
                  <span className="font-bold text-[#159B65]">{viewExercise.metadata?.muscleGroup || 'Full Body'}</span>
                </div>
                <div>
                  <span className="text-[#4A5B53] block text-[10px] uppercase font-bold">Equipment</span>
                  <span className="font-bold text-[#26332D]">{viewExercise.metadata?.equipment || 'Bodyweight'}</span>
                </div>
                <div>
                  <span className="text-[#4A5B53] block text-[10px] uppercase font-bold">Burn Rate</span>
                  <span className="font-bold text-[#26332D]">~{viewExercise.metadata?.caloriesPerMinute || 7} cal/m</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-[#26332D] block mb-1">Execution Cues & Technique</span>
                <p className="text-[#4A5B53] bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] leading-relaxed">
                  {viewExercise.metadata?.instructions || viewExercise.description || 'Maintain neutral spine, engage core musculature throughout the entire kinetic chain, and control the eccentric tempo.'}
                </p>
              </div>

              {viewExercise.metadata?.videoUrl && (
                <div>
                  <span className="font-bold text-[#26332D] block mb-1">Video Demonstration</span>
                  <a
                    href={viewExercise.metadata.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#159B65] font-semibold hover:underline"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Watch Technique Breakdown Video</span>
                  </a>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#DDE7E2] flex items-center justify-end">
              <button
                onClick={() => setViewExercise(null)}
                className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Exercise */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Add Exercise Movement</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateExercise} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Movement Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Incline Dumbbell Press"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Target Muscle</label>
                  <select
                    value={formData.muscleGroup}
                    onChange={(e) => setFormData({ ...formData, muscleGroup: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="Chest">Chest</option>
                    <option value="Back">Back</option>
                    <option value="Legs">Legs</option>
                    <option value="Shoulders">Shoulders</option>
                    <option value="Arms">Arms</option>
                    <option value="Core">Core</option>
                    <option value="Full Body">Full Body</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Equipment</label>
                  <select
                    value={formData.equipment}
                    onChange={(e) => setFormData({ ...formData, equipment: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="Barbell">Barbell</option>
                    <option value="Dumbbell">Dumbbell</option>
                    <option value="Cable">Cable</option>
                    <option value="Machine">Machine</option>
                    <option value="Bodyweight">Bodyweight</option>
                    <option value="Kettlebell">Kettlebell</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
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

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Est. Cal/min Burn</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={formData.caloriesPerMinute}
                    onChange={(e) => setFormData({ ...formData, caloriesPerMinute: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Execution Cues / Description</label>
                <textarea
                  rows={3}
                  placeholder="Set bench to 30 degrees, retract scapulae, lower dumbbells with control..."
                  value={formData.instructions}
                  onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Video Demo URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.videoUrl}
                  onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Card Image URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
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
                  {actionLoading ? 'Saving...' : 'Add to Library'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Exercise */}
      {editExercise && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Edit Exercise Movement</h3>
              <button onClick={() => setEditExercise(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateExercise} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Movement Name</label>
                <input
                  type="text"
                  required
                  value={editExercise.name || editExercise.title || ''}
                  onChange={(e) => setEditExercise({ ...editExercise, name: e.target.value, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Description / Cues</label>
                <textarea
                  rows={3}
                  value={editExercise.description || ''}
                  onChange={(e) => setEditExercise({ ...editExercise, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Card Image URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={String(editExercise.metadata?.imageUrl || '')}
                  onChange={(e) =>
                    setEditExercise({
                      ...editExercise,
                      metadata: {
                        ...(editExercise.metadata || {}),
                        imageUrl: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditExercise(null)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete */}
      {deleteExerciseId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#26332D] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#26332D]">Remove Exercise Movement?</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              This will remove the movement from the master library.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteExerciseId(null)}
                className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteExercise}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:bg-[#26332D] disabled:opacity-50"
              >
                {actionLoading ? 'Removing...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExerciseManagementPage;
