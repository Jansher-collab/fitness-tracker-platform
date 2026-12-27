import { MessagesModel } from '../models/messages.model';
import { IMessages, MessageConversationSummary } from '../types/messages.types';
import { AppError } from '../../../shared/errors/AppError';
import { UsersModel } from '../../users/models/users.model';
import { isTrainerAssignedToClient } from '../../../utils/scoping';
import { emitToUser } from '../../../sockets/socket';

export function buildConversationId(first: string, second: string): string {
  return [String(first), String(second)].sort().join(':');
}

export class MessagesService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return MessagesModel.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip(options.skip || 0)
      .limit(options.limit || 20)
      .exec();
  }

  async findById(id: string) {
    const item = await MessagesModel.findById(id).exec();
    if (!item) {
      throw new AppError('Messages record not found', 404);
    }
    return item;
  }

  private async participantMap(ids: string[]) {
    const uniqueIds = [...new Set(ids.filter(Boolean))];
    if (!uniqueIds.length) return new Map<string, { id: string; name?: string; email?: string; role?: string }>();
    const users = await UsersModel.find({ _id: { $in: uniqueIds } })
      .select('name email role')
      .exec();
    return new Map(
      users.map((user) => [
        String(user._id),
        { id: String(user._id), name: user.name, email: user.email, role: user.role },
      ])
    );
  }

  async getConversations(userId: string): Promise<MessageConversationSummary[]> {
    const messages = await MessagesModel.find({
      $or: [{ senderId: userId }, { recipientId: userId }],
      conversationId: { $exists: true },
    })
      .sort({ createdAt: -1 })
      .limit(1000)
      .exec();

    const grouped = new Map<
      string,
      { lastMessage: IMessages; messageCount: number; unreadCount: number; otherId: string }
    >();
    for (const message of messages) {
      const conversationId = message.conversationId;
      if (!conversationId) continue;
      const senderId = message.senderId?.toString();
      const otherId = senderId === userId ? message.recipientId?.toString() : senderId;
      if (!otherId) continue;
      const current = grouped.get(conversationId);
      const unread = !message.readAt && message.recipientId?.toString() === userId;
      if (!current) {
        grouped.set(conversationId, {
          lastMessage: message,
          messageCount: 1,
          unreadCount: unread ? 1 : 0,
          otherId,
        });
      } else {
        current.messageCount += 1;
        if (unread) current.unreadCount += 1;
      }
    }

    const participants = await this.participantMap(
      [...grouped.values()].map((item) => item.otherId)
    );
    return [...grouped.entries()].map(([conversationId, item]) => ({
      conversationId,
      participant:
        participants.get(item.otherId) ||
        { id: item.otherId, name: 'Former member', role: 'user' },
      lastMessage: item.lastMessage,
      messageCount: item.messageCount,
      unreadCount: item.unreadCount,
    }));
  }

  async getConversation(userId: string, conversationId: string) {
    const existing = await MessagesModel.exists({
      conversationId,
      $or: [{ senderId: userId }, { recipientId: userId }],
    });
    if (!existing) {
      throw new AppError('Conversation not found or access denied', 404);
    }

    await MessagesModel.updateMany(
      { conversationId, recipientId: userId, readAt: { $exists: false } },
      { $set: { readAt: new Date() } }
    ).exec();

    const messages = await MessagesModel.find({ conversationId })
      .sort({ createdAt: 1, _id: 1 })
      .limit(500)
      .exec();
    const first = messages[0];
    const senderId = first?.senderId?.toString();
    const otherId = senderId === userId ? first?.recipientId?.toString() : senderId;
    const participants = otherId ? await this.participantMap([otherId]) : new Map();
    return {
      conversationId,
      participant:
        participants.get(otherId || '') || { id: otherId || '', name: 'Former member', role: 'user' },
      messages,
    };
  }

  async send(input: {
    senderId: string;
    senderRole: 'user' | 'trainer' | 'admin';
    recipientId: string;
    body: string;
    title?: string;
    status?: string;
    metadata?: Record<string, any>;
    legacyTrainerSend?: boolean;
  }) {
    const { senderId, senderRole, recipientId, body } = input;
    if (senderId === recipientId) {
      throw new AppError('You cannot message yourself', 400);
    }

    const recipient = await UsersModel.findById(recipientId)
      .select('name email role trainerStatus')
      .exec();
    if (!recipient) {
      throw new AppError('Recipient account not found', 404);
    }

    let userId: string;
    let trainerId: string;
    if (senderRole === 'user') {
      if (recipient.role !== 'trainer' || recipient.trainerStatus !== 'approved') {
        throw new AppError('Messages can only be sent to an approved trainer', 403);
      }
      userId = senderId;
      trainerId = recipientId;
    } else if (senderRole === 'trainer') {
      if (recipient.role !== 'user') {
        throw new AppError('Trainers can only reply to user accounts', 403);
      }
      if (!input.legacyTrainerSend) {
        const conversationId = buildConversationId(senderId, recipientId);
        const priorConversation = await MessagesModel.exists({ conversationId });
        const assigned = await isTrainerAssignedToClient(senderId, recipientId);
        if (!priorConversation && !assigned) {
          throw new AppError('Forbidden: Client is not assigned to this trainer', 403);
        }
      }
      userId = recipientId;
      trainerId = senderId;
    } else {
      throw new AppError('Forbidden: Admin accounts cannot use trainer conversations', 403);
    }

    const conversationId = buildConversationId(senderId, recipientId);
    const allowedStatus = ['active', 'sent', 'delivered', 'read'].includes(String(input.status))
      ? String(input.status)
      : 'active';
    const message = await MessagesModel.create({
      userId,
      trainerId,
      conversationId,
      senderId,
      recipientId,
      body,
      name: input.title || 'Trainer Message',
      title: input.title || 'Trainer Message',
      description: body,
      status: allowedStatus,
      metadata: {
        ...(input.metadata || {}),
        conversationId,
        senderId,
        recipientId,
        senderRole,
      },
    });

    emitToUser(recipientId, 'message:new', {
      conversationId,
      messageId: String(message._id),
      senderId,
      preview: body.slice(0, 120),
      createdAt: message.createdAt,
    });
    return message;
  }

  async markConversationRead(userId: string, conversationId: string) {
    await MessagesModel.updateMany(
      { conversationId, recipientId: userId, readAt: { $exists: false } },
      { $set: { readAt: new Date() } }
    ).exec();
    return { conversationId, read: true };
  }

  async create(data: Partial<IMessages>) {
    return MessagesModel.create(data);
  }

  async update(id: string, data: Partial<IMessages>) {
    const item = await MessagesModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Messages record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await MessagesModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Messages record not found to delete', 404);
    }
    return item;
  }
}

export const messagesService = new MessagesService();
