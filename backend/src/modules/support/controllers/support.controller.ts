import { Request, Response, NextFunction } from 'express';
import { supportService } from '../services/support.service';
import { NotificationsModel } from '../../notifications/models/notifications.model';
import { ActivityLogsModel } from '../../activity-logs/models/activity-logs.model';
import { UsersModel } from '../../users/models/users.model';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated } from '../../../utils/scoping';
import { AppError } from '../../../shared/errors/AppError';
import { notifyPhase3User } from '../../../utils/phase3Notifications';
import { JwtPayload } from '../../../types/common.types';
import { runBestEffortDbWrite } from '../../../utils/databaseErrors';

function mergeMetadataWithDotKeys(
  rawBody: Record<string, any>,
  existingMetadata: Record<string, any> = {}
) {
  const cleaned: Record<string, any> = {};
  const mergedMetadata: Record<string, any> = {
    ...(existingMetadata && typeof existingMetadata === 'object' ? existingMetadata : {}),
  };

  for (const [key, value] of Object.entries(rawBody || {})) {
    if (key.startsWith('metadata.')) {
      const subKey = key.slice('metadata.'.length);
      if (subKey) mergedMetadata[subKey] = value;
    } else if (key === 'metadata' && value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(mergedMetadata, value);
    } else {
      cleaned[key] = value;
    }
  }

  return { cleaned, mergedMetadata };
}

function assertTicketAccess(user: JwtPayload, item: any): void {
  if (user.role === 'admin') return;
  if (item.userId && item.userId.toString() === user.userId) return;
  throw new AppError('Forbidden: You do not have permission to access this ticket', 403);
}

export class SupportController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      await applyScopedListFilter(req, query);

      if (req.query.status && req.query.status !== 'all') {
        if (req.query.status === 'open') {
          query.status = { $in: ['open', 'active', 'pending'] };
        } else {
          query.status = req.query.status;
        }
      }
      if (req.query.priority && req.query.priority !== 'all') {
        query['metadata.priority'] = req.query.priority;
      }
      if (req.query.search) {
        query.$or = [
          { name: { $regex: String(req.query.search), $options: 'i' } },
          { title: { $regex: String(req.query.search), $options: 'i' } },
          { description: { $regex: String(req.query.search), $options: 'i' } },
          { ticketNumber: { $regex: String(req.query.search), $options: 'i' } },
          { 'metadata.requesterName': { $regex: String(req.query.search), $options: 'i' } },
          { 'metadata.requesterEmail': { $regex: String(req.query.search), $options: 'i' } },
        ];
      }

      const data = await supportService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Support records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getCounters(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const data = await supportService.getCounters(user.role, user.userId);
      sendSuccess(res, data, 'Support counters retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getReplies(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const ticket = await supportService.findById(id);
      assertTicketAccess(user, ticket);
      if (user.role !== 'admin') await supportService.markRepliesRead(id);
      const replies = Array.isArray(ticket.metadata?.conversation) ? ticket.metadata.conversation : [];
      sendSuccess(res, replies, 'Support replies retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const data = await supportService.findById(id);
      assertTicketAccess(user, data);
      if (user.role !== 'admin') await supportService.markRepliesRead(id);
      sendSuccess(res, data, 'Support retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async createTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      if (user.role === 'admin') {
        throw new AppError('Admins should use the Helpdesk creation flow', 403);
      }
      const body = req.body as {
        title: string;
        description: string;
        category?: string;
        priority?: string;
      };
      const data = await supportService.createTicket({
        userId: user.userId,
        requesterEmail: user.email,
        ...body,
      });
      sendSuccess(res, data, 'Support ticket created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async reply(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const existing = await supportService.findById(id);
      assertTicketAccess(user, existing);
      const author = await UsersModel.findById(user.userId).select('name').exec();
      const data = await supportService.reply(id, {
        authorId: user.userId,
        authorName: author?.name || user.email,
        role: user.role,
        message: (req.body as { message: string }).message,
      });

      if (user.role === 'admin' && existing.userId) {
        await notifyPhase3User({
          userId: existing.userId.toString(),
          name: 'Support Ticket Reply',
          title: `New reply on ${existing.title || existing.name || 'your ticket'}`,
          description: (req.body as { message: string }).message.slice(0, 200),
          category: 'support_ticket',
          metadata: { ticketId: id, action: 'reply' },
        });
      }
      await runBestEffortDbWrite('support reply activity log', () =>
        ActivityLogsModel.create({
          name: 'Support Ticket Reply',
          title: `Reply added to ${existing.title || existing.name || id}`,
          status: 'active',
          metadata: { module: 'Support', action: 'SUPPORT_TICKET_REPLY', ticketId: id, role: user.role },
        })
      );
      sendSuccess(res, data, 'Reply added successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async setStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const existing = await supportService.findById(id);
      assertTicketAccess(user, existing);
      const body = req.body as { status: string; note?: string };
      if (user.role !== 'admin' && !['open', 'closed'].includes(body.status)) {
        throw new AppError('Only administrators can set a ticket to pending', 403);
      }
      const data = await supportService.setStatus(id, {
        ...body,
        changedBy: user.userId,
        role: user.role,
      });
      if (user.role === 'admin' && existing.userId) {
        await notifyPhase3User({
          userId: existing.userId.toString(),
          name: 'Support Ticket Updated',
          title: `Ticket status: ${body.status}`,
          description: `Open Messages & Support to view the latest update.`,
          category: 'support_ticket',
          metadata: { ticketId: id, action: 'status', status: body.status },
        });
      }
      sendSuccess(res, data, 'Ticket status updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async markRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const existing = await supportService.findById(id);
      assertTicketAccess(user, existing);
      await supportService.markRepliesRead(id);
      sendSuccess(res, { ticketId: id, read: true }, 'Ticket replies marked as read');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const { cleaned, mergedMetadata } = mergeMetadataWithDotKeys(req.body);
      const requesterId = user.role === 'admin' && cleaned.userId ? String(cleaned.userId) : user.userId;
      const requester = await UsersModel.findById(requesterId).select('name email').exec();
      const initialMessage = cleaned.description || cleaned.title || 'Ticket created';
      const ticketNumber = await supportService.generateTicketNumber();
      const requesterName = requester?.name || mergedMetadata.requesterName || 'Member';
      const requesterEmail = requester?.email || user.email;

      const body: Record<string, any> = {
        ...cleaned,
        userId: requesterId,
        status: user.role === 'admin' ? cleaned.status || 'open' : 'open',
        name: cleaned.name || `Support ticket ${ticketNumber}`,
        ticketNumber,
        category: cleaned.category || mergedMetadata.category || 'General',
        priority: mergedMetadata.priority || 'medium',
        history: [{ action: 'created', toStatus: 'open', changedBy: user.userId, changedAt: new Date() }],
      };
      delete body.ticketNumber;
      body.ticketNumber = ticketNumber;
      body.metadata = {
        ...mergedMetadata,
        requesterName,
        requesterEmail,
        priority: mergedMetadata.priority || 'medium',
        conversation: [
          {
            authorId: requesterId,
            authorName: requesterName,
            role: 'user',
            message: initialMessage,
            text: initialMessage,
            timestamp: new Date().toISOString(),
            readByRequester: true,
          },
        ],
      };

      const data = await supportService.create(body);
      sendSuccess(res, data, 'Support created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const existing = await supportService.findById(id);
      assertTicketAccess(user, existing);

      const { cleaned, mergedMetadata } = mergeMetadataWithDotKeys(
        req.body,
        (existing.metadata as Record<string, any>) || {}
      );
      mergedMetadata.conversation = Array.isArray(existing.metadata?.conversation)
        ? existing.metadata.conversation
        : [];
      mergedMetadata.requesterEmail = existing.metadata?.requesterEmail;
      mergedMetadata.requesterName = existing.metadata?.requesterName;

      if (cleaned.replyMessage) {
        const author = await UsersModel.findById(user.userId).select('name').exec();
        await supportService.reply(id, {
          authorId: user.userId,
          authorName: author?.name || user.email,
          role: user.role,
          message: String(cleaned.replyMessage),
        });
        delete cleaned.replyMessage;
      }

      if (cleaned.status) {
        if (user.role !== 'admin' && !['open', 'closed'].includes(cleaned.status)) {
          throw new AppError('Only administrators can set a ticket to pending', 403);
        }
        await supportService.setStatus(id, {
          status: cleaned.status,
          note: cleaned.note,
          changedBy: user.userId,
          role: user.role,
        });
        delete cleaned.status;
        delete cleaned.note;
      }

      delete cleaned.ticketNumber;
      delete cleaned.history;
      delete cleaned.userId;
      delete cleaned.trainerId;
      delete cleaned.adminId;
      if (user.role !== 'admin') {
        delete cleaned.priority;
        delete cleaned.assigneeId;
      }

      const data = await supportService.update(id, { ...cleaned, metadata: mergedMetadata });

      if (user.role === 'admin' && existing.userId) {
        await runBestEffortDbWrite('support update notification', () =>
          NotificationsModel.create({
            userId: existing.userId,
            name: 'Support Ticket Updated',
            title: `Update on ticket: ${existing.title || existing.name || 'Support Inquiry'}`,
            description: `Status: ${data.status}. Open Messages & Support to view the latest response.`,
            status: 'unread',
            metadata: { category: 'support_ticket', ticketId: String(data._id), status: data.status },
          })
        );
        await runBestEffortDbWrite('support update activity log', () =>
          ActivityLogsModel.create({
            name: 'Support Ticket Updated',
            title: `Updated ticket ${existing.title || existing.name || id} -> ${data.status}`,
            status: 'active',
            metadata: {
              module: 'Support',
              action: 'SUPPORT_TICKET_UPDATED',
              ticketId: id,
              status: data.status,
            },
          })
        );
      }

      sendSuccess(res, data, 'Support updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await supportService.findById(id);
      assertTicketAccess(user, item);
      const data = await supportService.remove(id);
      sendSuccess(res, data, 'Support deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const supportController = new SupportController();
