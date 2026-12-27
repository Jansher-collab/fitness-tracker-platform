import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import {
  trainerService,
  TrainerAppointment,
  ClientProfile,
} from '../../../services/trainerService';
import {
  Calendar,
  Clock,
  Video,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Plus,
  Search,
  Users,
  X,
  Save,
  RefreshCw,
} from 'lucide-react';

export const AppointmentManagementPage: React.FC = () => {
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<TrainerAppointment[]>([]);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'confirmed' | 'completed' | 'cancelled'>('all');
  const [clientFilter, setClientFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApptId, setEditingApptId] = useState<string | null>(null);
  const [assignedClientId, setAssignedClientId] = useState('');
  const [sessionType, setSessionType] = useState('1-on-1 Video Consultation');
  const [apptDate, setApptDate] = useState('2026-11-25');
  const [apptTime, setApptTime] = useState('11:00 AM - 12:00 PM');
  const [price, setPrice] = useState(65);
  const [locationOrLink, setLocationOrLink] = useState('https://meet.fitnesstracker.local/marcus-consult');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trainerId = user?.id || user?._id || '';

  const openCreateModal = () => {
    setEditingApptId(null);
    setAssignedClientId(clients[0]?._id || '');
    setSessionType('1-on-1 Video Consultation');
    setApptDate(new Date().toISOString().split('T')[0]);
    setApptTime('02:00 PM - 03:00 PM');
    setPrice(65);
    setLocationOrLink('https://meet.fitnesstracker.local/session-room');
    setNotes('');
    setIsModalOpen(true);
  };

  const openCreateModalRef = useRef(openCreateModal);
  useEffect(() => {
    openCreateModalRef.current = openCreateModal;
  });

  const loadData = useCallback(() => {
    Promise.all([
      trainerService.getAppointments({ trainerId }),
      trainerService.getClients({ trainerId }),
    ])
      .then(([apptsData, clientsData]) => {
        setAppointments(apptsData || []);
        setClients(clientsData || []);

        if (searchParams.get('schedule') === 'true') {
          openCreateModalRef.current();
        }
        const clientParam = searchParams.get('clientId');
        if (clientParam) {
          setClientFilter(clientParam);
        }
      })
      .catch(() => setToast({ type: 'error', message: 'Failed to synchronize appointments calendar.' }))
      .finally(() => setLoading(false));
  }, [trainerId, searchParams]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resolveApptDate = (a: TrainerAppointment) => {
    if (a.metadata?.date) return a.metadata.date;
    if (a.appointmentDate) return new Date(a.appointmentDate).toISOString().slice(0, 10);
    return a.createdAt ? new Date(a.createdAt).toISOString().slice(0, 10) : '';
  };

  const resolveApptTime = (a: TrainerAppointment) => {
    if (a.metadata?.timeSlot) return a.metadata.timeSlot;
    if (a.startTime && a.endTime) return `${a.startTime} - ${a.endTime}`;
    return a.startTime || 'Scheduled';
  };

  const resolveClientName = (a: TrainerAppointment) => {
    if (a.metadata?.clientName) return a.metadata.clientName;
    const matched = clients.find((c) => c._id === a.userId);
    return matched?.fullName || matched?.name || matched?.email || 'Assigned Client';
  };

  const filteredAppointments = appointments.filter((a) => {
    const st = String(a.status || '').toLowerCase();
    const statusMatch =
      statusFilter === 'all' ||
      (statusFilter === 'upcoming' && ['pending', 'scheduled', 'confirmed', 'rescheduled', 'active'].includes(st)) ||
      st === statusFilter;
    const clientMatch = clientFilter === 'all' || a.userId === clientFilter;
    const clientName = resolveClientName(a);
    const titleMatch =
      (a.title || a.sessionLabel || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      clientName.toLowerCase().includes(searchQuery.toLowerCase());
    return statusMatch && clientMatch && titleMatch;
  });

  const handleSaveAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignedClientId) {
      setToast({ type: 'error', message: 'Please select an athlete for this session.' });
      return;
    }

    const client = clients.find((c) => c._id === assignedClientId);
    setIsSubmitting(true);

    const payload: Partial<TrainerAppointment> = {
      title: `${sessionType} with ${client?.fullName || client?.name || 'Athlete'}`,
      description: notes || 'Scheduled professional consultation',
      userId: assignedClientId,
      trainerId,
      status: 'confirmed',
      metadata: {
        clientName: client?.fullName || client?.name || 'Assigned Client',
        clientEmail: client?.email,
        trainerName: user?.fullName || user?.name || 'Certified Trainer',
        date: apptDate,
        timeSlot: apptTime,
        sessionType,
        price: Number(price),
        meetLink: locationOrLink.startsWith('http') ? locationOrLink : undefined,
        location: !locationOrLink.startsWith('http') ? locationOrLink : undefined,
        notes,
      },
    };

    try {
      if (editingApptId) {
        const updated = await trainerService.updateAppointment(editingApptId, payload);
        setAppointments((prev) => prev.map((a) => (a._id === editingApptId ? updated : a)));
        setToast({ type: 'success', message: 'Appointment details updated!' });
      } else {
        const created = await trainerService.createAppointment(payload);
        setAppointments((prev) => [created, ...prev]);
        setToast({ type: 'success', message: 'New session confirmed & added to schedule!' });
      }
      setIsModalOpen(false);
    } catch {
      setToast({ type: 'error', message: 'Failed to record session booking.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (
    id: string,
    newStatus: 'confirmed' | 'completed' | 'cancelled'
  ) => {
    try {
      if (newStatus === 'cancelled') {
        await trainerService.cancelAppointment(id, 'Cancelled by trainer');
      } else {
        await trainerService.updateAppointment(id, { status: newStatus });
      }
      setAppointments((prev) =>
        prev.map((a) => (a._id === id ? { ...a, status: newStatus } : a))
      );
      setToast({ type: 'success', message: `Appointment status updated to ${newStatus}.` });
    } catch {
      setToast({ type: 'error', message: 'Could not change session status.' });
    }
  };

  const handleExportCSV = () => {
    const data = filteredAppointments.map((a) => ({
      ID: a._id,
      Client: resolveClientName(a),
      Title: a.title || a.sessionLabel || 'Consultation',
      SessionType: a.metadata?.sessionType || a.sessionType || 'Consultation',
      Date: resolveApptDate(a),
      TimeSlot: resolveApptTime(a),
      Price: `$${a.metadata?.price || 65}`,
      Status: a.status,
      Notes: a.metadata?.notes || a.description || '',
    }));
    trainerService.exportToCSV('appointments_schedule', data);
  };

  const handleExportPDF = () => {
    const lines = filteredAppointments.map(
      (a) =>
        `[${a.status.toUpperCase()}] ${a.metadata?.date} (${a.metadata?.timeSlot}): ${a.title} â€” Client: ${a.metadata?.clientName || 'Athlete'} ($${a.metadata?.price || 65})`
    );
    trainerService.exportToPDF('Trainer Appointments & Consultations Schedule', [
      { title: 'Scheduled Sessions Manifest', lines },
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

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-2.5 py-0.5 rounded-full">
            Schedule Hub
          </span>
          <h1 className="text-2xl font-extrabold text-[#26332D] mt-1">Appointment & Session Management</h1>
          <p className="text-xs text-[#4A5B53] mt-0.5">
            Coordinate virtual video assessments, studio check-ins, and consultation bookings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 rounded-xl bg-white border border-[#DDE7E2] text-xs font-semibold text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
          >
            CSV
          </button>
          <button
            onClick={handleExportPDF}
            className="px-3 py-2 rounded-xl bg-white border border-[#DDE7E2] text-xs font-semibold text-[#159B65] hover:bg-[#EBF7F1] transition-colors"
          >
            Export PDF
          </button>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition-colors shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Book Session</span>
          </button>
        </div>
      </div>

      {/* Status Filter Tabs & Search */}
      <div className="bg-white rounded-2xl p-4 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 p-1 bg-[#F4F8F6] rounded-xl w-full md:w-auto overflow-x-auto">
          {(['all', 'upcoming', 'confirmed', 'completed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all shrink-0 ${
                statusFilter === tab
                  ? 'bg-white text-[#159B65] shadow-xs'
                  : 'text-[#4A5B53] hover:text-[#26332D]'
              }`}
            >
              {tab === 'all' ? 'All Sessions' : tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-[#4A5B53] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by client or topic..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65]"
            />
          </div>

          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-[#DDE7E2] text-xs bg-white text-[#26332D] focus:outline-none focus:border-[#159B65]"
          >
            <option value="all">All Clients</option>
            {clients.map((c) => (
              <option key={c._id} value={c._id}>
                {c.fullName || c.name || c.email}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Appointments List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px]">
          <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mb-3" />
          <p className="text-xs font-semibold text-[#4A5B53]">Loading scheduled appointments...</p>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 border border-[#DDE7E2] text-center text-[#4A5B53]">
          <Calendar className="w-10 h-10 text-[#DDE7E2] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#26332D]">No sessions match your filter</h3>
          <p className="text-xs text-[#4A5B53] mt-1">
            Check upcoming dates or book a new video movement screen with one of your athletes.
          </p>
          <button
            onClick={openCreateModal}
            className="mt-4 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
          >
            + Schedule Session
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAppointments.map((appt) => {
            const isCompleted = appt.status === 'completed';
            const isCancelled = appt.status === 'cancelled';
            return (
              <div
                key={appt._id}
                className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[#159B65]/40 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#EBF7F1] text-[#159B65] flex flex-col items-center justify-center font-extrabold text-xs shrink-0 border border-[#159B65]/20">
                    <Calendar className="w-5 h-5 mb-0.5" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-sm font-extrabold text-[#26332D]">
                        {appt.title || '1-on-1 Consultation'}
                      </h3>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isCompleted
                            ? 'bg-[#F4F8F6] text-[#26332D]'
                            : isCancelled
                            ? 'bg-[#EBF7F1] text-[#26332D]'
                            : 'bg-[#EBF7F1] text-[#159B65]'
                        }`}
                      >
                        {appt.status.toUpperCase()}
                      </span>
                      <span className="text-xs font-extrabold text-[#159B65]">
                        ${appt.metadata?.price || 65}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#4A5B53] pt-0.5">
                      <span className="flex items-center gap-1 font-semibold text-[#26332D]">
                        <Users className="w-3.5 h-3.5 text-[#159B65]" />
                        {resolveClientName(appt)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#4A5B53]" />
                        {resolveApptDate(appt)} &bull; {resolveApptTime(appt)}
                      </span>
                      {appt.metadata?.meetLink ? (
                        <a
                          href={appt.metadata.meetLink}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-[#159B65] hover:underline font-medium"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Google Meet Room</span>
                        </a>
                      ) : appt.metadata?.location ? (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#4A5B53]" />
                          {appt.metadata.location}
                        </span>
                      ) : null}
                    </div>

                    {appt.description && (
                      <p className="text-[11px] text-[#4A5B53] line-clamp-1 pt-0.5">
                        Notes: {appt.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Status Update Buttons */}
                <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                  {!isCompleted && !isCancelled && (
                    <>
                      <button
                        onClick={() => handleUpdateStatus(appt._id, 'completed')}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#EBF7F1] text-[#159B65] hover:bg-[#159B65] hover:text-white transition-colors"
                      >
                        Mark Completed
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(appt._id, 'cancelled')}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[#4A5B53] hover:bg-[#EBF7F1] hover:text-[#26332D] transition-colors"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  {isCancelled && (
                    <button
                      onClick={() => handleUpdateStatus(appt._id, 'confirmed')}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-[#DDE7E2] text-[#159B65] hover:bg-[#EBF7F1]"
                    >
                      Re-open
                    </button>
                  )}
                  {isCompleted && (
                    <span className="text-xs font-semibold text-[#4A5B53] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#159B65]" />
                      <span>Concluded</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full border border-[#DDE7E2] shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div>
                <h3 className="text-base font-extrabold text-[#26332D]">Schedule Coaching Session</h3>
                <p className="text-xs text-[#4A5B53]">
                  Assign date, time slot, and session link for live consultation
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-[#4A5B53] hover:bg-[#F4F8F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAppointment} className="space-y-3.5 mt-4">
              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">Select Athlete *</label>
                <select
                  required
                  value={assignedClientId}
                  onChange={(e) => setAssignedClientId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs bg-white text-[#26332D] focus:outline-none focus:border-[#159B65]"
                >
                  <option value="">Choose Athlete</option>
                  {clients.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.fullName || c.name || c.email}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">Session Protocol *</label>
                <select
                  value={sessionType}
                  onChange={(e) => setSessionType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs bg-white text-[#26332D] focus:outline-none focus:border-[#159B65]"
                >
                  <option value="1-on-1 Video Consultation">1-on-1 Virtual Coaching Call</option>
                  <option value="Biomechanics & Form Check">Biomechanics & Movement Screen</option>
                  <option value="In-Person Studio Coaching">In-Person Studio Coaching</option>
                  <option value="Nutrition Protocol Review">Nutrition Protocol Review</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Time Slot *</label>
                  <select
                    value={apptTime}
                    onChange={(e) => setApptTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs bg-white text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  >
                    <option value="09:00 AM - 10:00 AM">09:00 AM - 10:00 AM</option>
                    <option value="11:00 AM - 12:00 PM">11:00 AM - 12:00 PM</option>
                    <option value="02:00 PM - 03:00 PM">02:00 PM - 03:00 PM</option>
                    <option value="04:00 PM - 05:00 PM">04:00 PM - 05:00 PM</option>
                    <option value="06:00 PM - 07:00 PM">06:00 PM - 07:00 PM</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Price / Fee ($)</label>
                  <input
                    type="number"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Meeting Link / Studio</label>
                  <input
                    type="text"
                    value={locationOrLink}
                    onChange={(e) => setLocationOrLink(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">Coaching Objective / Agenda</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Review squat bar path and calibrate week 4 progressive overload..."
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
                  <span>{isSubmitting ? 'Booking...' : 'Confirm Session'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentManagementPage;
