export interface AppointmentRescheduleEntry {
  fromDate?: Date;
  fromTime?: string;
  toDate: Date;
  toTime: string;
  changedBy?: string;
  changedAt?: Date;
  reason?: string;
}

export interface TrainerSessionOption {
  id: string;
  label: string;
  durationMinutes: number;
  description?: string;
}

export interface TrainerAvailability {
  timezone?: string;
  days?: number[];
  slots?: string[];
}

export interface IAppointments {
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  userId?: string;
  trainerId?: string;
  adminId?: string;
  status?: string;
  sessionType?: string;
  sessionLabel?: string;
  appointmentDate?: Date;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  timezone?: string;
  cancellationReason?: string;
  rescheduleHistory?: AppointmentRescheduleEntry[];
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}
