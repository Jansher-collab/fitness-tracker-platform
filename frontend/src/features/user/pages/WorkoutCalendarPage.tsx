import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useNotificationStore } from '../../../store/notificationStore';
import { userDataService, type GenericRecord, finiteNumber, localDateKey } from '../../../services/userDataService';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Play,
  X,
  Save,
  Check,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  status: 'completed' | 'scheduled' | 'missed';
  category: string;
  durationMinutes: number;
}

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function to12Hour(value: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value || '');
  if (!match) return value || '—';
  const hour = Number(match[1]);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(display).padStart(2, '0')}:${match[2]} ${suffix}`;
}

function to24Hour(value: string): string {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(value || '');
  if (!match) return '17:00';
  let hour = Number(match[1]);
  const suffix = (match[3] || '').toUpperCase();
  if (suffix === 'PM' && hour < 12) hour += 12;
  if (suffix === 'AM' && hour === 12) hour = 0;
  return `${String(hour).padStart(2, '0')}:${match[2]}`;
}

export const WorkoutCalendarPage: React.FC = () => {
  const { addNotification } = useNotificationStore();

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('17:00');

  const load = useCallback(async () => {
    const records = await userDataService.getWorkoutRecords();
    const todayKey = localDateKey();
    const list: CalendarEvent[] = (Array.isArray(records) ? records : [])
      .filter((record: GenericRecord) => !record.metadata?.kind)
      .filter((record: GenericRecord) => Boolean(record.metadata?.scheduledDate))
      .map((record: GenericRecord) => {
        const date = String(record.metadata?.scheduledDate);
        const derivedStatus: CalendarEvent['status'] =
          record.status === 'completed' || record.metadata?.completedAt
            ? 'completed'
            : date < todayKey
              ? 'missed'
              : 'scheduled';
        return {
          id: record._id || record.id || '',
          title: record.name || record.title || 'Workout',
          date,
          time: to12Hour(String(record.metadata?.scheduledTime || '17:00')),
          status: derivedStatus,
          category: String(record.metadata?.category || 'Strength'),
          durationMinutes: finiteNumber(record.metadata?.durationMinutes, 45),
        };
      })
      .filter((event) => event.id);
    return list;
  }, []);

  useEffect(() => {
    let active = true;
    load()
      .then((list) => {
        if (!active) return;
        setEvents(list);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setEvents([]);
        setError('Your workout schedule could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [load]);

  useEffect(() => {
    if (!rescheduleModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setRescheduleModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [rescheduleModalOpen]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const todayKey = localDateKey();

  const monthEvents = events.filter((event) =>
    event.date.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`),
  );
  const completedCount = monthEvents.filter((event) => event.status === 'completed').length;
  const scheduledCount = monthEvents.filter((event) => event.status === 'scheduled').length;
  const missedCount = monthEvents.filter((event) => event.status === 'missed').length;

  const openRescheduleModal = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setNewDate(event.date);
    setNewTime(to24Hour(event.time));
    setRescheduleModalOpen(true);
  };

  const handleSaveReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setSaving(true);
    try {
      await userDataService.updateWorkoutRecord(selectedEvent.id, {
        metadata: { scheduledDate: newDate, scheduledTime: newTime },
      });
      setEvents((current) =>
        current.map((event) =>
          event.id === selectedEvent.id
            ? { ...event, date: newDate, time: to12Hour(newTime), status: newDate < localDateKey() ? 'missed' : event.status }
            : event,
        ),
      );
      addNotification({ type: 'success', message: `Workout rescheduled to ${newDate} at ${newTime}.` });
      setRescheduleModalOpen(false);
    } catch {
      addNotification({ type: 'error', message: 'The workout could not be rescheduled.' });
    } finally {
      setSaving(false);
    }
  };

  const toggleEventCompletion = async (event: CalendarEvent) => {
    const nextStatus = event.status === 'completed' ? 'pending' : 'completed';
    setSaving(true);
    try {
      await userDataService.updateWorkoutRecord(event.id, {
        status: nextStatus,
        metadata: { completedAt: nextStatus === 'completed' ? new Date().toISOString() : null },
      });
      setEvents((current) =>
        current.map((item) =>
          item.id === event.id
            ? { ...item, status: nextStatus === 'completed' ? 'completed' : 'scheduled' }
            : item,
        ),
      );
      addNotification({
        type: 'success',
        message: nextStatus === 'completed' ? 'Workout marked complete.' : 'Workout moved back to scheduled.',
      });
    } catch {
      addNotification({ type: 'error', message: 'Workout status could not be updated.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-full">
            Schedule & Logging
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] mt-2">Workout Calendar</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Schedules are read from your saved routines. Rescheduling and completion persist immediately.
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
            aria-label="Previous month"
            className="p-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-[#26332D] px-2 min-w-[120px] text-center">{monthNames[month]} {year}</span>
          <button
            type="button"
            onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
            aria-label="Next month"
            className="p-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] text-xs flex items-center gap-2 text-[#26332D]">
          <AlertCircle className="w-4 h-4 text-[#159B65]" /> {error}
          <button onClick={() => void load()} className="ml-auto font-bold text-[#159B65] flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { label: 'Completed Workouts', value: completedCount, icon: CheckCircle2 },
          { label: 'Scheduled Upcoming', value: scheduledCount, icon: CalendarDays },
          { label: 'Missed Workouts', value: missedCount, icon: AlertTriangle },
          { label: 'Monthly Consistency', value: `${Math.round((completedCount / (completedCount + missedCount || 1)) * 100)}%`, icon: Play },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-2xl p-4 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-[#4A5B53] uppercase">{kpi.label}</span>
              <p className="text-xl font-extrabold text-[#159B65] mt-1">{loading ? '—' : kpi.value}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
              <kpi.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-[#DDE7E2] shadow-sm">
        <div
          tabIndex={0}
          role="region"
          aria-label="Monthly workout calendar"
          className="overflow-x-auto pb-2 custom-scrollbar"
        >
          <div className="min-w-[640px]">
            <div className="grid grid-cols-7 gap-2 pb-3 mb-2 border-b border-[#DDE7E2] text-center text-xs font-bold text-[#4A5B53]">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span key={day}>{day}</span>)}
            </div>
            {loading ? (
              <div className="py-10 text-center text-xs text-[#4A5B53] flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-[#159B65]" /> Loading schedule...
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: firstDayIndex }).map((_, i) => (
                  <div key={`empty-${i}`} className="min-h-[110px] bg-[#F4F8F6]/50 rounded-2xl border border-dashed border-[#DDE7E2] p-2" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const dayNum = i + 1;
                  const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                  const isToday = dayStr === todayKey;
                  const dayEvents = events.filter((event) => event.date === dayStr);
                  return (
                    <div
                      key={dayNum}
                      className={`min-h-[110px] p-2 rounded-2xl border transition-all flex flex-col justify-between ${
                        isToday ? 'border-[#159B65] bg-[#EBF7F1]/30' : 'border-[#DDE7E2] hover:bg-[#F4F8F6]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${isToday ? 'bg-[#159B65] text-white' : 'text-[#26332D]'}`}>
                          {dayNum}
                        </span>
                        {dayEvents.length > 0 && <span className="w-2 h-2 rounded-full bg-[#159B65]" />}
                      </div>
                      <div className="space-y-1 mt-1 flex-1">
                        {dayEvents.map((event) => (
                          <button
                            type="button"
                            key={event.id}
                            onClick={() => openRescheduleModal(event)}
                            className="w-full text-left p-1.5 rounded-xl border text-[10px] font-semibold cursor-pointer bg-[#EBF7F1] text-[#159B65] border-[#DDE7E2] hover:border-[#159B65] transition-colors"
                            title="Click to reschedule or complete"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate max-w-[85%]">{event.title}</span>
                              {event.status === 'completed' && <Check className="w-3 h-3 shrink-0" aria-label="Completed" />}
                              {event.status === 'missed' && <AlertTriangle className="w-3 h-3 shrink-0" aria-label="Missed" />}
                            </div>
                            <span className="text-[9px] opacity-80 block">{event.time}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {rescheduleModalOpen && selectedEvent && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => setRescheduleModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="workout-details-modal-title"
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[90vh] overflow-y-auto border border-[#DDE7E2] shadow-2xl space-y-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-[#159B65]" />
                <h3 id="workout-details-modal-title" className="text-base font-bold text-[#26332D]">Workout Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleModalOpen(false)}
                aria-label="Close workout details modal"
                className="p-1 rounded-lg text-[#26332D] hover:bg-[#F4F8F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs font-bold text-[#26332D]">{selectedEvent.title}</p>
                <p className="text-[11px] text-[#4A5B53]">
                  {selectedEvent.category} · {selectedEvent.durationMinutes} mins · {selectedEvent.status}
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void toggleEventCompletion(selectedEvent)}
                  className="flex-1 py-2 rounded-xl text-xs font-bold border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6] disabled:opacity-50"
                >
                  {selectedEvent.status === 'completed' ? 'Mark as Pending' : 'Mark as Completed'}
                </button>
                <Link
                  to={`/user/active-timer?routine=${encodeURIComponent(selectedEvent.id)}`}
                  className="px-4 py-2 rounded-xl bg-[#159B65] hover:bg-[#118052] text-white text-xs font-bold"
                >
                  Start Now
                </Link>
              </div>
            </div>
            <form onSubmit={handleSaveReschedule} className="space-y-3 pt-3 border-t border-[#DDE7E2]">
              <h4 className="text-xs font-bold text-[#26332D]">Reschedule</h4>
              <div>
                <label htmlFor="workout-reschedule-date" className="text-[11px] font-bold text-[#4A5B53] block mb-1">New Date</label>
                <input id="workout-reschedule-date" type="date" required value={newDate} onChange={(e) => setNewDate(e.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6]" />
              </div>
              <div>
                <label htmlFor="workout-reschedule-time" className="text-[11px] font-bold text-[#4A5B53] block mb-1">New Time</label>
                <input id="workout-reschedule-time" type="time" required value={newTime} onChange={(e) => setNewTime(e.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6]" />
              </div>
              <button type="submit" disabled={saving} className="w-full py-2.5 rounded-xl bg-[#159B65] hover:bg-[#118052] text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                <Save className="w-3.5 h-3.5" /> Save Schedule
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkoutCalendarPage;
