import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import {
  trainerService,
  ClientProfile,
} from '../../../services/trainerService';
import {
  Users,
  Search,
  Filter,
  Download,
  Dumbbell,
  Utensils,
  Calendar,
  MessageSquare,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Save,
} from 'lucide-react';

export const ClientManagementPage: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [selectedClient, setSelectedClient] = useState<ClientProfile | null>(null);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Booking session state for selected client
  const [bookDate, setBookDate] = useState('2026-11-24');
  const [bookTime, setBookTime] = useState('11:00 AM - 12:00 PM');
  const [sessionType, setSessionType] = useState('1-on-1 Video Consultation');
  const [bookNotes, setBookNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trainerId = user?.id || user?._id || '';

  const loadClients = useCallback(() => {
    trainerService
      .getClients({ trainerId })
      .then((data) => setClients(data || []))
      .catch(() => setToast({ type: 'error', message: 'Failed to fetch assigned client directory.' }))
      .finally(() => setLoading(false));
  }, [trainerId]);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const filteredClients = clients.filter((c) => {
    const nameMatch = (c.fullName || c.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase());
    const levelMatch = levelFilter === 'all' || (c.fitnessLevel || '').toLowerCase() === levelFilter.toLowerCase();
    return nameMatch && levelMatch;
  });

  const handleOpenBooking = (client: ClientProfile) => {
    setSelectedClient(client);
    setIsBookModalOpen(true);
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;

    setIsSubmitting(true);
    try {
      await trainerService.createAppointment({
        title: `${sessionType} with ${selectedClient.fullName || selectedClient.name}`,
        description: bookNotes || 'Scheduled directly from client management station',
        userId: selectedClient._id,
        trainerId,
        status: 'confirmed',
        metadata: {
          clientName: selectedClient.fullName || selectedClient.name,
          clientEmail: selectedClient.email,
          trainerName: user?.fullName || 'Certified Trainer',
          date: bookDate,
          timeSlot: bookTime,
          sessionType,
          price: 65,
          notes: bookNotes,
        },
      });

      setToast({ type: 'success', message: `Session booked with ${selectedClient.fullName || 'client'}!` });
      setIsBookModalOpen(false);
      setBookNotes('');
    } catch {
      setToast({ type: 'error', message: 'Could not create appointment session.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = filteredClients.map((c) => ({
      ID: c._id,
      Name: c.fullName || c.name,
      Email: c.email,
      FitnessLevel: c.fitnessLevel || 'Intermediate',
      WeightKg: c.weight || 75,
      HeightCm: c.height || 178,
      Goals: (c.fitnessGoals || []).join('; '),
      JoinedDate: c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A',
    }));
    trainerService.exportToCSV('assigned_clients_roster', exportData);
  };

  const handleExportPDF = () => {
    const sections = filteredClients.map((c) => ({
      title: `${c.fullName || c.name || 'Client'} (${c.email})`,
      lines: [
        `Level: ${c.fitnessLevel || 'Intermediate'} | Weight: ${c.weight || 75} kg | Height: ${c.height || 178} cm`,
        `Primary Goals: ${(c.fitnessGoals || ['Hypertrophy', 'Strength']).join(', ')}`,
        `Bio/Profile: ${c.metadata?.bio || 'Dedicated athlete on active periodization plan.'}`,
      ],
    }));
    trainerService.exportToPDF('Assigned Client Roster & Athletic Profiles', sections);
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
            Client Directory
          </span>
          <h1 className="text-2xl font-extrabold text-[#26332D] mt-1">Assigned Client Management</h1>
          <p className="text-xs text-[#4A5B53] mt-0.5">
            Monitor client profiles, assign routines, review progress logs, and coordinate training calls.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#DDE7E2] text-xs font-semibold text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#159B65]" />
            <span>CSV</span>
          </button>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PDF Roster</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search clients by full name or email address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-[#4A5B53] font-medium shrink-0">
            <Filter className="w-3.5 h-3.5 text-[#159B65]" />
            <span>Fitness Level:</span>
          </div>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] bg-white focus:outline-none focus:border-[#159B65]"
          >
            <option value="all">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="athlete">Athlete</option>
          </select>
        </div>
      </div>

      {/* Clients Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px]">
          <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mb-3" />
          <p className="text-xs font-semibold text-[#4A5B53]">Loading assigned clients...</p>
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 border border-[#DDE7E2] text-center text-[#4A5B53]">
          <Users className="w-10 h-10 text-[#DDE7E2] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#26332D]">No matching clients found</h3>
          <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
            Try adjusting your search criteria or assign new athletes to your coaching roster.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredClients.map((client) => {
            const goals = client.fitnessGoals || ['Strength Training', 'Hypertrophy'];
            return (
              <div
                key={client._id}
                className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex flex-col justify-between hover:border-[#159B65]/50 hover:shadow-md transition-all group"
              >
                <div>
                  {/* Top card info */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[#159B65] text-white font-extrabold flex items-center justify-center text-base shadow-sm">
                        {client.fullName?.charAt(0) || client.name?.charAt(0) || 'C'}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-[#26332D] group-hover:text-[#159B65] transition-colors truncate">
                          {client.fullName || client.name || 'Athlete'}
                        </h3>
                        <p className="text-[11px] text-[#4A5B53] truncate">{client.email}</p>
                        <span className="inline-block mt-1 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-[#EBF7F1] text-[#159B65]">
                          {client.fitnessLevel || 'Intermediate'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Physical Stats Row */}
                  <div className="grid grid-cols-3 gap-2 my-4 p-2.5 rounded-xl bg-[#F4F8F6] text-center border border-[#DDE7E2]/60">
                    <div>
                      <span className="text-[10px] font-semibold text-[#4A5B53]">Weight</span>
                      <p className="text-xs font-bold text-[#26332D]">{client.weight || 76} kg</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-[#4A5B53]">Height</span>
                      <p className="text-xs font-bold text-[#26332D]">{client.height || 178} cm</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-[#4A5B53]">Gender</span>
                      <p className="text-xs font-bold text-[#26332D] capitalize">
                        {client.gender || 'Male'}
                      </p>
                    </div>
                  </div>

                  {/* Goals */}
                  <div className="space-y-1 mb-4">
                    <span className="text-[10px] font-bold text-[#4A5B53] uppercase tracking-wider">
                      Target Goals
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {goals.map((g, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white border border-[#DDE7E2] text-[#4A5B53]"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Action Hub */}
                <div className="pt-3 border-t border-[#DDE7E2] space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => navigate(`/trainer/client-progress?clientId=${client._id}`)}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-xs font-semibold bg-[#EBF7F1] text-[#159B65] hover:bg-[#159B65] hover:text-white transition-colors"
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Progress</span>
                    </button>
                    <button
                      onClick={() => navigate(`/trainer/workout-plans?clientId=${client._id}`)}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-xs font-semibold bg-white border border-[#DDE7E2] text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
                    >
                      <Dumbbell className="w-3.5 h-3.5 text-[#159B65]" />
                      <span>Assign Plan</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => navigate(`/trainer/diet-plans?clientId=${client._id}`)}
                      className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] border border-[#DDE7E2]"
                      title="Diet Plan"
                    >
                      <Utensils className="w-3 h-3 text-[#159B65]" />
                      <span>Diet</span>
                    </button>
                    <button
                      onClick={() => handleOpenBooking(client)}
                      className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] border border-[#DDE7E2]"
                      title="Book Consultation"
                    >
                      <Calendar className="w-3 h-3 text-[#159B65]" />
                      <span>Book</span>
                    </button>
                    <button
                      onClick={() => navigate(`/trainer/messages?clientId=${client._id}`)}
                      className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] border border-[#DDE7E2]"
                      title="Message"
                    >
                      <MessageSquare className="w-3 h-3 text-[#159B65]" />
                      <span>Chat</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Session Booking Modal */}
      {isBookModalOpen && selectedClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full border border-[#DDE7E2] shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div>
                <h3 className="text-base font-extrabold text-[#26332D]">Schedule Coaching Session</h3>
                <p className="text-xs text-[#4A5B53]">
                  Client: <strong className="text-[#26332D]">{selectedClient.fullName || selectedClient.name}</strong>
                </p>
              </div>
              <button
                onClick={() => setIsBookModalOpen(false)}
                className="p-1 rounded-lg text-[#4A5B53] hover:bg-[#F4F8F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBooking} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">Session Protocol</label>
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
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Date</label>
                  <input
                    type="date"
                    value={bookDate}
                    onChange={(e) => setBookDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] focus:outline-none focus:border-[#159B65]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">Time Slot</label>
                  <select
                    value={bookTime}
                    onChange={(e) => setBookTime(e.target.value)}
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

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">Coaching Notes / Preparation</label>
                <textarea
                  rows={3}
                  value={bookNotes}
                  onChange={(e) => setBookNotes(e.target.value)}
                  placeholder="e.g. Focus on squat depth and brace mechanics under heavy loads..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDE7E2]">
                <button
                  type="button"
                  onClick={() => setIsBookModalOpen(false)}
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
                  <span>{isSubmitting ? 'Scheduling...' : 'Confirm Appointment'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientManagementPage;
