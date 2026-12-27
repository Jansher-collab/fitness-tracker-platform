import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import {
  trainerService,
  ClientProfile,
  TrainerAppointment,
  TrainerWorkoutPlan,
  TrainerPayout,
  TrainerReview,
} from '../../../services/trainerService';
import {
  Users,
  Calendar,
  Dumbbell,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Plus,
  MessageSquare,
  Star,
  Award,
  Video,
  ExternalLink,
  ArrowUpRight,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export const TrainerDashboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [appointments, setAppointments] = useState<TrainerAppointment[]>([]);
  const [workoutPlans, setWorkoutPlans] = useState<TrainerWorkoutPlan[]>([]);
  const [payouts, setPayouts] = useState<TrainerPayout[]>([]);
  const [reviews, setReviews] = useState<TrainerReview[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const trainerId = user?.id || user?._id || '';

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      trainerService.getClients({ trainerId }),
      trainerService.getAppointments({ trainerId }),
      trainerService.getWorkoutPlans({ trainerId }),
      trainerService.getEarnings({ trainerId }),
      trainerService.getReviews({ trainerId }),
    ])
      .then(([clientsData, apptsData, plansData, paymentsData, reviewsData]) => {
        if (cancelled) return;
        setClients(clientsData || []);
        setAppointments(apptsData || []);
        setWorkoutPlans(plansData || []);
        setPayouts(paymentsData || []);
        setReviews(reviewsData || []);
      })
      .catch(() => {
        if (cancelled) return;
        setToast({ type: 'error', message: 'Failed to synchronize live trainer station data.' });
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [trainerId]);

  // Compute KPIs
  const totalClientsCount = clients.length;
  const todayStr = new Date().toISOString().split('T')[0];
  const todayAppts = appointments.filter(
    (a) => a.metadata?.date === todayStr || a.status === 'confirmed'
  );
  const confirmedSessionsCount = appointments.filter((a) => a.status === 'confirmed').length;
  const completedSessionsCount = appointments.filter((a) => a.status === 'completed').length;
  const totalPlansCount = workoutPlans.length;
  const totalEarningsNet = payouts.reduce((sum, p) => sum + (p.metadata?.netAmount || p.amount || 0), 0);
  const ratedReviews = reviews.filter((r) => typeof r.metadata?.rating === 'number' && r.metadata.rating > 0);
  const averageRating =
    ratedReviews.length > 0
      ? (ratedReviews.reduce((sum, r) => sum + Number(r.metadata?.rating || 0), 0) / ratedReviews.length).toFixed(1)
      : null;

  // Weekly coaching workload derived from persisted appointments by weekday
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weeklyTrends = dayLabels.map((day, idx) => {
    const targetDayIndex = (idx + 1) % 7; // Mon=1 .. Sun=0
    const matching = appointments.filter((a) => {
      if (a.status === 'cancelled') return false;
      const rawDate = a.metadata?.date || a.appointmentDate || a.createdAt;
      if (!rawDate) return false;
      const d = new Date(rawDate);
      return !Number.isNaN(d.getTime()) && d.getDay() === targetDayIndex;
    });
    return {
      day,
      hours: Number(matching.length.toFixed(1)),
      clients: new Set(matching.map((m) => m.userId).filter(Boolean)).size,
    };
  });
  const totalWeeklyHours = weeklyTrends.reduce((sum, item) => sum + item.hours, 0);

  const handleCompleteSession = async (appointmentId: string) => {
    try {
      await trainerService.updateAppointment(appointmentId, { status: 'completed' });
      setAppointments((prev) =>
        prev.map((a) => (a._id === appointmentId ? { ...a, status: 'completed' } : a))
      );
      setToast({ type: 'success', message: 'Session logged as completed! Record updated.' });
    } catch {
      setToast({ type: 'error', message: 'Failed to update session status.' });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[450px]">
        <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mb-3" />
        <p className="text-sm font-medium text-[#4A5B53]">Loading Trainer Dashboard...</p>
      </div>
    );
  }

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

      {/* Top Banner / Welcome Header */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] bg-[#EBF7F1] px-2.5 py-0.5 rounded-full">
              Coach Workspace
            </span>
            <span className="text-xs text-[#4A5B53]">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D]">
            Welcome back, {user?.fullName || user?.name || 'Coach Marcus'}
          </h1>
          <p className="text-sm text-[#4A5B53] max-w-2xl">
            You have <strong className="text-[#26332D]">{todayAppts.length} sessions</strong> scheduled
            today and <strong className="text-[#26332D]">{totalClientsCount} active clients</strong>{' '}
            enrolled in your customized protocols.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate('/trainer/workout-plans')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs sm:text-sm font-semibold hover:bg-[#159B65] transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Workout Plan</span>
          </button>
          <button
            onClick={() => navigate('/trainer/appointments')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#DDE7E2] text-[#26332D] text-xs sm:text-sm font-semibold hover:bg-[#F4F8F6] transition-colors"
          >
            <Calendar className="w-4 h-4 text-[#159B65]" />
            <span>Schedule Session</span>
          </button>
          <button
            onClick={() => navigate('/trainer/messages')}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-[#DDE7E2] text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
            title="Messages"
          >
            <MessageSquare className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Clients */}
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-[#4A5B53]">Assigned Clients</span>
            <p className="text-2xl font-extrabold text-[#26332D]">{totalClientsCount}</p>
            <div className="flex items-center gap-1 text-[11px] text-[#159B65] font-medium">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>100% Retained</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* Scheduled Sessions */}
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-[#4A5B53]">Upcoming Sessions</span>
            <p className="text-2xl font-extrabold text-[#26332D]">{confirmedSessionsCount}</p>
            <div className="flex items-center gap-1 text-[11px] text-[#4A5B53] font-medium">
              <Clock className="w-3.5 h-3.5 text-[#159B65]" />
              <span>{completedSessionsCount} completed</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        {/* Programs Created */}
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-[#4A5B53]">Custom Routines</span>
            <p className="text-2xl font-extrabold text-[#26332D]">{totalPlansCount}</p>
            <div className="flex items-center gap-1 text-[11px] text-[#159B65] font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Periodized Splits</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
            <Dumbbell className="w-6 h-6" />
          </div>
        </div>

        {/* Net Revenue / Earnings */}
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-[#4A5B53]">Net Coaching Payout</span>
            <p className="text-2xl font-extrabold text-[#26332D]">
              ${totalEarningsNet.toLocaleString()}
            </p>
            <div className="flex items-center gap-1 text-[11px] text-[#159B65] font-medium">
              <Star className="w-3.5 h-3.5 fill-[#159B65]" />
              <span>{averageRating ? `${averageRating} / 5.0 Rating` : `${ratedReviews.length} Reviews`}</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Content: Two Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Today's Schedule & Assigned Clients */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today's Schedule Card */}
          <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div>
                <h2 className="text-base font-bold text-[#26332D]">Today's Training Schedule</h2>
                <p className="text-xs text-[#4A5B53]">
                  Confirmed 1-on-1 consultations and movement screening appointments
                </p>
              </div>
              <Link
                to="/trainer/appointments"
                className="text-xs font-semibold text-[#159B65] hover:underline flex items-center gap-1"
              >
                <span>View All</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {todayAppts.length === 0 ? (
              <div className="py-8 text-center text-[#4A5B53]">
                <Calendar className="w-8 h-8 mx-auto text-[#DDE7E2] mb-2" />
                <p className="text-xs font-medium">No sessions scheduled for today yet.</p>
                <button
                  onClick={() => navigate('/trainer/appointments')}
                  className="mt-3 text-xs font-semibold text-[#159B65] hover:underline"
                >
                  + Add Client Booking
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {todayAppts.map((appt) => (
                  <div
                    key={appt._id}
                    className="p-4 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#159B65]/40 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#159B65] text-white flex items-center justify-center font-bold text-sm shrink-0">
                        {appt.metadata?.clientName?.charAt(0) || 'C'}
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-[#26332D] truncate">
                            {appt.metadata?.clientName || 'Assigned Client'}
                          </p>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              appt.status === 'completed'
                                ? 'bg-[#F4F8F6] text-[#26332D]'
                                : 'bg-[#EBF7F1] text-[#159B65]'
                            }`}
                          >
                            {appt.status.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-[#4A5B53]">
                          {appt.title || appt.metadata?.sessionType || '1-on-1 Consultation'}
                        </p>
                        <div className="flex items-center gap-3 text-[11px] text-[#4A5B53] pt-0.5">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#159B65]" />
                            {appt.metadata?.timeSlot || 'Scheduled Time'}
                          </span>
                          {appt.metadata?.meetLink && (
                            <a
                              href={appt.metadata.meetLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#159B65] hover:underline flex items-center gap-0.5 font-medium"
                            >
                              <Video className="w-3 h-3" />
                              <span>Join Meet</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {appt.status !== 'completed' && (
                        <button
                          onClick={() => handleCompleteSession(appt._id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#DDE7E2] text-[#159B65] hover:bg-[#EBF7F1] transition-colors"
                        >
                          Complete
                        </button>
                      )}
                      <button
                        onClick={() => navigate('/trainer/messages')}
                        className="p-1.5 rounded-lg text-[#4A5B53] hover:bg-white hover:text-[#26332D] transition-colors"
                        title="Message Client"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Clients Summary Table */}
          <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div>
                <h2 className="text-base font-bold text-[#26332D]">Client Roster Overview</h2>
                <p className="text-xs text-[#4A5B53]">
                  Current athletic progress, target metrics, and assigned routines
                </p>
              </div>
              <Link
                to="/trainer/clients"
                className="text-xs font-semibold text-[#159B65] hover:underline flex items-center gap-1"
              >
                <span>Manage Clients</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {clients.length === 0 ? (
              <div className="py-8 text-center text-[#4A5B53]">
                <Users className="w-8 h-8 mx-auto text-[#DDE7E2] mb-2" />
                <p className="text-xs font-medium">No assigned clients found.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DDE7E2] text-[11px] font-bold text-[#4A5B53] uppercase tracking-wider">
                      <th className="py-2.5 px-3">Client</th>
                      <th className="py-2.5 px-3">Primary Goal</th>
                      <th className="py-2.5 px-3">Current Weight</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDE7E2] text-xs">
                    {clients.slice(0, 4).map((c) => (
                      <tr key={c._id} className="hover:bg-[#F4F8F6]/60 transition-colors">
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-[#159B65] text-white font-bold flex items-center justify-center text-xs shrink-0">
                              {c.fullName?.charAt(0) || c.name?.charAt(0) || 'C'}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-[#26332D] truncate">
                                {c.fullName || c.name || 'Client'}
                              </p>
                              <p className="text-[11px] text-[#4A5B53] truncate">{c.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-medium text-[#4A5B53]">
                            {c.fitnessGoals?.[0] || 'Hypertrophy & Strength'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-[#26332D]">
                            {Number(c.weight || c.metadata?.currentWeight || 75)} kg
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF7F1] text-[#159B65]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#159B65]" />
                            Active
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => navigate(`/trainer/client-progress?clientId=${c._id}`)}
                            className="text-xs font-semibold text-[#159B65] hover:underline"
                          >
                            Progress
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col): Activity Chart & Quick Links */}
        <div className="space-y-6">
          {/* Coaching Volume Chart */}
          <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
            <div className="pb-2 border-b border-[#DDE7E2]">
              <h2 className="text-base font-bold text-[#26332D]">Weekly Coaching Hours</h2>
              <p className="text-xs text-[#4A5B53]">Consultation & workout design workload</p>
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#159B65" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#159B65" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDE7E2" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#4A5B53' }} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#4A5B53' }} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '12px',
                      border: '1px solid #DDE7E2',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="hours"
                    name="Hours Coached"
                    stroke="#159B65"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorHours)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-between text-xs text-[#4A5B53] pt-1">
              <span>Scheduled Volume: <strong>{totalWeeklyHours.toFixed(1)} hrs</strong></span>
              <span className="text-[#159B65] font-semibold">{appointments.filter((a) => a.status !== 'cancelled').length} active sessions</span>
            </div>
          </div>

          {/* Quick Hub Links Card */}
          <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-[#26332D]">Station Quick Navigation</h3>
            <div className="space-y-1.5">
              {[
                { label: 'Manage Workout Programs', path: '/trainer/workout-plans', icon: Dumbbell },
                { label: 'Nutrition & Meal Plans', path: '/trainer/diet-plans', icon: Sparkles },
                { label: 'Client Transformation Analytics', path: '/trainer/client-progress', icon: TrendingUp },
                { label: 'Review Ratings & Feedback', path: '/trainer/reviews', icon: Star },
                { label: 'Payout History & Invoices', path: '/trainer/earnings', icon: DollarSign },
                { label: 'Professional Certifications', path: '/trainer/verification', icon: Award },
              ].map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className="flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-[#159B65]" />
                      <span>{link.label}</span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-[#4A5B53] opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrainerDashboardPage;
