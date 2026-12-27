import mongoose from 'mongoose';
import { AppointmentsModel } from '../models/appointments.model';
import { IAppointments, TrainerAvailability, TrainerSessionOption } from '../types/appointments.types';
import { AppError } from '../../../shared/errors/AppError';
import { UsersModel } from '../../users/models/users.model';
import { TrainersModel } from '../../trainers/models/trainers.model';

const ACTIVE_STATUSES = ['active', 'pending', 'scheduled', 'confirmed', 'rescheduled'];
const LEGACY_STATUSES = ['active', 'pending', 'scheduled', 'confirmed', 'completed', 'rescheduled', 'cancelled'];

function assertValidId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
}

const DEFAULT_AVAILABILITY = {
  timezone: 'UTC',
  days: [1, 2, 3, 4, 5],
  slots: ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'],
};

const DAY_NAMES: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

function normalizeAvailabilityDays(days: unknown): number[] {
  if (!Array.isArray(days)) return [];
  const normalized = days
    .map((value) => {
      if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6) {
        return value;
      }
      if (typeof value === 'string') {
        const key = value.trim().toLowerCase();
        if (key in DAY_NAMES) return DAY_NAMES[key];
        if (/^\d+$/.test(key)) {
          const numeric = Number(key);
          if (numeric >= 0 && numeric <= 6) return numeric;
        }
      }
      return -1;
    })
    .filter((value) => value >= 0);
  return Array.from(new Set(normalized));
}

const DEFAULT_SESSION_OPTIONS: TrainerSessionOption[] = [
  { id: 'consultation', label: 'Fitness Consultation', durationMinutes: 30 },
  { id: 'assessment', label: 'Fitness Assessment', durationMinutes: 45 },
  { id: 'training', label: 'Personal Training Session', durationMinutes: 60 },
];

interface BookingOptionResult {
  trainerId: string;
  trainerName?: string;
  availability: { timezone: string; days: number[]; slots: string[] };
  sessionOptions: TrainerSessionOption[];
}

function parseDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

function dayOfWeek(date: string): number {
  return parseDate(date).getUTCDay();
}

function minutesFromTime(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function formatTime(totalMinutes: number): string {
  const normalized = totalMinutes % (24 * 60);
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function isPastDate(date: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return date < today;
}

export class AppointmentsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return AppointmentsModel.find(query)
      .sort({ appointmentDate: 1, startTime: 1, createdAt: -1, _id: -1 })
      .skip(options.skip || 0)
      .limit(options.limit || 20)
      .exec();
  }

  async findById(id: string) {
    assertValidId(id, 'appointment identifier');
    const item = await AppointmentsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Appointments record not found', 404);
    }
    return item;
  }

  async getTrainerBookingOptions(trainerId: string): Promise<BookingOptionResult> {
    const trainerUser = await UsersModel.findOne({
      _id: trainerId,
      role: 'trainer',
    })
      .select('name trainerStatus status')
      .exec();
    if (!trainerUser || trainerUser.trainerStatus !== 'approved') {
      throw new AppError('Trainer is not available for booking', 404);
    }

    const dossier = await TrainersModel.findOne({
      $or: [{ trainerId }, { userId: trainerId }],
    })
      .select('metadata name')
      .sort({ createdAt: -1 })
      .exec();
    const storedAvailability = dossier?.metadata?.availability as Partial<TrainerAvailability> | undefined;
    const storedOptions = dossier?.metadata?.sessionOptions as TrainerSessionOption[] | undefined;
    const storedDays = normalizeAvailabilityDays(storedAvailability?.days);

    return {
      trainerId,
      trainerName: trainerUser.name || dossier?.name || undefined,
      availability: {
        timezone: storedAvailability?.timezone || DEFAULT_AVAILABILITY.timezone,
        days: storedDays.length ? storedDays : DEFAULT_AVAILABILITY.days,
        slots: Array.isArray(storedAvailability?.slots) && storedAvailability.slots.length
          ? storedAvailability.slots
          : DEFAULT_AVAILABILITY.slots,
      },
      sessionOptions: Array.isArray(storedOptions) && storedOptions.length
        ? storedOptions
        : DEFAULT_SESSION_OPTIONS,
    };
  }

  async getAvailability(trainerId: string, date: string) {
    const options = await this.getTrainerBookingOptions(trainerId);
    const dayAllowed = options.availability.days.includes(dayOfWeek(date));
    const past = isPastDate(date);

    const bookings = await AppointmentsModel.find({
      trainerId,
      appointmentDate: parseDate(date),
      status: { $in: ACTIVE_STATUSES },
    })
      .select('startTime durationMinutes')
      .exec();

    const occupied = new Set<string>();
    for (const booking of bookings) {
      if (!booking.startTime) continue;
      const start = minutesFromTime(booking.startTime);
      const end = start + (booking.durationMinutes || 30);
      for (const slot of options.availability.slots) {
        const slotStart = minutesFromTime(slot);
        if (slotStart < end && slotStart + 30 > start) occupied.add(slot);
      }
    }

    return {
      trainerId,
      trainerName: options.trainerName,
      date,
      timezone: options.availability.timezone,
      sessionOptions: options.sessionOptions,
      slots: options.availability.slots.map((time) => {
        let available = dayAllowed && !past && !occupied.has(time);
        let reason: string | undefined;
        if (past) reason = 'Date is in the past';
        else if (!dayAllowed) reason = 'Trainer is unavailable on this day';
        else if (occupied.has(time)) reason = 'Already booked';
        return { time, available, reason };
      }),
    };
  }

  async updateAvailability(
    trainerId: string,
    update: Partial<TrainerAvailability> & { sessionOptions?: TrainerSessionOption[] }
  ) {
    const trainerUser = await UsersModel.findOne({ _id: trainerId, role: 'trainer' })
      .select('name')
      .exec();
    if (!trainerUser) {
      throw new AppError('Trainer account not found', 404);
    }

    let dossier = await TrainersModel.findOne({ $or: [{ trainerId }, { userId: trainerId }] })
      .sort({ createdAt: -1 })
      .exec();
    if (!dossier) {
      dossier = await TrainersModel.create({
        userId: trainerId,
        trainerId,
        name: trainerUser.name,
        status: 'active',
        metadata: {},
      });
    }

    const metadata: Record<string, any> = { ...(dossier.metadata || {}) };
    if (update.timezone || update.days || update.slots) {
      const current = await this.getTrainerBookingOptions(trainerId);
      metadata.availability = {
        timezone: update.timezone || current.availability.timezone,
        days: update.days ? normalizeAvailabilityDays(update.days) : current.availability.days,
        slots: update.slots || current.availability.slots,
      };
    }
    if (update.sessionOptions) metadata.sessionOptions = update.sessionOptions;
    dossier.metadata = metadata;
    await dossier.save();

    return this.getTrainerBookingOptions(trainerId);
  }

  private async assertSlotAvailable(
    trainerId: string,
    date: string,
    time: string,
    durationMinutes: number,
    excludeId?: string
  ): Promise<BookingOptionResult> {
    const options = await this.getTrainerBookingOptions(trainerId);
    if (!options.availability.slots.includes(time)) {
      throw new AppError('Selected time is not part of this trainer availability', 400);
    }
    if (!options.availability.days.includes(dayOfWeek(date))) {
      throw new AppError('Trainer is unavailable on this day', 409);
    }
    if (isPastDate(date)) {
      throw new AppError('Cannot book a past date', 400);
    }

    const bookings = await AppointmentsModel.find({
      trainerId,
      appointmentDate: parseDate(date),
      status: { $in: ACTIVE_STATUSES },
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
      .select('startTime durationMinutes')
      .exec();

    const requestedStart = minutesFromTime(time);
    const requestedEnd = requestedStart + durationMinutes;
    const conflicts = bookings.some((booking) => {
      if (!booking.startTime) return false;
      const start = minutesFromTime(booking.startTime);
      const end = start + (booking.durationMinutes || 30);
      return requestedStart < end && requestedEnd > start;
    });
    if (conflicts) {
      throw new AppError('This time slot is already booked. Choose another time.', 409);
    }
    return options;
  }

  async book(data: {
    userId: string;
    trainerId: string;
    sessionType: string;
    date: string;
    time: string;
    durationMinutes?: number;
    notes?: string;
  }) {
    const options = await this.getTrainerBookingOptions(data.trainerId);
    const session = options.sessionOptions.find((item) => item.id === data.sessionType);
    if (!session) {
      throw new AppError('Unknown session type for this trainer', 400);
    }
    const durationMinutes = data.durationMinutes || session.durationMinutes;
    await this.assertSlotAvailable(data.trainerId, data.date, data.time, durationMinutes);

    const endTime = formatTime(minutesFromTime(data.time) + durationMinutes);
    const label = `${session.label} with ${options.trainerName || 'trainer'}`;
    return AppointmentsModel.create({
      userId: data.userId,
      trainerId: data.trainerId,
      status: 'scheduled',
      name: label,
      title: session.label,
      description: data.notes,
      sessionType: session.id,
      sessionLabel: session.label,
      appointmentDate: parseDate(data.date),
      startTime: data.time,
      endTime,
      durationMinutes,
      timezone: options.availability.timezone,
      rescheduleHistory: [],
      metadata: {
        bookingSource: 'user_panel',
        appointmentDateString: data.date,
        startTime: data.time,
        sessionOptions: options.sessionOptions,
      },
    });
  }

  async reschedule(
    id: string,
    data: { date: string; time: string; reason?: string; changedBy?: string }
  ) {
    const item = await this.findById(id);
    if (item.status === 'cancelled' || item.status === 'completed') {
      throw new AppError('Only scheduled appointments can be rescheduled', 409);
    }
    const trainerId = item.trainerId?.toString();
    if (!trainerId) {
      throw new AppError('Appointment has no assigned trainer', 409);
    }
    const durationMinutes = item.durationMinutes || 30;
    await this.assertSlotAvailable(trainerId, data.date, data.time, durationMinutes, id);

    const previous = {
      fromDate: item.appointmentDate,
      fromTime: item.startTime,
      toDate: parseDate(data.date),
      toTime: data.time,
      changedBy: data.changedBy,
      changedAt: new Date(),
      reason: data.reason,
    };
    const updated = await AppointmentsModel.findByIdAndUpdate(
      id,
      {
        $set: {
          appointmentDate: parseDate(data.date),
          startTime: data.time,
          endTime: formatTime(minutesFromTime(data.time) + durationMinutes),
          status: 'rescheduled',
          'metadata.appointmentDateString': data.date,
          'metadata.startTime': data.time,
        },
        $push: { rescheduleHistory: previous },
      },
      { returnDocument: 'after' }
    ).exec();
    if (!updated) {
      throw new AppError('Appointments record not found to reschedule', 404);
    }
    return updated;
  }

  async cancel(id: string, data: { reason?: string; changedBy?: string }) {
    const item = await this.findById(id);
    if (item.status === 'cancelled' || item.status === 'completed') {
      throw new AppError('This appointment is already closed', 409);
    }
    return AppointmentsModel.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'cancelled',
          cancellationReason: data.reason,
          'metadata.cancelledAt': new Date(),
          'metadata.cancelledBy': data.changedBy,
        },
      },
      { returnDocument: 'after' }
    ).exec();
  }

  async create(data: Partial<IAppointments>) {
    return AppointmentsModel.create(data);
  }

  async update(id: string, data: Partial<IAppointments>) {
    const item = await AppointmentsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Appointments record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await AppointmentsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Appointments record not found to delete', 404);
    }
    return item;
  }
}

export const appointmentsService = new AppointmentsService();
