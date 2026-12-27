import mongoose, { Schema, Document } from 'mongoose';
import { IAppointments } from '../types/appointments.types';

export interface AppointmentsDocument extends IAppointments, Document {}

const RescheduleEntrySchema = new Schema(
  {
    fromDate: { type: Date },
    fromTime: { type: String, trim: true },
    toDate: { type: Date, required: true },
    toTime: { type: String, trim: true, required: true },
    changedBy: { type: String, trim: true },
    changedAt: { type: Date, default: Date.now },
    reason: { type: String, trim: true },
  },
  { _id: true }
);

const AppointmentsSchema = new Schema<AppointmentsDocument>(
  {
    name: { type: String, trim: true },
    title: { type: String, trim: true },
    description: { type: String },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    trainerId: { type: Schema.Types.ObjectId, ref: 'Trainer', index: true },
    adminId: { type: Schema.Types.ObjectId, ref: 'Admin' },
    status: { type: String, default: 'active', index: true },
    sessionType: { type: String, trim: true, index: true },
    sessionLabel: { type: String, trim: true },
    appointmentDate: { type: Date, index: true },
    startTime: { type: String, trim: true },
    endTime: { type: String, trim: true },
    durationMinutes: { type: Number, default: 30 },
    timezone: { type: String, trim: true, default: 'UTC' },
    cancellationReason: { type: String, trim: true },
    rescheduleHistory: { type: [RescheduleEntrySchema], default: [] },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
    collection: 'appointments',
  }
);

AppointmentsSchema.index({ createdAt: -1 });
AppointmentsSchema.index({ trainerId: 1, appointmentDate: 1, startTime: 1 });
AppointmentsSchema.index({ userId: 1, appointmentDate: 1, startTime: 1 });

export const AppointmentsModel = mongoose.model<AppointmentsDocument>('Appointments', AppointmentsSchema);
