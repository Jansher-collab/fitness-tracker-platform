import { Request } from 'express';
import { AppError } from '../shared/errors/AppError';
import { toDatabaseAppError } from './databaseErrors';
import { UsersModel } from '../modules/users/models/users.model';
import { AppointmentsModel } from '../modules/appointments/models/appointments.model';

export interface ScopeOptions {
  hasTrainerField?: boolean;
  allowTrainerClientUserId?: boolean;
  allowPlatformTemplates?: boolean;
}

export function ensureAuthenticated(req: Request) {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  return req.user;
}

export async function isTrainerAssignedToClient(
  trainerId: string,
  clientId: string
): Promise<boolean> {
  if (!trainerId || !clientId) return false;
  if (trainerId === clientId) return true;
  try {
    const directMatch = await UsersModel.exists({ _id: clientId, trainerId });
    if (directMatch) return true;
    const appointmentMatch = await AppointmentsModel.exists({
      userId: clientId,
      trainerId,
      status: { $nin: ['cancelled', 'rejected'] },
    });
    return Boolean(appointmentMatch);
  } catch (error) {
    throw toDatabaseAppError(
      error,
      'trainer-client scope check',
      'Unable to verify access scope. Please try again.',
      'SCOPE_CHECK_FAILED'
    );
  }
}

export async function applyScopedListFilter(
  req: Request,
  query: Record<string, any>,
  options: ScopeOptions = {}
): Promise<Record<string, any> | undefined> {
  const user = ensureAuthenticated(req);

  if (user.role === 'admin') {
    if (req.query.userId) query.userId = req.query.userId;
    if (options.hasTrainerField && req.query.trainerId) query.trainerId = req.query.trainerId;
    return undefined;
  }

  if (user.role === 'user') {
    if (req.query.userId && String(req.query.userId) !== user.userId) {
      throw new AppError('Forbidden: Cannot query records belonging to another user', 403);
    }
    if (options.hasTrainerField && req.query.trainerId) {
      query.trainerId = req.query.trainerId;
    }
    if (options.allowPlatformTemplates) {
      return {
        $or: [
          { userId: user.userId },
          { 'metadata.isPlatformTemplate': true },
          { userId: { $exists: false } },
          { userId: null },
        ],
      };
    }
    query.userId = user.userId;
    return undefined;
  }

  if (user.role === 'trainer') {
    if (req.query.userId) {
      const requestedUserId = String(req.query.userId);
      if (requestedUserId === user.userId) {
        query.userId = requestedUserId;
        return undefined;
      }
      if (options.allowTrainerClientUserId) {
        const assigned = await isTrainerAssignedToClient(user.userId, requestedUserId);
        if (!assigned) {
          throw new AppError('Forbidden: Client is not assigned to this trainer', 403);
        }
        query.userId = requestedUserId;
        if (options.hasTrainerField && req.query.trainerId && String(req.query.trainerId) !== user.userId) {
          throw new AppError('Forbidden: Cannot query records for another trainer', 403);
        }
        return undefined;
      }
      throw new AppError('Forbidden: Cannot query records belonging to another user', 403);
    }

    if (options.hasTrainerField) {
      if (req.query.trainerId && String(req.query.trainerId) !== user.userId) {
        throw new AppError('Forbidden: Cannot query records for another trainer', 403);
      }
      if (options.allowPlatformTemplates) {
        return {
          $or: [
            { trainerId: user.userId },
            { userId: user.userId },
            { 'metadata.isPlatformTemplate': true },
          ],
        };
      }
      query.trainerId = user.userId;
      return undefined;
    }

    query.userId = user.userId;
    return undefined;
  }

  throw new AppError('Forbidden', 403);
}

export async function assertScopedItemAccess(
  req: Request,
  item: any,
  options: ScopeOptions = {}
): Promise<void> {
  const user = ensureAuthenticated(req);
  if (!item) return;
  if (user.role === 'admin') return;

  if (options.allowPlatformTemplates && (item.metadata?.isPlatformTemplate || !item.userId)) {
    return;
  }

  const isOwnerUser = item.userId && item.userId.toString() === user.userId;
  const isAssignedTrainer =
    options.hasTrainerField && item.trainerId && item.trainerId.toString() === user.userId;

  if (isOwnerUser || isAssignedTrainer) return;

  if (user.role === 'trainer' && options.allowTrainerClientUserId && item.userId) {
    const assigned = await isTrainerAssignedToClient(user.userId, item.userId.toString());
    if (assigned) return;
  }

  throw new AppError('Forbidden: You do not have permission to access this record', 403);
}

/**
 * Strips ownership and platform-template privilege fields from non-admin mutations
 * so callers cannot reassign records or promote personal records into global templates.
 */
export function stripProtectedScopedFields(
  req: Request,
  rawBody: Record<string, any> = {}
): Record<string, any> {
  const user = ensureAuthenticated(req);
  if (user.role === 'admin') {
    return { ...rawBody };
  }

  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(rawBody || {})) {
    if (key === 'userId' || key === 'trainerId' || key === 'adminId' || key === 'metadata.isPlatformTemplate') {
      continue;
    }
    if (key === 'metadata' && value && typeof value === 'object' && !Array.isArray(value)) {
      const metaCopy = { ...value };
      delete metaCopy.isPlatformTemplate;
      delete metaCopy.userId;
      delete metaCopy.trainerId;
      delete metaCopy.adminId;
      cleaned.metadata = metaCopy;
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}
