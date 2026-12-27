import { Request, Response, NextFunction } from 'express';
import { messagesService, buildConversationId } from '../services/messages.service';
import { MessagesModel } from '../models/messages.model';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import {
  applyScopedListFilter,
  assertScopedItemAccess,
  ensureAuthenticated,
  isTrainerAssignedToClient,
} from '../../../utils/scoping';
import { AppError } from '../../../shared/errors/AppError';
import { notifyPhase3User } from '../../../utils/phase3Notifications';
import { UsersModel } from '../../users/models/users.model';

const MUTABLE_FIELDS = new Set(['status', 'readAt']);

async function notifyMessageRecipient(
  sender: { userId: string; role: string },
  recipientId: string,
  body: string,
  conversationId: string,
  messageId: string
): Promise<void> {
  await notifyPhase3User({
    userId: recipientId,
    trainerId: sender.role === 'trainer' ? sender.userId : undefined,
    name: 'New Message',
    title: 'You received a new message',
    description: body.slice(0, 200),
    category: 'message',
    metadata: { conversationId, messageId },
  });
}

export class MessagesController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      const actor = ensureAuthenticated(req);
      const requestedUserId = req.query.userId ? String(req.query.userId) : '';

      if (actor.role === 'trainer' && requestedUserId && requestedUserId !== actor.userId) {
        const assigned = await isTrainerAssignedToClient(actor.userId, requestedUserId);
        const conversationId = buildConversationId(actor.userId, requestedUserId);
        const hasConversation = assigned
          ? true
          : Boolean(await MessagesModel.exists({ conversationId }));
        if (!hasConversation) {
          throw new AppError('Forbidden: Client is not assigned to this trainer', 403);
        }
        if (req.query.trainerId && String(req.query.trainerId) !== actor.userId) {
          throw new AppError('Forbidden: Cannot query records for another trainer', 403);
        }
        query.userId = requestedUserId;
        query.trainerId = actor.userId;
      } else {
        await applyScopedListFilter(req, query, {
          hasTrainerField: true,
          allowTrainerClientUserId: true,
        });
      }

      if (req.query.status) query.status = req.query.status;
      if (req.query.conversationId) query.conversationId = req.query.conversationId;
      if (req.query.search) {
        query.$or = [
          { name: { $regex: String(req.query.search), $options: 'i' } },
          { title: { $regex: String(req.query.search), $options: 'i' } },
          { description: { $regex: String(req.query.search), $options: 'i' } },
          { body: { $regex: String(req.query.search), $options: 'i' } },
        ];
      }

      const data = await messagesService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Messages records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getConversations(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const data = await messagesService.getConversations(user.userId);
      sendSuccess(res, data, 'Conversations retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getConversation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const conversationId = String(req.params.conversationId || '');
      const data = await messagesService.getConversation(user.userId, conversationId);
      sendSuccess(res, data, 'Conversation retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async markConversationRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const conversationId = String(req.params.conversationId || '');
      const data = await messagesService.markConversationRead(user.userId, conversationId);
      sendSuccess(res, data, 'Conversation marked as read');
    } catch (error) {
      next(error);
    }
  }

  async send(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const body = req.body as { recipientId: string; body: string };
      const data = await messagesService.send({
        senderId: user.userId,
        senderRole: user.role,
        recipientId: body.recipientId,
        body: body.body,
      });
      await notifyMessageRecipient(
        user,
        body.recipientId,
        body.body,
        data.conversationId || '',
        String(data._id)
      );
      sendSuccess(res, data, 'Message sent successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await messagesService.findById(id);
      await assertScopedItemAccess(req, data, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });
      sendSuccess(res, data, 'Messages retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const originalBody: Record<string, any> = { ...req.body };
      const body: Record<string, any> = { ...originalBody };
      const messageBody = String(body.body || body.description || '').trim();
      const requestedStatus = String(body.status || '');
      delete body.adminId;
      delete body.senderId;
      delete body.status;

      if (user.role === 'user') {
        const trainerId = String(body.trainerId || body.recipientId || '').trim();
        if (trainerId && messageBody) {
          const data = await messagesService.send({
            senderId: user.userId,
            senderRole: 'user',
            recipientId: trainerId,
            body: messageBody,
            title: body.title,
            status: requestedStatus,
            metadata: originalBody.metadata,
          });
          await notifyMessageRecipient(
            user,
            trainerId,
            messageBody,
            data.conversationId || '',
            String(data._id)
          );
          sendSuccess(res, data, 'Messages created successfully', 201);
          return;
        }
        body.userId = user.userId;
        body.senderId = user.userId;
        body.recipientId = trainerId || undefined;
        body.conversationId = trainerId ? buildConversationId(user.userId, trainerId) : undefined;
        if (['active', 'sent'].includes(requestedStatus)) body.status = requestedStatus;
      } else if (user.role === 'trainer') {
        const recipientId = String(body.userId || body.recipientId || '').trim();
        if (recipientId && messageBody) {
          const data = await messagesService.send({
            senderId: user.userId,
            senderRole: 'trainer',
            recipientId,
            body: messageBody,
            title: body.title,
            status: requestedStatus,
            metadata: originalBody.metadata,
          });
          await notifyMessageRecipient(
            user,
            recipientId,
            messageBody,
            data.conversationId || '',
            String(data._id)
          );
          sendSuccess(res, data, 'Messages created successfully', 201);
          return;
        }
        if (recipientId) {
          const recipient = await UsersModel.findById(recipientId).select('role').lean();
          if (!recipient || recipient.role !== 'user') {
            throw new AppError('Trainers can only message valid user accounts', 403);
          }
          const assigned = await isTrainerAssignedToClient(user.userId, recipientId);
          if (!assigned) {
            throw new AppError('Forbidden: Client is not assigned to this trainer', 403);
          }
        }
        body.trainerId = user.userId;
        body.senderId = user.userId;
        body.recipientId = recipientId || undefined;
        body.conversationId = recipientId ? buildConversationId(user.userId, recipientId) : undefined;
        if (recipientId) body.userId = recipientId;
        if (['active', 'sent'].includes(requestedStatus)) body.status = requestedStatus;
      } else {
        throw new AppError('Forbidden: Admin accounts cannot create trainer messages', 403);
      }

      const data = await messagesService.create({
        ...body,
        body: messageBody || body.body,
        description: body.description || messageBody,
      });
      sendSuccess(res, data, 'Messages created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await messagesService.findById(id);
      await assertScopedItemAccess(req, item, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });
      if (item.senderId && user.role !== 'admin' && item.senderId.toString() !== user.userId) {
        throw new AppError('Forbidden: Only the sender can modify a message', 403);
      }

      const body: Record<string, any> = {};
      for (const [key, value] of Object.entries(req.body || {})) {
        if (MUTABLE_FIELDS.has(key)) body[key] = value;
      }
      if (!Object.keys(body).length) {
        throw new AppError('No supported message fields were provided', 400);
      }
      const data = await messagesService.update(id, body);
      sendSuccess(res, data, 'Messages updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await messagesService.findById(id);
      await assertScopedItemAccess(req, item, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });
      if (item.senderId && user.role !== 'admin' && item.senderId.toString() !== user.userId) {
        throw new AppError('Forbidden: Only the sender can delete a message', 403);
      }
      const data = await messagesService.remove(id);
      sendSuccess(res, data, 'Messages deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const messagesController = new MessagesController();
