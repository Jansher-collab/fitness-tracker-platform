import { z } from 'zod';

const dateString = z.string().refine(
  (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)),
  'Use a valid YYYY-MM-DD date'
);

const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a 24-hour HH:mm time');

export const createAppointmentsSchema = z.object({
  name: z.string().trim().optional(),
  title: z.string().trim().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  userId: z.string().optional(),
  trainerId: z.string().optional(),
  sessionType: z.string().trim().min(1).max(80).optional(),
  sessionLabel: z.string().trim().max(120).optional(),
  date: dateString.optional(),
  time: timeString.optional(),
  durationMinutes: z.number().int().min(15).max(180).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
}).passthrough();

export const updateAppointmentsSchema = createAppointmentsSchema.partial().passthrough();

export const bookAppointmentSchema = z.object({
  trainerId: z.string().trim().min(1),
  sessionType: z.string().trim().min(1).max(80),
  date: dateString,
  time: timeString,
  durationMinutes: z.number().int().min(15).max(180).optional(),
  notes: z.string().max(1000).optional(),
}).strict();

export const rescheduleAppointmentSchema = z.object({
  date: dateString,
  time: timeString,
  reason: z.string().trim().max(300).optional(),
}).strict();

export const cancelAppointmentSchema = z.object({
  reason: z.string().trim().max(300).optional(),
}).strict();

export const availabilityUpdateSchema = z.object({
  timezone: z.string().trim().min(1).max(64).optional(),
  days: z.array(z.number().int().min(0).max(6)).min(1).max(7).optional(),
  slots: z.array(timeString).min(1).max(50).optional(),
  sessionOptions: z.array(
    z.object({
      id: z.string().trim().min(1).max(80),
      label: z.string().trim().min(1).max(120),
      durationMinutes: z.number().int().min(15).max(180),
      description: z.string().max(300).optional(),
    }).strict()
  ).min(1).max(12).optional(),
}).strict();
