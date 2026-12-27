import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  Calendar,
  Clock,
  Star,
  XCircle,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { userService } from '../../../services/userService';
import { useNotificationStore } from '../../../store/notificationStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';

interface Trainer {
  _id: string;
  name: string;
  fullName: string;
  email: string;
  title: string;
  specialties: string[];
  bio: string;
  experienceYears: number;
  rating: number | null;
  reviewsCount: number;
}

interface Appointment {
  _id: string;
  trainerName: string;
  trainerId: string;
  sessionType: string;
  sessionLabel: string;
  date: string;
  startTime: string;
  endTime: string;
  timeSlot: string;
  status: string;
  notes: string;
}

interface AvailabilitySlot {
  time: string;
  available: boolean;
  reason?: string;
}

interface SessionOption {
  id: string;
  label: string;
  durationMinutes: number;
}

interface BookingOptions {
  trainerId: string;
  trainerName?: string;
  timezone: string;
  slots: AvailabilitySlot[];
  sessionOptions: SessionOption[];
}

interface TrainerReview {
  author?: string;
  rating?: number;
  comment?: string;
  description?: string;
  createdAt?: string;
  metadata?: {
    rating?: number;
    trainerId?: unknown;
    reviewerName?: string;
    clientName?: string;
    comment?: string;
    trainerReply?: string;
  };
}

type RawTrainerMetadata = {
  title?: string;
  specialties?: unknown;
  bio?: string;
  experienceYears?: unknown;
};

type RawTrainer = {
  _id?: string;
  id?: string;
  name?: string;
  fullName?: string;
  email?: string;
  title?: string;
  metadata?: RawTrainerMetadata;
};

type RawAppointmentMetadata = {
  trainerName?: string;
  startTime?: string;
  timeSlot?: string;
  date?: string;
  appointmentDateString?: string;
  sessionType?: string;
  notes?: string;
};

type RawAppointment = {
  _id?: string;
  id?: string;
  trainerId?: unknown;
  startTime?: string;
  endTime?: string;
  sessionType?: string;
  sessionLabel?: string;
  appointmentDate?: string;
  createdAt?: string;
  status?: string;
  description?: string;
  name?: string;
  title?: string;
  metadata?: RawAppointmentMetadata;
};

type RawReview = {
  trainerId?: unknown;
  author?: string;
  rating?: number;
  comment?: string;
  description?: string;
  createdAt?: string;
  metadata?: {
    rating?: number;
    trainerId?: unknown;
    reviewerName?: string;
    clientName?: string;
    comment?: string;
    trainerReply?: string;
  };
};

const toId = (value: unknown): string => {
  if (!value) return '';
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const id = record._id || record.id;
    return id ? String(id) : '';
  }
  return String(value);
};

const todayISO = () => new Date().toISOString().slice(0, 10);
const tomorrowISO = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

const statusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    active: 'Scheduled',
    pending: 'Pending',
    scheduled: 'Scheduled',
    confirmed: 'Confirmed',
    rescheduled: 'Rescheduled',
    completed: 'Completed',
    cancelled: 'Cancelled',
  };
  return labels[status] || status.charAt(0).toUpperCase() + status.slice(1);
};

const isOpenStatus = (status: string): boolean =>
  ['active', 'pending', 'scheduled', 'confirmed', 'rescheduled'].includes(status);

const errorMessage = (error: unknown, fallback: string): string => {
  if (error && typeof error === 'object') {
    const record = error as Record<string, unknown>;
    const response = record.response;
    if (response && typeof response === 'object') {
      const data = (response as Record<string, unknown>).data;
      if (data && typeof data === 'object') {
        const message = (data as Record<string, unknown>).message;
        if (typeof message === 'string' && message) return message;
      }
    }
    if (typeof record.message === 'string' && record.message) return record.message;
  }
  return fallback;
};

const toDateString = (value: unknown): string => {
  if (!value) return '';
  return new Date(value as string | number).toISOString().slice(0, 10);
};

const buildAppointment = (record: RawAppointment, trainerName: string): Appointment => {
  const start = String(record.startTime || record.metadata?.startTime || record.metadata?.timeSlot || '');
  const end = String(record.endTime || '');
  return {
    _id: String(record._id || record.id || ''),
    trainerName,
    trainerId: toId(record.trainerId),
    sessionType: String(record.sessionType || record.metadata?.sessionType || record.name || record.title || 'session'),
    sessionLabel: String(record.sessionLabel || record.metadata?.sessionType || record.title || record.name || 'Consultation'),
    date: toDateString(record.appointmentDate || record.metadata?.appointmentDateString || record.metadata?.date || record.createdAt),
    startTime: start,
    endTime: end,
    timeSlot: end ? `${start} - ${end}` : start,
    status: String(record.status || 'scheduled'),
    notes: String(record.description || record.metadata?.notes || ''),
  };
};

const fetchTrainerData = () =>
  Promise.all([
    userService.getTrainers(),
    userService.getAppointments({ limit: 100 }),
    userService.getReviews({ limit: 200 }).catch(() => [] as RawReview[]),
  ]);

export const TrainerBookingConsultationPage: React.FC = () => {
  const notify = useNotificationStore((state) => state.addNotification);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [trainerReviews, setTrainerReviews] = useState<Record<string, TrainerReview[]>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState<'trainers' | 'appointments'>('trainers');
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedTrainer, setSelectedTrainer] = useState<Trainer | null>(null);
  const [profileTrainer, setProfileTrainer] = useState<Trainer | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingDate, setBookingDate] = useState(todayISO());
  const [selectedSlot, setSelectedSlot] = useState('');
  const [sessionType, setSessionType] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [sessionOptions, setSessionOptions] = useState<SessionOption[]>([]);
  const [availableSlots, setAvailableSlots] = useState<AvailabilitySlot[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(tomorrowISO());
  const [rescheduleSlot, setRescheduleSlot] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleOptions, setRescheduleOptions] = useState<AvailabilitySlot[]>([]);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [reviewTrainer, setReviewTrainer] = useState<Trainer | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const mapAppointment = useCallback(
    (record: RawAppointment): Appointment =>
      buildAppointment(
        record,
        trainers.find((trainer) => trainer._id === toId(record.trainerId))?.fullName ||
          record.metadata?.trainerName ||
          'Trainer',
      ),
    [trainers],
  );

  const applyTrainerData = (data: Awaited<ReturnType<typeof fetchTrainerData>>) => {
    const [trainerResult, appointmentResult, reviewResult] = data;

    const reviews: RawReview[] = reviewResult || [];
    const byTrainer: Record<string, TrainerReview[]> = {};
    for (const review of reviews) {
      const trainerId = toId(review.trainerId || review.metadata?.trainerId);
      if (!trainerId) continue;
      byTrainer[trainerId] = [...(byTrainer[trainerId] || []), review];
    }
    setTrainerReviews(byTrainer);

    const rawTrainers: RawTrainer[] = trainerResult || [];
    const mappedTrainers: Trainer[] = rawTrainers.map((record) => {
      const trainerId = toId(record._id);
      const ownReviews = byTrainer[trainerId] || [];
      const ratings = ownReviews
        .map((review) => Number(review.rating ?? review.metadata?.rating))
        .filter((rating) => Number.isFinite(rating) && rating > 0);
      const average = ratings.length
        ? Number((ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(1))
        : null;
      const rawSpecialties = record.metadata?.specialties;
      return {
        _id: trainerId,
        name: record.name || record.fullName || 'Certified Trainer',
        fullName: record.fullName || record.name || 'Certified Trainer',
        email: record.email || '',
        title: record.title || record.metadata?.title || 'Certified Fitness Coach',
        specialties: Array.isArray(rawSpecialties) ? rawSpecialties : [],
        bio: record.metadata?.bio || '',
        experienceYears: Number(record.metadata?.experienceYears || 0),
        rating: average,
        reviewsCount: ratings.length,
      };
    });
    setTrainers(mappedTrainers);

    const trainerMap = new Map(mappedTrainers.map((trainer) => [trainer._id, trainer]));
    const rawAppointments: RawAppointment[] = appointmentResult || [];
    setAppointments(
      rawAppointments.map((record) => {
        const trainer = trainerMap.get(toId(record.trainerId));
        return buildAppointment(
          { ...record, metadata: { ...(record.metadata || {}), trainerName: trainer?.fullName } },
          trainer?.fullName || 'Trainer',
        );
      }),
    );
  };

  const loadData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      applyTrainerData(await fetchTrainerData());
    } catch (error) {
      setLoadError(errorMessage(error, 'Trainer and appointment data could not be loaded.'));
      setTrainers([]);
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchTrainerData()
      .then((data) => {
        if (active) applyTrainerData(data);
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(errorMessage(error, 'Trainer and appointment data could not be loaded.'));
        setTrainers([]);
        setAppointments([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadBookingOptions = useCallback(async (trainerId: string, date: string) => {
    setAvailabilityLoading(true);
    setAvailabilityError('');
    try {
      const options: BookingOptions = await userService.getTrainerBookingOptions(trainerId, date);
      setSessionOptions(options.sessionOptions || []);
      setAvailableSlots(options.slots || []);
      setSessionType((current) =>
        (options.sessionOptions || []).some((option) => option.id === current)
          ? current
          : options.sessionOptions?.[0]?.id || '',
      );
      setSelectedSlot((current) =>
        (options.slots || []).some((slot) => slot.time === current && slot.available)
          ? current
          : options.slots?.find((slot) => slot.available)?.time || '',
      );
    } catch (error) {
      setSessionOptions([]);
      setAvailableSlots([]);
      setSelectedSlot('');
      setAvailabilityError(errorMessage(error, 'Live availability could not be loaded.'));
    } finally {
      setAvailabilityLoading(false);
    }
  }, []);

  const handleStartBooking = (trainer: Trainer) => {
    setSelectedTrainer(trainer);
    setProfileTrainer(null);
    setBookingDate(todayISO());
    setBookingNotes('');
    setSelectedSlot('');
    setSessionType('');
    setIsBookingOpen(true);
    void loadBookingOptions(trainer._id, todayISO());
  };

  const handleConfirmBooking = async () => {
    if (!selectedTrainer || !bookingDate || !selectedSlot || !sessionType) return;
    setIsSubmitting(true);
    try {
      const created = await userService.bookAppointment({
        trainerId: selectedTrainer._id,
        sessionType,
        date: bookingDate,
        time: selectedSlot,
        notes: bookingNotes.trim() || undefined,
      });
      setAppointments((previous) => [mapAppointment(created), ...previous]);
      setIsBookingOpen(false);
      setActiveTab('appointments');
      notify({
        type: 'success',
        message: `Session booked with ${selectedTrainer.fullName} on ${bookingDate} at ${selectedSlot}.`,
      });
    } catch (error) {
      notify({ type: 'error', message: errorMessage(error, 'Appointment could not be booked.') });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openReschedule = async (appointment: Appointment) => {
    setRescheduleTarget(appointment);
    setRescheduleDate(appointment.date || tomorrowISO());
    setRescheduleSlot(appointment.startTime || '');
    setRescheduleReason('');
    setRescheduleLoading(true);
    try {
      const options: BookingOptions = await userService.getTrainerBookingOptions(
        appointment.trainerId,
        appointment.date || tomorrowISO(),
      );
      const slots = options.slots || [];
      setRescheduleOptions(
        slots.map((slot) =>
          slot.time === appointment.startTime ? { ...slot, available: true, reason: undefined } : slot,
        ),
      );
    } catch (error) {
      setRescheduleOptions([]);
      notify({ type: 'error', message: errorMessage(error, 'Availability could not be loaded for rescheduling.') });
    } finally {
      setRescheduleLoading(false);
    }
  };

  const changeRescheduleDate = async (date: string) => {
    setRescheduleDate(date);
    if (!rescheduleTarget) return;
    setRescheduleLoading(true);
    try {
      const options: BookingOptions = await userService.getTrainerBookingOptions(rescheduleTarget.trainerId, date);
      const slots = options.slots || [];
      setRescheduleOptions(
        slots.map((slot) =>
          slot.time === rescheduleTarget.startTime ? { ...slot, available: true, reason: undefined } : slot,
        ),
      );
      setRescheduleSlot((current) =>
        slots.some((slot) => slot.time === current && (slot.available || slot.time === rescheduleTarget.startTime))
          ? current
          : '',
      );
    } catch (error) {
      setRescheduleOptions([]);
      notify({ type: 'error', message: errorMessage(error, 'Availability could not be loaded for that date.') });
    } finally {
      setRescheduleLoading(false);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleTarget || !rescheduleDate || !rescheduleSlot) return;
    setIsSubmitting(true);
    try {
      const updated = await userService.rescheduleAppointment(rescheduleTarget._id, {
        date: rescheduleDate,
        time: rescheduleSlot,
        reason: rescheduleReason.trim() || undefined,
      });
      setAppointments((previous) =>
        previous.map((item) => (item._id === rescheduleTarget._id ? mapAppointment(updated) : item)),
      );
      setRescheduleTarget(null);
      notify({ type: 'success', message: `Session moved to ${rescheduleDate} at ${rescheduleSlot}.` });
    } catch (error) {
      notify({ type: 'error', message: errorMessage(error, 'Appointment could not be rescheduled.') });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      const updated = await userService.cancelAppointment(cancelTarget._id);
      setAppointments((previous) =>
        previous.map((item) => (item._id === cancelTarget._id ? mapAppointment(updated) : item)),
      );
      setCancelTarget(null);
      notify({ type: 'success', message: 'Appointment cancelled.' });
    } catch (error) {
      notify({ type: 'error', message: errorMessage(error, 'Appointment could not be cancelled.') });
    } finally {
      setIsCancelling(false);
    }
  };

  const openReviewDialog = (trainer: Trainer) => {
    setProfileTrainer(null);
    setReviewTrainer(trainer);
    setReviewRating(5);
    setReviewComment('');
  };

  const handleSubmitReview = async () => {
    if (!reviewTrainer || !reviewComment.trim()) return;
    setIsSubmittingReview(true);
    try {
      const hasAppointment = appointments.some((appt) => appt.trainerId === reviewTrainer._id);
      await userService.createReview({
        trainerId: reviewTrainer._id,
        trainerName: reviewTrainer.fullName,
        rating: reviewRating,
        comment: reviewComment.trim(),
        sessionVerified: hasAppointment,
      });
      setReviewTrainer(null);
      setReviewComment('');
      notify({ type: 'success', message: `Review published for ${reviewTrainer.fullName}.` });
      await loadData();
    } catch (error) {
      notify({ type: 'error', message: errorMessage(error, 'Your review could not be published.') });
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const filteredTrainers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return trainers;
    return trainers.filter((trainer) =>
      [trainer.fullName, trainer.title, ...trainer.specialties].join(' ').toLowerCase().includes(query),
    );
  }, [trainers, searchTerm]);

  return (
    <div className="space-y-8 mx-auto pb-12 w-full max-w-7xl">
      <div className="rounded-3xl bg-gradient-to-r from-[#DDE7E2] to-[#DDE7E2] p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#159B65]/20 px-3 py-1 text-xs font-semibold text-[#159B65]">
              <Users className="h-3.5 w-3.5" />
              Certified Coaching Faculty
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#26332D]">Trainer Booking &amp; Consultations</h1>
            <p className="mt-1 max-w-xl text-sm text-[#4A5B53]">
              Book live consultations using each trainer&apos;s published schedule. Availability and conflicts are checked by
              the server before a session is saved.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white bg-white/80 px-5 py-3">
            <Sparkles className="h-6 w-6 text-[#159B65]" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#159B65]">Live Availability</p>
              <p className="text-sm font-bold text-[#26332D]">Slots and session types come from the trainer dossier</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-b border-[#DDE7E2] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('trainers')}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition ${
            activeTab === 'trainers'
              ? 'bg-[#159B65] text-white shadow-sm'
              : 'border border-[#DDE7E2] bg-white text-[#26332D] hover:bg-[#F4F8F6]'
          }`}
        >
          <Users className="h-4 w-4" />
          Browse Available Trainers ({trainers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('appointments')}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition ${
            activeTab === 'appointments'
              ? 'bg-[#159B65] text-white shadow-sm'
              : 'border border-[#DDE7E2] bg-white text-[#26332D] hover:bg-[#F4F8F6]'
          }`}
        >
          <Calendar className="h-4 w-4" />
          My Consultation Bookings ({appointments.length})
        </button>
      </div>

      {loadError && (
        <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-[#DDE7E2] bg-white p-6 text-sm text-[#26332D]">
          <XCircle className="h-5 w-5" />
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#EBF7F1] px-3 py-1.5 text-xs font-bold text-[#159B65]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      )}

      {activeTab === 'trainers' && (
        <div className="space-y-5">
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5B53]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search trainers by name, title or specialty"
              className="w-full rounded-xl border border-[#DDE7E2] bg-white py-2.5 pl-10 pr-3 text-xs text-[#26332D] focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            />
          </div>

          {loading ? (
            <div className="rounded-3xl border border-[#DDE7E2] bg-white p-12 text-center">
              <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-[#DDE7E2] border-t-transparent" />
              <p className="text-sm text-[#4A5B53]">Loading approved trainers and your bookings…</p>
            </div>
          ) : filteredTrainers.length === 0 ? (
            <div className="rounded-3xl border border-[#DDE7E2] bg-white p-12 text-center">
              <Users className="mx-auto mb-2 h-8 w-8 text-[#159B65]" />
              <p className="text-sm font-bold text-[#26332D]">No approved trainers found</p>
              <p className="mt-1 text-xs text-[#4A5B53]">
                {searchTerm ? 'Try a different search term.' : 'Approved trainers will appear here once published.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredTrainers.map((trainer) => (
                <div
                  key={trainer._id}
                  className="flex flex-col justify-between rounded-3xl border border-[#DDE7E2] bg-white p-6 shadow-sm transition hover:shadow-md"
                >
                  <div>
                    <div className="mb-4 flex items-start gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#DDE7E2] text-lg font-black text-[#26332D]">
                        {trainer.fullName.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#26332D]">{trainer.fullName}</h3>
                        <p className="text-xs font-semibold text-[#159B65]">{trainer.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1 text-xs text-[#26332D]">
                          <Star className="h-3.5 w-3.5 fill-[#159B65] text-[#159B65]" />
                          <span className="font-bold">{trainer.rating ?? 'New'}</span>
                          <span>({trainer.reviewsCount} verified reviews)</span>
                          {trainer.experienceYears > 0 && <span>• {trainer.experienceYears}y exp</span>}
                        </div>
                      </div>
                    </div>
                    <p className="mb-4 line-clamp-3 text-xs leading-relaxed text-[#4A5B53]">
                      {trainer.bio || 'No biography has been published for this trainer yet.'}
                    </p>
                    <div className="mb-4 flex flex-wrap gap-1.5">
                      {trainer.specialties.map((specialty, index) => (
                        <span
                          key={`${specialty}-${index}`}
                          className="rounded-lg bg-[#F4F8F6] px-2.5 py-0.5 text-[11px] font-medium text-[#26332D]"
                        >
                          {specialty}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[#DDE7E2] pt-4">
                    <button
                      type="button"
                      onClick={() => setProfileTrainer(trainer)}
                      className="rounded-xl px-4 py-2.5 text-xs font-bold text-[#26332D] hover:bg-[#F4F8F6]"
                    >
                      View Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartBooking(trainer)}
                      className="flex-1 rounded-xl bg-[#159B65] py-2.5 text-center text-xs font-bold text-white shadow-sm transition hover:bg-[#159B65]"
                    >
                      Book Session
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="space-y-4 rounded-3xl border border-[#DDE7E2] bg-white p-6 shadow-sm">
          <div className="border-b border-[#DDE7E2] pb-3">
            <h3 className="text-base font-bold text-[#26332D]">Your Consultation Schedule</h3>
            <p className="text-xs text-[#4A5B53]">
              Upcoming sessions and historical records, synchronized with the trainer panel.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DDE7E2] uppercase tracking-wider text-[#26332D]">
                  <th className="pb-3">Coach / Specialist</th>
                  <th className="pb-3">Session Type</th>
                  <th className="pb-3">Date &amp; Time</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Notes</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2] text-[#26332D]">
                {appointments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-[#4A5B53]">
                      {loading ? 'Loading bookings…' : 'You have no consultation bookings yet.'}
                    </td>
                  </tr>
                ) : (
                  appointments.map((appointment) => (
                    <tr key={appointment._id} className="transition hover:bg-[#F4F8F6]">
                      <td className="py-3 font-bold">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF7F1] text-xs font-bold text-[#159B65]">
                            {appointment.trainerName.charAt(0)}
                          </div>
                          {appointment.trainerName}
                        </div>
                      </td>
                      <td className="py-3 font-medium">{appointment.sessionLabel}</td>
                      <td className="py-3 font-semibold">
                        {appointment.date}
                        <span className="ml-1 text-[#4A5B53]">@ {appointment.timeSlot}</span>
                      </td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isOpenStatus(appointment.status)
                              ? 'bg-[#EBF7F1] text-[#159B65]'
                              : appointment.status === 'cancelled'
                                ? 'bg-[#F4F8F6] text-[#26332D]'
                                : 'bg-[#F4F8F6] text-[#26332D]'
                          }`}
                        >
                          {statusLabel(appointment.status)}
                        </span>
                      </td>
                      <td className="max-w-xs truncate py-3 text-[#4A5B53]">{appointment.notes || '—'}</td>
                      <td className="py-3 text-right">
                        {isOpenStatus(appointment.status) ? (
                          <div className="flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => void openReschedule(appointment)}
                              className="text-xs font-bold text-[#159B65] hover:underline"
                            >
                              Reschedule
                            </button>
                            <button
                              type="button"
                              onClick={() => setCancelTarget(appointment)}
                              className="text-xs font-bold text-[#26332D] hover:underline"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : appointment.status === 'completed' ? (
                          <button
                            type="button"
                            onClick={() => {
                              const target = trainers.find((t) => t._id === appointment.trainerId);
                              if (target) openReviewDialog(target);
                            }}
                            className="text-xs font-bold text-[#159B65] hover:underline"
                          >
                            Leave Review
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={isBookingOpen && !!selectedTrainer}
        title="Schedule Consultation"
        description={`Choose a live slot with ${selectedTrainer?.fullName || 'your trainer'}.`}
        icon={null}
        confirmLabel="Confirm Booking"
        loading={isSubmitting}
        disableConfirm={!bookingDate || !selectedSlot || !sessionType || availabilityLoading || !!availabilityError}
        onCancel={() => setIsBookingOpen(false)}
        onConfirm={handleConfirmBooking}
      >
        <div className="space-y-4 text-xs">
          <div>
            <label htmlFor="booking-session-type" className="mb-1 block font-bold text-[#26332D]">
              Session Type
            </label>
            <select
              id="booking-session-type"
              value={sessionType}
              onChange={(event) => setSessionType(event.target.value)}
              className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-4 py-2.5 font-medium focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            >
              {sessionOptions.length === 0 && <option value="">No session options published</option>}
              {sessionOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label} ({option.durationMinutes} min)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="booking-date" className="mb-1 block font-bold text-[#26332D]">
              Date
            </label>
            <input
              id="booking-date"
              type="date"
              required
              min={todayISO()}
              value={bookingDate}
              onChange={(event) => {
                setBookingDate(event.target.value);
                if (selectedTrainer && event.target.value) {
                  void loadBookingOptions(selectedTrainer._id, event.target.value);
                }
              }}
              className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            />
          </div>

          <div>
            <span className="mb-1.5 block font-bold text-[#26332D]">Published Time Slots</span>
            {availabilityLoading ? (
              <p className="text-[#4A5B53]">Checking live availability…</p>
            ) : availabilityError ? (
              <p className="text-[#26332D]">{availabilityError}</p>
            ) : availableSlots.length === 0 ? (
              <p className="text-[#4A5B53]">No slots are published for this date.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {availableSlots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    title={slot.reason}
                    onClick={() => setSelectedSlot(slot.time)}
                    className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                      selectedSlot === slot.time
                        ? 'border-[#159B65] bg-[#159B65] text-white'
                        : 'border-[#DDE7E2] bg-[#F4F8F6] text-[#26332D] hover:bg-[#EBF7F1]'
                    }`}
                  >
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {slot.time}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="booking-notes" className="mb-1 block font-bold text-[#26332D]">
              Notes for the Trainer (Optional)
            </label>
            <textarea
              id="booking-notes"
              rows={3}
              value={bookingNotes}
              onChange={(event) => setBookingNotes(event.target.value)}
              placeholder="Share goals, injuries, or specific questions…"
              className="w-full resize-none rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            />
          </div>
          <div className="rounded-2xl bg-[#EBF7F1] p-4 text-[#26332D]">
            The booking is saved to your schedule and the trainer&apos;s panel. No payment is collected here.
          </div>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={!!profileTrainer}
        title="Trainer Credentials &amp; Bio"
        icon={null}
        confirmLabel="Book Session Now"
        onCancel={() => setProfileTrainer(null)}
        onConfirm={() => {
          if (profileTrainer) handleStartBooking(profileTrainer);
        }}
      >
        {profileTrainer && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#DDE7E2] text-xl font-black text-[#26332D]">
                {profileTrainer.fullName.charAt(0)}
              </div>
              <div>
                <h4 className="text-base font-bold text-[#26332D]">{profileTrainer.fullName}</h4>
                <p className="font-semibold text-[#159B65]">{profileTrainer.title}</p>
                <p className="mt-0.5 text-[#4A5B53]">
                  {profileTrainer.experienceYears > 0
                    ? `${profileTrainer.experienceYears} years of professional experience`
                    : 'Approved fitness professional'}
                </p>
              </div>
            </div>
            <div>
              <h5 className="mb-1 font-bold text-[#26332D]">Coaching Method</h5>
              <p className="leading-relaxed text-[#4A5B53]">
                {profileTrainer.bio || 'No biography has been published for this trainer yet.'}
              </p>
            </div>
            <div>
              <h5 className="mb-2 font-bold text-[#26332D]">Core Competencies</h5>
              <div className="flex flex-wrap gap-2">
                {profileTrainer.specialties.length === 0 ? (
                  <span className="text-[#4A5B53]">No specialties published.</span>
                ) : (
                  profileTrainer.specialties.map((specialty, index) => (
                    <span
                      key={`${specialty}-${index}`}
                      className="rounded-lg bg-[#EBF7F1] px-3 py-1 font-semibold text-[#159B65]"
                    >
                      {specialty}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div className="rounded-2xl border border-[#DDE7E2] bg-[#F4F8F6] p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h5 className="font-bold text-[#26332D]">Verified Client Reviews</h5>
                <button
                  type="button"
                  onClick={() => openReviewDialog(profileTrainer)}
                  className="text-xs font-bold text-[#159B65] hover:underline"
                >
                  Write a Review
                </button>
              </div>
              {(trainerReviews[profileTrainer._id] || []).length === 0 ? (
                <p className="text-[#4A5B53]">No verified reviews have been published yet.</p>
              ) : (
                <div className="space-y-2">
                  {trainerReviews[profileTrainer._id].slice(0, 5).map((review, index) => (
                    <div key={`${review.createdAt || 'review'}-${index}`} className="rounded-xl border border-[#DDE7E2] bg-white p-2.5">
                      <div className="flex items-center justify-between font-bold text-[#26332D]">
                        <span>{review.author || review.metadata?.reviewerName || review.metadata?.clientName || 'Verified client'}</span>
                        <span className="flex items-center gap-1 text-[#159B65]">
                          <Star className="h-3.5 w-3.5 fill-[#159B65]" aria-hidden="true" />
                          {Number(review.rating ?? review.metadata?.rating ?? 0).toFixed(1)}
                        </span>
                      </div>
                      <p className="mt-1 text-[#4A5B53]">{review.comment || review.metadata?.comment || review.description || ''}</p>
                      {review.metadata?.trainerReply && (
                        <p className="mt-1.5 rounded-lg bg-[#EBF7F1] px-2.5 py-1.5 text-[11px] text-[#26332D]">
                          <strong className="text-[#159B65]">Coach reply:</strong> {review.metadata.trainerReply}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={!!rescheduleTarget}
        title="Reschedule Session"
        description={`Choose a new time with ${rescheduleTarget?.trainerName || 'your trainer'}.`}
        icon={null}
        confirmLabel="Save New Time"
        loading={isSubmitting}
        disableConfirm={!rescheduleDate || !rescheduleSlot || rescheduleLoading}
        onCancel={() => setRescheduleTarget(null)}
        onConfirm={handleConfirmReschedule}
      >
        <div className="space-y-4 text-xs">
          <div>
            <label htmlFor="reschedule-date" className="mb-1 block font-bold text-[#26332D]">
              New Date
            </label>
            <input
              id="reschedule-date"
              type="date"
              value={rescheduleDate}
              onChange={(event) => void changeRescheduleDate(event.target.value)}
              className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            />
          </div>
          <div>
            <label htmlFor="reschedule-slot" className="mb-1 block font-bold text-[#26332D]">
              New Time Slot
            </label>
            <select
              id="reschedule-slot"
              value={rescheduleSlot}
              onChange={(event) => setRescheduleSlot(event.target.value)}
              className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            >
              <option value="">Select a time</option>
              {rescheduleOptions.map((slot) => (
                <option key={slot.time} value={slot.time} disabled={!slot.available}>
                  {slot.time}
                  {slot.reason ? ` — ${slot.reason}` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="reschedule-reason" className="mb-1 block font-bold text-[#26332D]">
              Reason (Optional)
            </label>
            <input
              id="reschedule-reason"
              type="text"
              value={rescheduleReason}
              onChange={(event) => setRescheduleReason(event.target.value)}
              placeholder="Why are you moving this session?"
              className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            />
          </div>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel this appointment?"
        description={`${cancelTarget?.sessionLabel || 'This session'} on ${cancelTarget?.date || ''} at ${cancelTarget?.timeSlot || ''} will be cancelled and the trainer will be notified.`}
        tone="danger"
        confirmLabel="Cancel Appointment"
        loading={isCancelling}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
      />

      <ConfirmDialog
        open={!!reviewTrainer}
        title={`Review ${reviewTrainer?.fullName || 'Trainer'}`}
        description="Share feedback on your coaching experience. Verified clients help other athletes choose the right coach."
        icon={null}
        confirmLabel="Publish Review"
        loading={isSubmittingReview}
        disableConfirm={!reviewComment.trim()}
        onCancel={() => setReviewTrainer(null)}
        onConfirm={handleSubmitReview}
      >
        <div className="space-y-4 text-xs">
          <div>
            <span className="mb-1.5 block font-bold text-[#26332D]">Star Rating</span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setReviewRating(value)}
                  className={`flex items-center gap-1 rounded-xl border px-3 py-1.5 font-bold transition ${
                    reviewRating === value
                      ? 'border-[#159B65] bg-[#159B65] text-white'
                      : 'border-[#DDE7E2] bg-[#F4F8F6] text-[#26332D] hover:bg-[#EBF7F1]'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${reviewRating === value ? 'fill-white' : 'fill-[#159B65] text-[#159B65]'}`} />
                  {value}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="trainer-review-comment" className="mb-1 block font-bold text-[#26332D]">
              Your Review
            </label>
            <textarea
              id="trainer-review-comment"
              rows={3}
              value={reviewComment}
              onChange={(event) => setReviewComment(event.target.value)}
              placeholder="Describe your training progress, communication, and session quality..."
              className="w-full resize-none rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#159B65]"
            />
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
};

export default TrainerBookingConsultationPage;
