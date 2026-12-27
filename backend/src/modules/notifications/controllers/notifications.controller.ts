import { Request, Response, NextFunction } from 'express';
import { notificationsService } from '../services/notifications.service';
import { NotificationsModel } from '../models/notifications.model';
import { UsersModel } from '../../users/models/users.model';
import { ActivityLogsModel } from '../../activity-logs/models/activity-logs.model';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';
import { assertScopedItemAccess, ensureAuthenticated } from '../../../utils/scoping';
import { runBestEffortDbWrite } from '../../../utils/databaseErrors';

function normalizeAudience(targetRole: string | undefined): 'all' | 'user' | 'trainer' {
  const val = String(targetRole || 'all').toLowerCase().trim();
  if (val === 'user' || val === 'users' || val === 'athletes') return 'user';
  if (val === 'trainer' || val === 'trainers' || val === 'coaches') return 'trainer';
  return 'all';
}

/** Read-state edits must never let a non-admin reassign or forge a notification. */
const PROTECTED_METADATA_KEYS = new Set([
  'isBroadcast',
  'isMasterBroadcast',
  'isBroadcastRecipient',
  'broadcastMasterId',
  'recipientCount',
  'dispatchedAt',
  'targetRole',
]);

function sanitizeNotificationUpdate(
  rawBody: Record<string, any> = {},
  existingMetadata: Record<string, any> = {},
  isAdmin: boolean
): Record<string, any> {
  if (isAdmin) return { ...rawBody };

  const cleaned: Record<string, any> = {};
  const metadata: Record<string, any> = {
    ...(existingMetadata && typeof existingMetadata === 'object' ? existingMetadata : {}),
  };

  for (const [key, value] of Object.entries(rawBody || {})) {
    if (key === 'userId' || key === 'trainerId' || key === 'adminId') continue;
    if (key.startsWith('metadata.')) {
      const subKey = key.slice('metadata.'.length);
      if (!subKey || PROTECTED_METADATA_KEYS.has(subKey)) continue;
      metadata[subKey] = value;
    } else if (key === 'metadata' && value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [metaKey, metaValue] of Object.entries(value)) {
        if (PROTECTED_METADATA_KEYS.has(metaKey)) continue;
        metadata[metaKey] = metaValue;
      }
    } else {
      cleaned[key] = value;
    }
  }

  return { ...cleaned, metadata };
}

export class NotificationsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};

      if (user.role === 'admin') {
        if (req.query.userId) query.userId = req.query.userId;
        if (req.query.broadcastsOnly === 'true') {
          query['metadata.isBroadcast'] = true;
        } else if (req.query.excludeRecipientCopies !== 'false' && !req.query.userId) {
          query['metadata.isBroadcastRecipient'] = { $ne: true };
        }
      } else {
        if (req.query.userId && String(req.query.userId) !== user.userId) {
          throw new AppError('Forbidden: Cannot access another user notifications', 403);
        }
        query.$or = [
          { userId: user.userId },
          ...(user.role === 'trainer' ? [{ trainerId: user.userId }] : []),
        ];
      }

      if (req.query.status && req.query.status !== 'all') query.status = req.query.status;
      if (req.query.search) {
        const searchClause = [
          { name: { $regex: String(req.query.search), $options: 'i' } },
          { title: { $regex: String(req.query.search), $options: 'i' } },
          { description: { $regex: String(req.query.search), $options: 'i' } },
        ];
        if (query.$or) {
          query.$and = [{ $or: query.$or }, { $or: searchClause }];
          delete query.$or;
        } else {
          query.$or = searchClause;
        }
      }

      const data = await notificationsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Notifications records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /** Marks only the authenticated account's unread notifications as read in one write. */
  async markAllRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const audience: Record<string, any>[] = [{ userId: user.userId }];
      if (user.role === 'trainer') audience.push({ trainerId: user.userId });

      const result = await NotificationsModel.updateMany(
        {
          $and: [
            { $or: audience },
            { $or: [{ status: 'unread' }, { 'metadata.read': false }] },
          ],
        },
        { $set: { status: 'read', 'metadata.read': true } }
      );
      sendSuccess(
        res,
        { modifiedCount: result.modifiedCount },
        'Unread notifications marked as read'
      );
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await notificationsService.findById(id);
      await assertScopedItemAccess(req, data, { hasTrainerField: true });
      sendSuccess(res, data, 'Notifications retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const body = { ...req.body };
      const meta = (body.metadata || {}) as Record<string, any>;

      if (meta.isBroadcast) {
        if (user.role !== 'admin') {
          throw new AppError('Forbidden: Only administrators can send platform broadcasts', 403);
        }
        const targetRole = normalizeAudience(meta.targetRole);
        const userQuery: Record<string, any> =
          targetRole === 'all'
            ? { role: { $in: ['user', 'trainer'] } }
            : { role: targetRole };

        const recipients = await UsersModel.find(userQuery).select('_id role').lean();

        const masterRecord = await notificationsService.create({
          name: body.name || 'Platform Broadcast',
          title: body.title || body.name || 'Announcement',
          description: body.description || '',
          status: body.status || 'sent',
          metadata: {
            ...meta,
            isBroadcast: true,
            isMasterBroadcast: true,
            targetRole,
            recipientCount: recipients.length,
            dispatchedAt: new Date().toISOString(),
          },
        });

        if (recipients.length > 0) {
          const recipientDocs = recipients.map((r) => ({
            userId: r._id,
            ...(r.role === 'trainer' ? { trainerId: r._id } : {}),
            name: body.name || body.title || 'Platform Broadcast',
            title: body.title || body.name || 'Announcement',
            description: body.description || '',
            status: 'unread',
            metadata: {
              ...meta,
              isBroadcast: false,
              isBroadcastRecipient: true,
              broadcastMasterId: masterRecord._id.toString(),
              targetRole,
              priority: meta.priority || 'normal',
            },
          }));
          await NotificationsModel.insertMany(recipientDocs);
        }

        await runBestEffortDbWrite('broadcast activity log', () =>
          ActivityLogsModel.create({
            name: 'Platform Broadcast Sent',
            title: body.title || body.name || 'Announcement',
            description: `Audience: ${targetRole} (${recipients.length} recipients)`,
            status: 'active',
            metadata: {
              module: 'Notifications',
              action: 'BROADCAST_SENT',
              targetRole,
              recipientCount: recipients.length,
            },
          })
        );

        sendSuccess(res, masterRecord, 'Broadcast notification delivered successfully', 201);
        return;
      }

      if (user.role !== 'admin') {
        body.userId = user.userId;
        delete body.trainerId;
        delete body.adminId;
      } else if (!body.userId) {
        body.userId = user.userId;
      }
      const data = await notificationsService.create(body);
      sendSuccess(res, data, 'Notifications created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await notificationsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: true });
      const payload = sanitizeNotificationUpdate(
        req.body || {},
        (item.metadata as Record<string, any>) || {},
        user.role === 'admin'
      );
      const data = await notificationsService.update(id, payload);
      sendSuccess(res, data, 'Notifications updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await notificationsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: true });
      const data = await notificationsService.remove(id);
      sendSuccess(res, data, 'Notifications deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const notificationsController = new NotificationsController();
