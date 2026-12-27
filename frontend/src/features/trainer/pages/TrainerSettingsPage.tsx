import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { trainerService } from '../../../services/trainerService';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  Calendar,
  Clock,
  Bell,
  Lock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Save,
  RefreshCw,
  Users,
  Check,
} from 'lucide-react';

export const TrainerSettingsPage: React.FC = () => {
  const { user } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Tab State
  const [activeTab, setActiveTab] = useState<'availability' | 'notifications' | 'security'>('availability');

  // Availability Settings
  const allDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const [selectedDays, setSelectedDays] = useState<string[]>(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
  const [startTime, setStartTime] = useState('08:00 AM');
  const [endTime, setEndTime] = useState('06:00 PM');
  const [sessionDuration, setSessionDuration] = useState<number>(60);
  const [bufferTime, setBufferTime] = useState<number>(15);
  const [autoConfirmBookings, setAutoConfirmBookings] = useState(true);
  const [maxClientsCapacity, setMaxClientsCapacity] = useState<number>(15);
  const [cancellationPolicyHours, setCancellationPolicyHours] = useState<number>(24);

  // Notification Preferences
  const [notifyNewBooking, setNotifyNewBooking] = useState(true);
  const [notifyClientMessage, setNotifyClientMessage] = useState(true);
  const [notifyDailyDigest, setNotifyDailyDigest] = useState(true);
  const [notifyMarketing, setNotifyMarketing] = useState(false);

  // Password Change
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [trainerDocId, setTrainerDocId] = useState<string | undefined>(undefined);
  const [existingMetadata, setExistingMetadata] = useState<Record<string, unknown>>({});
  const trainerId = user?.id || user?._id || '';

  useEffect(() => {
    let cancelled = false;

    trainerService
      .getTrainerRecord(trainerId)
      .then((trainerRecord) => {
        if (cancelled || !trainerRecord) return;
        setTrainerDocId(trainerRecord._id);
        const meta = trainerRecord.metadata || {};
        setExistingMetadata(meta);
        if (meta.availability) {
          if (meta.availability.days) setSelectedDays(meta.availability.days);
          if (meta.availability.startTime) setStartTime(meta.availability.startTime);
          if (meta.availability.endTime) setEndTime(meta.availability.endTime);
          if (meta.availability.sessionDurationMin) setSessionDuration(meta.availability.sessionDurationMin);
          if (meta.availability.bufferTimeMin !== undefined) setBufferTime(meta.availability.bufferTimeMin);
          if (meta.availability.autoConfirm !== undefined) setAutoConfirmBookings(meta.availability.autoConfirm);
          if (meta.availability.maxClients !== undefined) setMaxClientsCapacity(meta.availability.maxClients);
          if (meta.availability.cancellationHours !== undefined) setCancellationPolicyHours(meta.availability.cancellationHours);
        }
        if (meta.notifications) {
          if (meta.notifications.newBooking !== undefined) setNotifyNewBooking(meta.notifications.newBooking);
          if (meta.notifications.clientMessage !== undefined) setNotifyClientMessage(meta.notifications.clientMessage);
          if (meta.notifications.dailyDigest !== undefined) setNotifyDailyDigest(meta.notifications.dailyDigest);
          if (meta.notifications.marketing !== undefined) setNotifyMarketing(meta.notifications.marketing);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setToast({ type: 'error', message: 'Failed to load trainer configuration settings.' });
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [trainerId]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const toggleDay = (day: string) => {
    if (selectedDays.includes(day)) {
      if (selectedDays.length === 1) {
        setToast({ type: 'error', message: 'At least one working day must remain selected.' });
        return;
      }
      setSelectedDays(selectedDays.filter((d) => d !== day));
    } else {
      setSelectedDays([...selectedDays, day]);
    }
  };

  // Save Availability & Notifications Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const payload = {
        name: user?.fullName || user?.name || 'Trainer',
        title: user?.title || 'Certified Trainer',
        userId: trainerId,
        trainerId,
        status: 'active',
        metadata: {
          ...existingMetadata,
          availability: {
            ...((existingMetadata.availability as Record<string, unknown>) || {}),
            days: selectedDays,
            startTime,
            endTime,
            sessionDurationMin: sessionDuration,
            bufferTimeMin: bufferTime,
            autoConfirm: autoConfirmBookings,
            maxClients: maxClientsCapacity,
            cancellationHours: cancellationPolicyHours,
          },
          notifications: {
            newBooking: notifyNewBooking,
            clientMessage: notifyClientMessage,
            dailyDigest: notifyDailyDigest,
            marketing: notifyMarketing,
          },
          updatedAt: new Date().toISOString(),
        },
      };

      const res = await trainerService.saveTrainerRecord(payload, trainerDocId);
      if (res && res._id) {
        setTrainerDocId(res._id);
        if (res.metadata) setExistingMetadata(res.metadata);
      }
      setToast({ type: 'success', message: 'Trainer availability and preferences saved successfully!' });
    } catch {
      setToast({ type: 'error', message: 'Failed to save settings. Please retry.' });
    } finally {
      setSavingSettings(false);
    }
  };

  // Password Change Handler
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(newPassword)) {
      setPasswordError('Password must contain at least one uppercase letter, one lowercase letter, and one number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      await trainerService.changePassword(trainerId, {
        oldPassword,
        newPassword,
      });

      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setToast({ type: 'success', message: 'Security password changed successfully!' });
    } catch (err) {
      const msg = getErrorMessage(err, 'Password update failed. Verify your current password.');
      setPasswordError(msg);
      setToast({ type: 'error', message: msg });
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center space-y-3">
        <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto" />
        <p className="text-xs font-semibold text-[#4A5B53]">Loading configuration settings...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl border text-sm font-semibold transition-all ${
            toast.type === 'success'
              ? 'bg-[#159B65] text-white border-[#DDE7E2]'
              : 'bg-[#26332D] text-white border-[#DDE7E2]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]">
              Settings & Scheduling
            </span>
            <span className="text-xs text-[#4A5B53]">Control calendar and booking engine rules</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] tracking-tight">
            Trainer Settings
          </h1>
          <p className="text-sm text-[#4A5B53] mt-1 max-w-2xl">
            Configure consultation availability, working hours, auto-confirmation policies, notification channels, and account security credentials.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2] self-start md:self-center">
          <button
            onClick={() => setActiveTab('availability')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              activeTab === 'availability'
                ? 'bg-white text-[#159B65] shadow-xs'
                : 'text-[#4A5B53] hover:text-[#26332D]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Availability</span>
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              activeTab === 'notifications'
                ? 'bg-white text-[#159B65] shadow-xs'
                : 'text-[#4A5B53] hover:text-[#26332D]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Notifications</span>
          </button>
          <button
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              activeTab === 'security'
                ? 'bg-white text-[#159B65] shadow-xs'
                : 'text-[#4A5B53] hover:text-[#26332D]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Security</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Availability & Scheduling Settings */}
      {activeTab === 'availability' && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Working Days */}
            <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
              <h3 className="text-base font-bold text-[#26332D] pb-3 border-b border-[#DDE7E2] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#159B65]" /> Weekly Consultation Days
              </h3>
              <p className="text-xs text-[#4A5B53]">
                Select the days on which clients can book live 1-on-1 consultations or video assessments with you.
              </p>

              <div className="space-y-2 pt-2">
                {allDays.map((day) => {
                  const isSelected = selectedDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs font-bold transition-all ${
                        isSelected
                          ? 'bg-[#EBF7F1]/70 border-[#DDE7E2] text-[#159B65]'
                          : 'bg-[#F4F8F6] border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6]'
                      }`}
                    >
                      <span>{day}</span>
                      <div
                        className={`w-5 h-5 rounded-lg flex items-center justify-center transition-colors ${
                          isSelected ? 'bg-[#159B65] text-white' : 'border border-[#DDE7E2] bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Daily Hours & Session Rules */}
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm space-y-6">
              <h3 className="text-base font-bold text-[#26332D] pb-3 border-b border-[#DDE7E2] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#159B65]" /> Working Hours & Session Rules
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">
                    Earliest Session Start Time
                  </label>
                  <select
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-bold text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  >
                    <option value="06:00 AM">06:00 AM</option>
                    <option value="07:00 AM">07:00 AM</option>
                    <option value="08:00 AM">08:00 AM</option>
                    <option value="09:00 AM">09:00 AM</option>
                    <option value="10:00 AM">10:00 AM</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">
                    Latest Session End Time
                  </label>
                  <select
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-bold text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  >
                    <option value="04:00 PM">04:00 PM</option>
                    <option value="05:00 PM">05:00 PM</option>
                    <option value="06:00 PM">06:00 PM</option>
                    <option value="07:00 PM">07:00 PM</option>
                    <option value="08:00 PM">08:00 PM</option>
                    <option value="09:00 PM">09:00 PM</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">
                    Default Consultation Duration
                  </label>
                  <select
                    value={sessionDuration}
                    onChange={(e) => setSessionDuration(parseInt(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-bold text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  >
                    <option value={30}>30 Minutes</option>
                    <option value={45}>45 Minutes</option>
                    <option value={60}>60 Minutes (Standard)</option>
                    <option value={90}>90 Minutes (Comprehensive)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">
                    Buffer Gap Between Appointments
                  </label>
                  <select
                    value={bufferTime}
                    onChange={(e) => setBufferTime(parseInt(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-bold text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  >
                    <option value={0}>No Buffer</option>
                    <option value={10}>10 Minutes</option>
                    <option value={15}>15 Minutes (Recommended)</option>
                    <option value={30}>30 Minutes</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">
                    Client Roster Limit (Active Capacity)
                  </label>
                  <div className="relative">
                    <Users className="w-4 h-4 text-[#4A5B53] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={maxClientsCapacity}
                      onChange={(e) => setMaxClientsCapacity(parseInt(e.target.value) || 1)}
                      className="w-full pl-9 pr-4 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-bold text-[#26332D] focus:outline-none focus:border-[#159B65]"
                    />
                  </div>
                  <p className="text-[11px] text-[#4A5B53] mt-1">
                    Once reached, booking page indicates coach roster is full.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1">
                    Cancellation Policy Notice (Hours)
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-[#4A5B53] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min="1"
                      max="72"
                      value={cancellationPolicyHours}
                      onChange={(e) => setCancellationPolicyHours(parseInt(e.target.value) || 24)}
                      className="w-full pl-9 pr-4 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-bold text-[#26332D] focus:outline-none focus:border-[#159B65]"
                    />
                  </div>
                  <p className="text-[11px] text-[#4A5B53] mt-1">
                    Cancellations inside this window forfeit the session fee.
                  </p>
                </div>
              </div>

              {/* Toggle switch for auto confirm */}
              <div className="p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-[#26332D]">Auto-Confirm Paid Consultations</h4>
                  <p className="text-[11px] text-[#4A5B53] mt-0.5">
                    Automatically confirm appointments immediately when a verified client completes payment.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoConfirmBookings(!autoConfirmBookings)}
                  className={`w-12 h-6.5 rounded-full p-1 transition-colors ${
                    autoConfirmBookings ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                  }`}
                >
                  <div
                    className={`w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                      autoConfirmBookings ? 'translate-x-5.5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Save Bar */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
            <span className="text-xs text-[#4A5B53]">
              Updated availability schedule synchronizes in real time with client booking calendars.
            </span>
            <button
              type="submit"
              disabled={savingSettings}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-all shadow-md shadow-[#159B65]/20 disabled:opacity-50"
            >
              {savingSettings ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{savingSettings ? 'Saving...' : 'Save Availability Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Notification Preferences */}
      {activeTab === 'notifications' && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm max-w-3xl space-y-6">
            <h3 className="text-base font-bold text-[#26332D] pb-3 border-b border-[#DDE7E2] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#159B65]" /> Trainer Alerts & Email Preferences
            </h3>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-[#26332D]">New Appointment Booking Alerts</h4>
                  <p className="text-[11px] text-[#4A5B53] mt-0.5">
                    Receive immediate email and notification alerts whenever a client books or reschedules a session.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifyNewBooking(!notifyNewBooking)}
                  className={`w-12 h-6.5 rounded-full p-1 transition-colors ${
                    notifyNewBooking ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                  }`}
                >
                  <div
                    className={`w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                      notifyNewBooking ? 'translate-x-5.5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-[#26332D]">Client Direct Message Notifications</h4>
                  <p className="text-[11px] text-[#4A5B53] mt-0.5">
                    Get alerted when an assigned client sends a coaching query or form check video link.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifyClientMessage(!notifyClientMessage)}
                  className={`w-12 h-6.5 rounded-full p-1 transition-colors ${
                    notifyClientMessage ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                  }`}
                >
                  <div
                    className={`w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                      notifyClientMessage ? 'translate-x-5.5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-[#26332D]">Daily Schedule & Agenda Digest</h4>
                  <p className="text-[11px] text-[#4A5B53] mt-0.5">
                    Receive a morning email briefing with all upcoming appointments and client check-in milestones.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifyDailyDigest(!notifyDailyDigest)}
                  className={`w-12 h-6.5 rounded-full p-1 transition-colors ${
                    notifyDailyDigest ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                  }`}
                >
                  <div
                    className={`w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                      notifyDailyDigest ? 'translate-x-5.5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-[#26332D]">Platform Updates & Coach Community</h4>
                  <p className="text-[11px] text-[#4A5B53] mt-0.5">
                    Receive occasional product feature updates, coaching webinars, and platform revenue bonuses.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifyMarketing(!notifyMarketing)}
                  className={`w-12 h-6.5 rounded-full p-1 transition-colors ${
                    notifyMarketing ? 'bg-[#159B65]' : 'bg-[#F4F8F6]'
                  }`}
                >
                  <div
                    className={`w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                      notifyMarketing ? 'translate-x-5.5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[#DDE7E2] flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-all shadow-md shadow-[#159B65]/20 disabled:opacity-50"
              >
                {savingSettings ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{savingSettings ? 'Saving...' : 'Save Notification Preferences'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tab 3: Security & Password Change */}
      {activeTab === 'security' && (
        <form onSubmit={handleChangePassword} className="space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm max-w-xl space-y-6">
            <h3 className="text-base font-bold text-[#26332D] pb-3 border-b border-[#DDE7E2] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#159B65]" /> Update Account Password
            </h3>

            {passwordError && (
              <div className="p-3.5 rounded-xl bg-[#EBF7F1] border border-[#DDE7E2] text-xs font-semibold text-[#26332D] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                  placeholder="Enter current password"
                  className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  placeholder="At least 8 chars, 1 uppercase, 1 lowercase, 1 number"
                  className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-[11px] text-[#4A5B53] space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[#26332D]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#159B65]" /> Password Security Requirements:
              </div>
              <p>â€¢ Minimum 8 characters in length</p>
              <p>â€¢ At least one uppercase letter (A-Z) and one lowercase letter (a-z)</p>
              <p>â€¢ At least one numeric digit (0-9)</p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={changingPassword}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-all shadow-md shadow-[#159B65]/20 disabled:opacity-50"
              >
                {changingPassword ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{changingPassword ? 'Updating Password...' : 'Change Password'}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default TrainerSettingsPage;
