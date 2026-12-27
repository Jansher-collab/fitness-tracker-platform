import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useNotificationStore } from '../../../store/notificationStore';
import { userDataService, finiteNumber } from '../../../services/userDataService';
import {
  Play,
  Pause,
  Clock,
  Dumbbell,
  CheckCircle2,
  Check,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

interface ActiveSet {
  setNumber: number;
  targetReps: number;
  actualReps: number;
  weight: number;
  completed: boolean;
}

interface ActiveExercise {
  name: string;
  muscle: string;
  sets: ActiveSet[];
}

interface WorkoutRoutine {
  id: string;
  name: string;
  exercises: ActiveExercise[];
}

interface SessionState {
  sessionId: string | null;
  routine: WorkoutRoutine | null;
  exercises: ActiveExercise[];
  currentExerciseIndex: number;
  accumulatedSeconds: number;
  lastResumedAt: string | null;
  running: boolean;
  completed: boolean;
  completedAt: string | null;
}

const emptySession = (): SessionState => ({
  sessionId: null,
  routine: null,
  exercises: [],
  currentExerciseIndex: 0,
  accumulatedSeconds: 0,
  lastResumedAt: null,
  running: false,
  completed: false,
  completedAt: null,
});

function formatTime(secs: number) {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface RawSetInput {
  setNumber?: unknown;
  targetReps?: unknown;
  reps?: unknown;
  actualReps?: unknown;
  weight?: unknown;
  completed?: unknown;
}

interface RawExerciseInput {
  name?: unknown;
  title?: unknown;
  muscle?: unknown;
  targetMuscle?: unknown;
  sets?: unknown;
}

function normalizeExercises(raw: unknown): ActiveExercise[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((exercise: RawExerciseInput | null | undefined, index: number) => ({
    name: String(exercise?.name || exercise?.title || `Exercise ${index + 1}`),
    muscle: String(exercise?.muscle || exercise?.targetMuscle || 'General'),
    sets: Array.isArray(exercise?.sets)
      ? (exercise.sets as RawSetInput[]).map((set, setIndex) => ({
          setNumber: finiteNumber(set?.setNumber, setIndex + 1),
          targetReps: finiteNumber(set?.targetReps ?? set?.reps, 10),
          actualReps: finiteNumber(set?.actualReps ?? set?.reps, 10),
          weight: finiteNumber(set?.weight, 0),
          completed: Boolean(set?.completed),
        }))
      : [],
  }));
}

interface ActiveSessionData {
  routines: WorkoutRoutine[];
  session: SessionState;
  error: string | null;
}

async function fetchActiveSession(routineId: string | null): Promise<ActiveSessionData> {
  const records = await userDataService.getWorkoutRecords();
  const list = Array.isArray(records) ? records : [];
  const routines: WorkoutRoutine[] = list
    .filter((record) => !record.metadata?.kind)
    .map((record) => ({
      id: record._id || record.id || '',
      name: record.name || record.title || 'Untitled routine',
      exercises: normalizeExercises(record.metadata?.exercises),
    }))
    .filter((routine) => routine.id);

  const selected = routineId ? routines.find((routine) => routine.id === routineId) : null;
  if (!selected) {
    return {
      routines,
      session: emptySession(),
      error: routineId ? 'The selected routine could not be found.' : null,
    };
  }

  const existing = list.find(
    (record) =>
      record.metadata?.kind === 'workout_session' &&
      String(record.metadata?.routineId || '') === selected.id &&
      record.metadata?.sessionStatus !== 'completed',
  );

  if (existing) {
    const exercises = normalizeExercises(existing.metadata?.exercises);
    const running = existing.metadata?.sessionStatus === 'active';
    const accumulated = finiteNumber(existing.metadata?.accumulatedSeconds);
    const lastResumedAt = running ? String(existing.metadata?.lastResumedAt || '') : null;
    return {
      routines,
      session: {
        sessionId: existing._id || existing.id || null,
        routine: selected,
        exercises: exercises.length > 0 ? exercises : selected.exercises,
        currentExerciseIndex: finiteNumber(existing.metadata?.currentExerciseIndex),
        accumulatedSeconds: accumulated,
        lastResumedAt,
        running,
        completed: false,
        completedAt: null,
      },
      error: null,
    };
  }

  return {
    routines,
    session: {
      ...emptySession(),
      routine: selected,
      exercises: selected.exercises,
    },
    error: null,
  };
}

export const ActiveWorkoutTimerPage: React.FC = () => {
  const { addNotification } = useNotificationStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const routineId = searchParams.get('routine');

  const [session, setSession] = useState<SessionState>(emptySession);
  const [availableRoutines, setAvailableRoutines] = useState<WorkoutRoutine[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [restSeconds, setRestSeconds] = useState(60);
  const [restActive, setRestActive] = useState(false);
  const [selectedRestDuration, setSelectedRestDuration] = useState(60);
  const savingRef = useRef(false);
  const pendingRef = useRef<SessionState | null>(null);

  const persist = useCallback(async (next: SessionState) => {
    if (!next.sessionId) return;
    pendingRef.current = next;
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      while (pendingRef.current) {
        const state = pendingRef.current;
        pendingRef.current = null;
        await userDataService.updateWorkoutRecord(state.sessionId!, {
          name: `Active session — ${state.routine?.name || 'Workout'}`,
          status: state.completed ? 'completed' : 'active',
          metadata: {
            kind: 'workout_session',
            sessionStatus: state.completed ? 'completed' : state.running ? 'active' : 'paused',
            routineId: state.routine?.id,
            routineName: state.routine?.name,
            startedAt: state.accumulatedSeconds > 0 ? undefined : new Date().toISOString(),
            accumulatedSeconds: state.accumulatedSeconds,
            lastResumedAt: state.lastResumedAt,
            currentExerciseIndex: state.currentExerciseIndex,
            exercises: state.exercises,
            completedAt: state.completedAt,
            completionLogged: state.completed,
          },
        });
      }
    } catch {
      addNotification({ type: 'error', message: 'Workout session state could not be saved.' });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [addNotification]);

  useEffect(() => {
    let active = true;
    fetchActiveSession(routineId)
      .then((data) => {
        if (!active) return;
        setAvailableRoutines(data.routines);
        setSession(data.session);
        setError(data.error);
      })
      .catch(() => {
        if (!active) return;
        setError('Workout data could not be loaded. Please try again.');
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [routineId]);

  // Elapsed-time ticker derived from persisted accumulated seconds + active interval.
  useEffect(() => {
    let interval: number | null = null;
    let timeout: number | null = null;
    if (session.running && !session.completed) {
      interval = window.setInterval(() => {
        const resumed = session.lastResumedAt ? new Date(session.lastResumedAt).getTime() : Date.now();
        setTotalSeconds(session.accumulatedSeconds + Math.max(0, Math.floor((Date.now() - resumed) / 1000)));
      }, 1000);
    } else {
      timeout = window.setTimeout(() => setTotalSeconds(session.accumulatedSeconds), 0);
    }
    return () => {
      if (interval !== null) clearInterval(interval);
      if (timeout !== null) clearTimeout(timeout);
    };
  }, [session.running, session.accumulatedSeconds, session.lastResumedAt, session.completed]);

  useEffect(() => {
    let timer: number | null = null;
    if (restActive && restSeconds > 0) {
      timer = window.setInterval(() => setRestSeconds((prev) => prev - 1), 1000);
    } else if (restSeconds === 0 && restActive) {
      timer = window.setTimeout(() => {
        setRestActive(false);
        addNotification({ type: 'info', message: 'Rest interval finished. Time for the next set.' });
      }, 0);
    }
    return () => {
      if (timer !== null) clearInterval(timer);
    };
  }, [restActive, restSeconds, addNotification]);

  const updateSession = useCallback(
    (mutate: (current: SessionState) => SessionState) => {
      setSession((current) => {
        const next = mutate(current);
        void persist(next);
        return next;
      });
    },
    [persist],
  );

  const handleStartPause = () => {
    if (!session.routine || session.completed) return;
    if (session.running) {
      const elapsed = session.lastResumedAt
        ? Math.max(0, Math.floor((Date.now() - new Date(session.lastResumedAt).getTime()) / 1000))
        : 0;
      updateSession((current) => ({
        ...current,
        running: false,
        lastResumedAt: null,
        accumulatedSeconds: current.accumulatedSeconds + elapsed,
      }));
      setTotalSeconds(session.accumulatedSeconds + elapsed);
    } else {
      updateSession((current) => ({ ...current, running: true, lastResumedAt: new Date().toISOString() }));
      addNotification({ type: 'success', message: 'Workout session started.' });
    }
  };

  const toggleSetCompletion = (exerciseIdx: number, setIdx: number) => {
    updateSession((current) => {
      const exercises = current.exercises.map((exercise, eIdx) =>
        eIdx === exerciseIdx
          ? {
              ...exercise,
              sets: exercise.sets.map((set, sIdx) =>
                sIdx === setIdx ? { ...set, completed: !set.completed } : set,
              ),
            }
          : exercise,
      );
      const isNowDone = exercises[exerciseIdx]?.sets[setIdx]?.completed;
      if (isNowDone) {
        setRestSeconds(selectedRestDuration);
        setRestActive(true);
      }
      return { ...current, exercises };
    });
  };

  const updateSetValues = (exerciseIdx: number, setIdx: number, field: 'actualReps' | 'weight', value: number) => {
    updateSession((current) => ({
      ...current,
      exercises: current.exercises.map((exercise, eIdx) =>
        eIdx === exerciseIdx
          ? {
              ...exercise,
              sets: exercise.sets.map((set, sIdx) => (sIdx === setIdx ? { ...set, [field]: value } : set)),
            }
          : exercise,
      ),
    }));
  };

  const handleCompleteSession = async () => {
    if (session.completed || !session.sessionId) return;
    const elapsed = session.running && session.lastResumedAt
      ? Math.max(0, Math.floor((Date.now() - new Date(session.lastResumedAt).getTime()) / 1000))
      : 0;
    const finalSeconds = session.accumulatedSeconds + elapsed;
    const completedAt = new Date().toISOString();
    await persist({
      ...session,
      running: false,
      lastResumedAt: null,
      accumulatedSeconds: finalSeconds,
      completed: true,
      completedAt,
    });
    setSession((current) => ({
      ...current,
      running: false,
      lastResumedAt: null,
      accumulatedSeconds: finalSeconds,
      completed: true,
      completedAt,
    }));
    setTotalSeconds(finalSeconds);
    addNotification({ type: 'success', message: 'Workout completed and saved to your history.' });
  };

  const handleStartRoutine = async (routine: WorkoutRoutine) => {
    if (routine.exercises.length === 0) {
      addNotification({ type: 'error', message: 'Add exercises to this routine before starting it.' });
      return;
    }
    setSaving(true);
    try {
      const created = await userDataService.createWorkoutRecord({
        name: `Active session — ${routine.name}`,
        title: `Active session — ${routine.name}`,
        status: 'active',
        metadata: {
          kind: 'workout_session',
          sessionStatus: 'active',
          routineId: routine.id,
          routineName: routine.name,
          startedAt: new Date().toISOString(),
          accumulatedSeconds: 0,
          lastResumedAt: new Date().toISOString(),
          currentExerciseIndex: 0,
          exercises: routine.exercises,
          completionLogged: false,
        },
      });
      const id = created?._id || created?.id || null;
      if (!id) throw new Error('Session was not created');
      setSession({
        sessionId: id,
        routine,
        exercises: routine.exercises,
        currentExerciseIndex: 0,
        accumulatedSeconds: 0,
        lastResumedAt: new Date().toISOString(),
        running: true,
        completed: false,
        completedAt: null,
      });
      addNotification({ type: 'success', message: `${routine.name} started.` });
    } catch {
      addNotification({ type: 'error', message: 'The workout session could not be started.' });
    } finally {
      setSaving(false);
    }
  };

  const currentExercise = session.exercises[session.currentExerciseIndex];
  const nextExercise = session.exercises[session.currentExerciseIndex + 1];
  const totalSets = useMemo(
    () => session.exercises.reduce((acc, ex) => acc + ex.sets.length, 0),
    [session.exercises],
  );
  const completedSets = useMemo(
    () => session.exercises.reduce((acc, ex) => acc + ex.sets.filter((set) => set.completed).length, 0),
    [session.exercises],
  );
  const progressPercent = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-8 text-center text-xs text-[#4A5B53] flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#159B65]" /> Loading workout session...
      </div>
    );
  }

  if (!session.routine) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
          <h1 className="text-xl font-extrabold text-[#26332D]">Start an Active Workout</h1>
          <p className="text-xs text-[#4A5B53] mt-1">Choose one of your saved routines. The exact exercises, sets and weights are loaded.</p>
          {error && (
            <p className="mt-3 text-xs text-[#26332D] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#159B65]" /> {error}
            </p>
          )}
        </div>
        {availableRoutines.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-[#DDE7E2]">
            <Dumbbell className="w-8 h-8 text-[#26332D] mx-auto mb-2" />
            <p className="text-xs text-[#4A5B53]">No saved routines yet. Create one in Workout Management first.</p>
            <button
              onClick={() => navigate('/user/workouts')}
              className="mt-4 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold"
            >
              Go to Workout Management
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {availableRoutines.map((routine) => (
              <button
                key={routine.id}
                onClick={() => void handleStartRoutine(routine)}
                disabled={saving}
                className="bg-white rounded-2xl p-5 text-left border border-[#DDE7E2] hover:border-[#159B65] disabled:opacity-50"
              >
                <p className="text-sm font-bold text-[#26332D]">{routine.name}</p>
                <p className="text-[11px] text-[#4A5B53] mt-1">
                  {routine.exercises.length} exercises · {routine.exercises.reduce((a, ex) => a + ex.sets.length, 0)} sets
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {session.completed && (
        <div className="bg-[#159B65] text-white rounded-3xl p-8 shadow-xl text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 mx-auto" />
          <h2 className="text-2xl font-black">Workout Completed</h2>
          <p className="text-sm opacity-90">
            {session.routine.name} · {formatTime(totalSeconds)} · {completedSets}/{totalSets} sets
          </p>
          <button
            onClick={() => navigate('/user/workouts')}
            className="px-6 py-3 rounded-2xl bg-white text-[#159B65] text-xs font-extrabold"
          >
            Return to Workout History
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#26332D] bg-[#EBF7F1] px-3 py-1 rounded-full flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#26332D] animate-pulse" />
              {session.completed ? 'Session Complete' : session.running ? 'Live Active Workout' : 'Session Paused'}
            </span>
            <span className="text-xs text-[#4A5B53]">{session.routine.name}</span>
          </div>
          <div className="flex items-baseline gap-4 mt-3">
            <h1 className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-[#26332D]">
              {formatTime(totalSeconds)}
            </h1>
            <span className="text-xs text-[#4A5B53]">Total Elapsed Time</span>
          </div>
          {saving && <p className="text-[10px] text-[#159B65] mt-2">Saving session...</p>}
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={handleStartPause}
            disabled={session.completed}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#159B65] text-white text-xs font-bold disabled:opacity-40"
          >
            {session.running ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
            <span>{session.running ? 'Pause Session' : totalSeconds > 0 ? 'Resume Session' : 'Start Workout'}</span>
          </button>
          <button
            onClick={() => void handleCompleteSession()}
            disabled={totalSeconds < 10 || session.completed}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#26332D] text-white text-xs font-bold disabled:opacity-40"
          >
            <CheckCircle2 className="w-4 h-4" /> Finish Session
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-xs flex items-center gap-2 text-[#26332D]">
          <AlertCircle className="w-4 h-4 text-[#159B65]" /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-6 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-[#4A5B53] mb-2">
            <span>Overall Workout Progress</span>
            <span className="text-[#159B65]">{progressPercent}% Completed</span>
          </div>
          <div className="w-full bg-[#F4F8F6] h-3 rounded-full overflow-hidden">
            <div className="bg-[#159B65] h-full rounded-full transition-all" style={{ width: `${progressPercent}%` }} />
          </div>
          <div className="flex justify-between items-center text-xs text-[#4A5B53] mt-3">
            <span>
              Exercise {session.currentExerciseIndex + 1} of {session.exercises.length}
            </span>
            <span>
              {completedSets} / {totalSets} sets done
            </span>
          </div>
          {nextExercise && (
            <div className="mt-4 pt-3 border-t border-[#DDE7E2] flex items-center justify-between text-xs">
              <span className="text-[#4A5B53]">Next Up:</span>
              <span className="font-bold text-[#26332D]">{nextExercise.name}</span>
            </div>
          )}
        </div>

        <div className="md:col-span-6 bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#159B65]" />
              <h3 className="text-xs font-bold text-[#26332D] uppercase">Rest Timer</h3>
            </div>
            <div className="flex items-center gap-1.5">
              {[45, 60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  onClick={() => {
                    setSelectedRestDuration(sec);
                    setRestSeconds(sec);
                  }}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                    selectedRestDuration === sec ? 'bg-[#159B65] text-white' : 'bg-[#F4F8F6] text-[#4A5B53]'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between my-2">
            <span className={`text-4xl font-black font-mono ${restActive && restSeconds <= 10 ? 'text-[#26332D]' : 'text-[#159B65]'}`}>
              {formatTime(restSeconds)}
            </span>
            <div className="flex items-center gap-2">
              <button onClick={() => setRestSeconds(Math.max(0, restSeconds - 15))} className="px-3 py-2 rounded-xl bg-[#F4F8F6] text-xs font-bold">
                -15s
              </button>
              <button onClick={() => setRestSeconds(restSeconds + 30)} className="px-3 py-2 rounded-xl bg-[#F4F8F6] text-xs font-bold">
                +30s
              </button>
              <button
                onClick={() => setRestActive(!restActive)}
                className="px-3 py-2 rounded-xl bg-[#EBF7F1] text-[#159B65] text-xs font-bold"
              >
                {restActive ? 'Pause' : 'Start Rest'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {currentExercise ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DDE7E2]">
            <div>
              <span className="text-xs font-bold text-[#159B65] uppercase tracking-wider">
                Current Exercise ({session.currentExerciseIndex + 1}/{session.exercises.length})
              </span>
              <h2 className="text-2xl font-black text-[#26332D] mt-0.5">{currentExercise.name}</h2>
              <p className="text-xs text-[#4A5B53]">Primary Target: {currentExercise.muscle}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={session.currentExerciseIndex === 0}
                onClick={() => updateSession((current) => ({ ...current, currentExerciseIndex: current.currentExerciseIndex - 1 }))}
                className="px-3.5 py-2 rounded-xl border border-[#DDE7E2] text-xs font-bold text-[#4A5B53] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={session.currentExerciseIndex === session.exercises.length - 1}
                onClick={() => updateSession((current) => ({ ...current, currentExerciseIndex: current.currentExerciseIndex + 1 }))}
                className="px-3.5 py-2 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs font-bold text-[#26332D] disabled:opacity-40"
              >
                Next Exercise
              </button>
            </div>
          </div>

          {currentExercise.sets.length === 0 ? (
            <p className="text-xs text-[#4A5B53] text-center py-4">This exercise has no saved sets.</p>
          ) : (
            <div className="space-y-2">
              {currentExercise.sets.map((set, setIdx) => (
                <div
                  key={setIdx}
                  className={`grid grid-cols-12 items-center p-3 rounded-2xl border ${
                    set.completed ? 'bg-[#EBF7F1] border-[#DDE7E2]' : 'bg-[#F4F8F6] border-[#DDE7E2]'
                  }`}
                >
                  <div className="col-span-2 text-left flex items-center gap-2 text-xs font-bold text-[#26332D]">
                    <span className="w-7 h-7 rounded-lg bg-white border border-[#DDE7E2] flex items-center justify-center">
                      {set.setNumber}
                    </span>
                    {set.completed && <Check className="w-4 h-4 text-[#159B65]" />}
                  </div>
                  <div className="col-span-3 text-center text-xs text-[#4A5B53]">{set.targetReps} reps target</div>
                  <div className="col-span-3 flex justify-center items-center gap-1">
                    <input
                      type="number"
                      aria-label={`Actual reps for set ${set.setNumber}`}
                      value={set.actualReps}
                      onChange={(e) => updateSetValues(session.currentExerciseIndex, setIdx, 'actualReps', Number(e.target.value))}
                      className="w-16 text-center text-xs px-2 py-1 rounded-lg border border-[#DDE7E2] bg-white"
                    />
                    <span className="text-[10px] text-[#4A5B53]">reps</span>
                  </div>
                  <div className="col-span-2 flex justify-center items-center gap-1">
                    <input
                      type="number"
                      step="0.5"
                      aria-label={`Weight for set ${set.setNumber}`}
                      value={set.weight}
                      onChange={(e) => updateSetValues(session.currentExerciseIndex, setIdx, 'weight', Number(e.target.value))}
                      className="w-16 text-center text-xs px-2 py-1 rounded-lg border border-[#DDE7E2] bg-white"
                    />
                    <span className="text-[10px] text-[#4A5B53]">kg</span>
                  </div>
                  <div className="col-span-2 text-right">
                    <button
                      onClick={() => toggleSetCompletion(session.currentExerciseIndex, setIdx)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#159B65] text-white text-[10px] font-bold"
                    >
                      {set.completed ? 'Undo' : 'Log Set'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-8 text-center border border-[#DDE7E2]">
          <Dumbbell className="w-8 h-8 text-[#26332D] mx-auto mb-2" />
          <p className="text-xs text-[#4A5B53]">This routine has no exercises. Edit it in Workout Management.</p>
        </div>
      )}
    </div>
  );
};

export default ActiveWorkoutTimerPage;
