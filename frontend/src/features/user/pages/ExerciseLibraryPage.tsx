import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNotificationStore } from '../../../store/notificationStore';
import { userDataService, GenericRecord } from '../../../services/userDataService';
import ResilientImage from '../../../components/common/ResilientImage';
import { resolveExerciseImage } from '../../../utils/exerciseImages';
import {
  BookOpen,
  Search,
  Dumbbell,
  Info,
  X,
  Plus,
  Check,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

interface ExerciseMeta {
  category?: string;
  muscleGroup?: string;
  difficulty?: string;
  equipment?: string;
  caloriesPerMin?: number;
  instructions?: string[];
  imageUrl?: string;
  image?: string;
}

interface Exercise {
  _id?: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  userId?: string;
  image?: string;
  metadata?: ExerciseMeta;
}

interface RoutineExercise {
  name: string;
  sets: number;
  reps: number;
  weight: number;
}

interface RawRoutineExercise {
  name?: unknown;
  sets?: unknown;
  reps?: unknown;
  weight?: unknown;
}

interface Routine {
  id: string;
  name: string;
  exercises: RoutineExercise[];
  metadata: Record<string, unknown>;
}

function normalize(value: string): string {
  return (value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function imageFor(exercise: Exercise): string {
  return resolveExerciseImage(exercise);
}

interface LibraryData {
  exercises: Exercise[];
  routines: Routine[];
  catalogError: string | null;
}

async function fetchLibraryData(): Promise<LibraryData> {
  const [catalogResult, workoutResult] = await Promise.allSettled([
    userDataService.getExercises(),
    userDataService.getWorkoutRecords(),
  ]);

  let loadedExercises: Exercise[];
  let loadedCatalogError: string | null;
  if (catalogResult.status === 'fulfilled') {
    // De-duplicate the catalog by id then normalized name. Admin-managed
    // records are displayed as-is and never mutated from this screen.
    const byName = new Map<string, Exercise>();
    for (const raw of catalogResult.value as unknown as Exercise[]) {
      const record: Exercise = {
        _id: raw?._id || raw?.id,
        id: raw?.id,
        name: raw?.name || raw?.title || 'Untitled exercise',
        title: raw?.title,
        description: raw?.description,
        userId: raw?.userId,
        metadata: raw?.metadata || {},
      };
      const key = record._id ? `id:${record._id}` : `name:${normalize(record.name)}`;
      if (!byName.has(key)) byName.set(key, record);
    }
    loadedExercises = Array.from(byName.values());
    loadedCatalogError = null;
  } else {
    loadedExercises = [];
    loadedCatalogError = 'The exercise catalog could not be loaded. Please try again.';
  }

  let loadedRoutines: Routine[];
  if (workoutResult.status === 'fulfilled') {
    const list = (Array.isArray(workoutResult.value) ? workoutResult.value : []) as GenericRecord[];
    loadedRoutines = list
      .filter((record) => !record.metadata?.kind)
      .map((record) => {
        const rawExercises = Array.isArray(record.metadata?.exercises) ? record.metadata.exercises : [];
        const metadata: Record<string, unknown> = record.metadata || {};
        return {
          id: record._id || record.id || '',
          name: record.name || record.title || 'Untitled routine',
          metadata,
          exercises: rawExercises.map((item: RawRoutineExercise) => ({
            name: String(item?.name || ''),
            sets: Number(item?.sets) || 3,
            reps: Number(item?.reps) || 10,
            weight: Number(item?.weight) || 0,
          })),
        };
      })
      .filter((routine) => routine.id);
  } else {
    loadedRoutines = [];
  }

  return {
    exercises: loadedExercises,
    routines: loadedRoutines,
    catalogError: loadedCatalogError,
  };
}

export const ExerciseLibraryPage: React.FC = () => {
  const { addNotification } = useNotificationStore();

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [selectedEquipment, setSelectedEquipment] = useState('all');
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [addTarget, setAddTarget] = useState<Exercise | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchLibraryData();
      setExercises(data.exercises);
      setRoutines(data.routines);
      setCatalogError(data.catalogError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchLibraryData()
      .then((data) => {
        if (!active) return;
        setExercises(data.exercises);
        setRoutines(data.routines);
        setCatalogError(data.catalogError);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const muscleOptions = useMemo(
    () => Array.from(new Set(exercises.map((ex) => ex.metadata?.muscleGroup).filter(Boolean))).sort(),
    [exercises],
  ) as string[];
  const difficultyOptions = useMemo(
    () => Array.from(new Set(exercises.map((ex) => ex.metadata?.difficulty).filter(Boolean))).sort(),
    [exercises],
  ) as string[];
  const equipmentOptions = useMemo(
    () => Array.from(new Set(exercises.map((ex) => ex.metadata?.equipment).filter(Boolean))).sort(),
    [exercises],
  ) as string[];

  const filteredExercises = useMemo(() => {
    const query = normalize(searchQuery);
    return exercises.filter((ex) => {
      const meta = ex.metadata || {};
      const matchesSearch =
        !query ||
        normalize(ex.name).includes(query) ||
        normalize(ex.title || '').includes(query) ||
        normalize(ex.description || '').includes(query) ||
        normalize(meta.muscleGroup || '').includes(query) ||
        normalize(meta.equipment || '').includes(query);
      const matchesMuscle = selectedMuscle === 'all' || normalize(meta.muscleGroup || '') === normalize(selectedMuscle);
      const matchesDifficulty = selectedDifficulty === 'all' || normalize(meta.difficulty || '') === normalize(selectedDifficulty);
      const matchesEquipment = selectedEquipment === 'all' || normalize(meta.equipment || '') === normalize(selectedEquipment);
      return matchesSearch && matchesMuscle && matchesDifficulty && matchesEquipment;
    });
  }, [exercises, searchQuery, selectedMuscle, selectedDifficulty, selectedEquipment]);

  const addToRoutine = async (routine: Routine, exercise: Exercise) => {
    if (!exercise) return;
    const exerciseName = exercise.name || exercise.title || 'Untitled exercise';
    const exists = routine.exercises.some((item) => normalize(item.name) === normalize(exerciseName));
    if (exists) {
      addNotification({ type: 'info', message: `${exerciseName} is already in ${routine.name}.` });
      setAddTarget(null);
      return;
    }
    setSaving(true);
    try {
      const nextExercises: RoutineExercise[] = [
        ...routine.exercises,
        { name: exerciseName, sets: 3, reps: 10, weight: 0 },
      ];
      await userDataService.updateWorkoutRecord(routine.id, {
        name: routine.name,
        metadata: { ...routine.metadata, exercises: nextExercises },
      });
      addNotification({ type: 'success', message: `${exerciseName} added to ${routine.name}.` });
      setAddTarget(null);
      await load();
    } catch {
      addNotification({ type: 'error', message: 'The exercise could not be added to the routine.' });
    } finally {
      setSaving(false);
    }
  };

  const createRoutineWithExercise = async (exercise: Exercise) => {
    if (!exercise) return;
    const exerciseName = exercise.name || exercise.title || 'Untitled exercise';
    setSaving(true);
    try {
      await userDataService.createWorkoutRecord({
        name: `${exerciseName} Routine`,
        title: `${exerciseName} Routine`,
        description: `Routine created from the exercise library: ${exerciseName}`,
        status: 'pending',
        metadata: {
          category: exercise.metadata?.category || 'Strength',
          targetMuscle: exercise.metadata?.muscleGroup || 'Full Body',
          durationMinutes: 45,
          difficulty: exercise.metadata?.difficulty || 'Beginner',
          scheduledDate: new Date().toISOString().split('T')[0],
          exercises: [{ name: exerciseName, sets: 3, reps: 10, weight: 0 }],
        },
      });
      addNotification({ type: 'success', message: `Created a new routine with ${exerciseName}.` });
      setAddTarget(null);
      await load();
    } catch {
      addNotification({ type: 'error', message: 'The routine could not be created.' });
    } finally {
      setSaving(false);
    }
  };

  const renderImageFallback = (exercise: Exercise, size: 'card' | 'modal') => {
    const src = imageFor(exercise);
    if (size === 'card') {
      return (
        <div className="relative h-40 w-full overflow-hidden rounded-2xl border border-[#DDE7E2] bg-[#F4F8F6] mb-4">
          <ResilientImage
            src={src}
            alt={exercise.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/45 via-transparent to-transparent" />
          <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5">
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/95 text-[#159B65] shadow-xs">
              {exercise.metadata?.category || 'Exercise'}
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#26332D]/80 text-white">
              {exercise.metadata?.difficulty || 'All Levels'}
            </span>
          </div>
        </div>
      );
    }
    return (
      <ResilientImage
        src={src}
        alt={exercise.name}
        className="w-16 h-16 rounded-2xl object-cover border border-[#DDE7E2] bg-[#F4F8F6] shrink-0"
      />
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Movement Directory
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Exercise Library</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Browse the shared catalog maintained by administrators. Filters and instructions use live catalog records.
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black text-[#159B65]">{loading ? '—' : filteredExercises.length}</p>
          <p className="text-[10px] font-bold uppercase text-[#4A5B53]">Exercises Shown</p>
        </div>
      </div>

      {catalogError && (
        <div className="p-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-xs flex items-center gap-2 text-[#26332D]">
          <AlertCircle className="w-4 h-4 text-[#159B65]" />
          <span>{catalogError}</span>
          <button onClick={() => void load()} className="ml-auto font-bold text-[#159B65] flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-4 top-3.5" />
          <input
            type="text"
            placeholder="Search exercises by name, keyword, muscle or equipment..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-11 pr-4 py-3 rounded-2xl border border-[#DDE7E2] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#159B65]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block">
            <span className="text-xs font-bold text-[#4A5B53] block mb-1">Muscle Group</span>
            <select
              value={selectedMuscle}
              onChange={(e) => setSelectedMuscle(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
            >
              <option value="all">All Muscles</option>
              {muscleOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#4A5B53] block mb-1">Difficulty</span>
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
            >
              <option value="all">All Difficulties</option>
              {difficultyOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#4A5B53] block mb-1">Equipment</span>
            <select
              value={selectedEquipment}
              onChange={(e) => setSelectedEquipment(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] focus:outline-none"
            >
              <option value="all">All Equipment</option>
              {equipmentOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>
        {(selectedMuscle !== 'all' || selectedDifficulty !== 'all' || selectedEquipment !== 'all' || searchQuery) && (
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedMuscle('all');
              setSelectedDifficulty('all');
              setSelectedEquipment('all');
            }}
            className="text-xs font-bold text-[#159B65] flex items-center gap-1.5"
          >
            <X className="w-3.5 h-3.5" /> Clear all filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2] text-xs text-[#4A5B53] flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-[#159B65]" /> Loading live exercise catalog...
        </div>
      ) : filteredExercises.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2]">
          <Dumbbell className="w-9 h-9 text-[#26332D] mx-auto mb-3" />
          <p className="text-sm font-bold text-[#26332D]">No exercises match these filters</p>
          <p className="text-xs text-[#4A5B53] mt-1">Try clearing a filter or searching for a different muscle group.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExercises.map((exercise) => {
            const meta = exercise.metadata || {};
            return (
              <div
                key={exercise._id || exercise.id || exercise.name}
                className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  {renderImageFallback(exercise, 'card')}
                  <h3 className="text-base font-bold text-[#26332D]">{exercise.name}</h3>
                  <p className="text-xs text-[#4A5B53] mt-1 line-clamp-2 leading-relaxed">
                    {exercise.description || 'No description provided for this catalog exercise.'}
                  </p>

                  <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-[#DDE7E2] text-xs">
                    <div>
                      <span className="text-[10px] text-[#4A5B53] block">Target Muscle:</span>
                      <strong className="text-[#26332D]">{meta.muscleGroup || 'Full Body'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#4A5B53] block">Equipment:</span>
                      <strong className="text-[#26332D]">{meta.equipment || 'None'}</strong>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#DDE7E2] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveExercise(exercise)}
                    className="flex items-center gap-1.5 text-xs font-bold text-[#159B65] hover:underline"
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span>View Instructions</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddTarget(exercise)}
                    className="p-2 rounded-xl bg-[#F4F8F6] hover:bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2] transition-colors"
                    title="Add to a saved routine"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeExercise && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full border border-[#DDE7E2] shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2.5">
                {renderImageFallback(activeExercise, 'modal')}
                <div>
                  <h3 className="text-lg font-bold text-[#26332D]">{activeExercise.name}</h3>
                  <span className="text-[10px] font-semibold text-[#159B65] uppercase tracking-wider">
                    {activeExercise.metadata?.category || 'Exercise'} • {activeExercise.metadata?.difficulty || 'All Levels'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setActiveExercise(null)}
                className="p-1.5 rounded-lg text-[#26332D] hover:bg-[#F4F8F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#4A5B53] leading-relaxed">
              {activeExercise.description || 'No description provided for this catalog exercise.'}
            </p>

            <div className="grid grid-cols-3 gap-2 text-center p-3 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]">
              <div>
                <span className="text-[10px] text-[#4A5B53] block">Muscle</span>
                <span className="text-xs font-bold text-[#26332D]">{activeExercise.metadata?.muscleGroup || 'Full Body'}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#4A5B53] block">Equipment</span>
                <span className="text-xs font-bold text-[#26332D]">{activeExercise.metadata?.equipment || 'None'}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#4A5B53] block">Burn Rate</span>
                <span className="text-xs font-bold text-[#159B65]">
                  {activeExercise.metadata?.caloriesPerMin || 8} kcal/min
                </span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#26332D] mb-2 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#159B65]" />
                <span>Step-by-Step Execution Guide</span>
              </h4>
              {activeExercise.metadata?.instructions && activeExercise.metadata.instructions.length > 0 ? (
                <ol className="space-y-2 text-xs text-[#4A5B53] list-decimal list-inside bg-[#F4F8F6] p-4 rounded-2xl border border-[#DDE7E2]">
                  {activeExercise.metadata.instructions.map((step, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <span className="text-[#26332D] font-medium">{step}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-xs text-[#4A5B53] bg-[#F4F8F6] p-4 rounded-2xl border border-[#DDE7E2]">
                  This catalog record has no step-by-step instructions yet.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#DDE7E2]">
              <button
                type="button"
                onClick={() => setActiveExercise(null)}
                className="px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-xs font-bold text-[#4A5B53] hover:bg-[#F4F8F6]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddTarget(activeExercise);
                  setActiveExercise(null);
                }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>Add to My Workouts</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {addTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#DDE7E2] shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div>
                <h3 className="text-base font-bold text-[#26332D]">Add to a Routine</h3>
                <p className="text-[11px] text-[#4A5B53] mt-0.5">{addTarget.name}</p>
              </div>
              <button onClick={() => setAddTarget(null)} className="p-1 text-[#26332D] hover:bg-[#F4F8F6] rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            {routines.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-xs text-[#4A5B53]">You have no saved routines yet.</p>
                <button
                  disabled={saving}
                  onClick={() => void createRoutineWithExercise(addTarget)}
                  className="mt-4 w-full py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold disabled:opacity-50"
                >
                  Create a routine with this exercise
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {routines.map((routine) => {
                  const alreadyAdded = routine.exercises.some(
                    (item) => normalize(item.name) === normalize(addTarget.name || addTarget.title || ''),
                  );
                  return (
                    <button
                      key={routine.id}
                      disabled={saving || alreadyAdded}
                      onClick={() => void addToRoutine(routine, addTarget)}
                      className="w-full flex items-center justify-between p-3 rounded-2xl border border-[#DDE7E2] bg-[#F4F8F6] hover:bg-[#EBF7F1] text-left disabled:opacity-60"
                    >
                      <span>
                        <span className="block text-xs font-bold text-[#26332D]">{routine.name}</span>
                        <span className="block text-[10px] text-[#4A5B53]">{routine.exercises.length} exercises</span>
                      </span>
                      {alreadyAdded ? (
                        <span className="text-[10px] font-bold text-[#159B65] flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Added
                        </span>
                      ) : (
                        <Plus className="w-4 h-4 text-[#159B65]" />
                      )}
                    </button>
                  );
                })}
                <p className="text-[10px] text-[#4A5B53] pt-1">
                  Duplicate exercise names are skipped so a routine never contains the same movement twice.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExerciseLibraryPage;
