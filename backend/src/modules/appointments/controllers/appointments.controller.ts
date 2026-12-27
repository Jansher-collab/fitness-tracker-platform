import { Request, Response, NextFunction } from 'express';
import { appointmentsService } from '../services/appointments.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated, isTrainerAssignedToClient } from '../../../utils/scoping';
import { AppError } from '../../../shared/errors/AppError';
import { notifyPhase3User } from '../../../utils/phase3Notifications';
import { UsersModel } from '../../users/models/users.model';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const LEGACY_WRITABLE_STATUSES = new Set([
  'active',
  'pending',
  'scheduled',
  'confirmed',
  'completed',
  'rescheduled',
]);
const MANAGED_BOOKING_FIELDS = [
  'rescheduleHistory',
  'cancellationReason',
  'appointmentDate',
  'startTime',
  'endTime',
  'sessionType',
  'sessionLabel',
  'durationMinutes',
  'timezone',
  'date',
  'time',
];

function dateOrToday(value: unknown): string {
  if (typeof value === 'string' && DATE_PATTERN.test(value)) return value;
  return new Date().toISOString().slice(0, 10);
}

export class AppointmentsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      await applyScopedListFilter(req, query, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });

      if (req.query.status) query.status = req.query.status;
      if (req.query.search) {
        query.$or = [
          { name: { $regex: String(req.query.search), $options: 'i' } },
          { title: { $regex: String(req.query.search), $options: 'i' } },
          { description: { $regex: String(req.query.search), $options: 'i' } },
          { sessionLabel: { $regex: String(req.query.search), $options: 'i' } },
        ];
      }

      const data = await appointmentsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Appointments records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getAvailability(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const trainerId = String(req.params.trainerId || '');
      if (!trainerId) {
        throw new AppError('Trainer identifier is required', 400);
      }
      if (user.role === 'trainer' && trainerId !== user.userId) {
        throw new AppError('Forbidden: Trainers can only view their own availability', 403);
      }
      const data = await appointmentsService.getAvailability(trainerId, dateOrToday(req.query.date));
      sendSuccess(res, data, 'Trainer availability retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async updateAvailability(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      if (user.role !== 'trainer') {
        throw new AppError('Forbidden: Only trainers can update their availability', 403);
      }
      const data = await appointmentsService.updateAvailability(user.userId, req.body);
      sendSuccess(res, data, 'Trainer availability updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await appointmentsService.findById(id);
      await assertScopedItemAccess(req, data, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });
      sendSuccess(res, data, 'Appointments retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const body: Record<string, any> = { ...req.body };
      delete body.adminId;
      if (user.role === 'trainer') {
        body.trainerId = user.userId;
        if (body.userId && String(body.userId) !== user.userId) {
          const client = await UsersModel.exists({ _id: String(body.userId), role: 'user' });
          if (!client) {
            throw new AppError('Forbidden: Appointment client was not found', 403);
          }
          const assigned = await isTrainerAssignedToClient(user.userId, String(body.userId));
          if (!assigned) {
            throw new AppError('Forbidden: Client is not assigned to this trainer', 403);
          }
        }
        if (!LEGACY_WRITABLE_STATUSES.has(String(body.status))) delete body.status;
      } else if (user.role === 'user') {
        // Regular users must go through the booking workflow so availability,
        // session-type and double-booking conflict checks are always enforced.
        const trainerId = String(body.trainerId || '').trim();
        const sessionType = String(body.sessionType || '').trim();
        const date = String(body.date || '').trim();
        const time = String(body.time || '').trim();
        if (!trainerId || !sessionType || !date || !time) {
          throw new AppError(
            'Use POST /api/v1/appointments/book to book a session with a trainer, date and time.',
            400
          );
        }
        const booked = await appointmentsService.book({
          userId: user.userId,
          trainerId,
          sessionType,
          date,
          time,
          durationMinutes: body.durationMinutes,
          notes: body.notes || body.description,
        });
        sendSuccess(res, booked, 'Appointment booked successfully', 201);
        return;
      }
      const data = await appointmentsService.create(body);
      sendSuccess(res, data, 'Appointments created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async book(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      if (user.role !== 'user') {
        throw new AppError('Forbidden: Only user accounts can book sessions', 403);
      }
      const body = req.body as {
        trainerId: string;
        sessionType: string;
        date: string;
        time: string;
        durationMinutes?: number;
        notes?: string;
      };
      const data = await appointmentsService.book({ ...body, userId: user.userId });

      const appointmentLabel = data.sessionLabel || 'session';
      await Promise.all([
        notifyPhase3User({
          userId: user.userId,
          name: 'Session Booked',
          title: `${appointmentLabel} booked`,
          description: `Your appointment on ${body.date} at ${body.time} is scheduled.`,
          category: 'appointment',
          metadata: { appointmentId: String(data._id), action: 'booked' },
        }),
        notifyPhase3User({
          userId: body.trainerId,
          trainerId: body.trainerId,
          name: 'New Session Booking',
          title: `New ${appointmentLabel} booking`,
          description: `A client booked ${body.date} at ${body.time}.`,
          category: 'appointment',
          metadata: { appointmentId: String(data._id), action: 'booked' },
        }),
      ]);
      sendSuccess(res, data, 'Appointment booked successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async reschedule(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await appointmentsService.findById(id);
      await assertScopedItemAccess(req, item, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });
      const body = req.body as { date: string; time: string; reason?: string };
      const data = await appointmentsService.reschedule(id, { ...body, changedBy: user.userId });

      const recipientId = user.role === 'trainer' ? item.userId?.toString() : item.trainerId?.toString();
      await notifyPhase3User({
        userId: recipientId,
        trainerId: user.role === 'trainer' ? user.userId : item.trainerId?.toString(),
        name: 'Session Rescheduled',
        title: 'Appointment rescheduled',
        description: `Your appointment moved to ${body.date} at ${body.time}.`,
        category: 'appointment',
        metadata: { appointmentId: id, action: 'rescheduled' },
      });
      sendSuccess(res, data, 'Appointment rescheduled successfully');
    } catch (error) {
      next(error);
    }
  }

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await appointmentsService.findById(id);
      await assertScopedItemAccess(req, item, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });
      const body = req.body as { reason?: string };
      const data = await appointmentsService.cancel(id, { ...body, changedBy: user.userId });

      const recipientId = user.role === 'trainer' ? item.userId?.toString() : item.trainerId?.toString();
      await notifyPhase3User({
        userId: recipientId,
        trainerId: user.role === 'trainer' ? user.userId : item.trainerId?.toString(),
        name: 'Session Cancelled',
        title: 'Appointment cancelled',
        description: body.reason ? `Reason: ${body.reason}` : 'An appointment was cancelled.',
        category: 'appointment',
        metadata: { appointmentId: id, action: 'cancelled' },
      });
      sendSuccess(res, data, 'Appointment cancelled successfully');
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await appointmentsService.findById(id);
      await assertScopedItemAccess(req, item, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });

      const body: Record<string, any> = { ...req.body };
      delete body.adminId;
      if (user.role !== 'admin') {
        for (const field of MANAGED_BOOKING_FIELDS) delete body[field];
      }
      if (user.role === 'user') {
        body.userId = user.userId;
        delete body.trainerId;
        if (!['active', 'pending'].includes(String(body.status))) delete body.status;
      } else if (user.role === 'trainer') {
        body.trainerId = user.userId;
        if (item.userId) body.userId = item.userId.toString();
        if (!LEGACY_WRITABLE_STATUSES.has(String(body.status))) delete body.status;
      }

      const data = await appointmentsService.update(id, body);
      sendSuccess(res, data, 'Appointments updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await appointmentsService.findById(id);
      await assertScopedItemAccess(req, item, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });
      if (item.sessionType && user.role !== 'admin') {
        throw new AppError('Use the cancellation endpoint to cancel a booked session', 409);
      }
      const data = await appointmentsService.remove(id);
      sendSuccess(res, data, 'Appointments deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const appointmentsController = new AppointmentsController();
