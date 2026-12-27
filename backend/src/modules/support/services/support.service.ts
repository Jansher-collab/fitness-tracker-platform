import { SupportModel } from '../models/support.model';
import { ISupport, SupportCounters } from '../types/support.types';
import { AppError } from '../../../shared/errors/AppError';
import { UsersModel } from '../../users/models/users.model';

function isOpenStatus(status?: string): boolean {
  return !status || ['open', 'active', 'pending'].includes(status);
}

export class SupportService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return SupportModel.find(query)
      .sort({ lastReplyAt: -1, createdAt: -1, _id: -1 })
      .skip(options.skip || 0)
      .limit(options.limit || 20)
      .exec();
  }

  async findById(id: string) {
    const item = await SupportModel.findById(id).exec();
    if (!item) {
      throw new AppError('Support record not found', 404);
    }
    return item;
  }

  async generateTicketNumber(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
      const ticketNumber = `TKT-${new Date().getFullYear()}-${suffix}`;
      const exists = await SupportModel.exists({ ticketNumber });
      if (!exists) return ticketNumber;
    }
    throw new AppError('Could not generate a unique support ticket number', 500);
  }

  async createTicket(input: {
    userId: string;
    requesterEmail?: string;
    title: string;
    description: string;
    category?: string;
    priority?: string;
  }) {
    const requester = await UsersModel.findById(input.userId).select('name').exec();
    const ticketNumber = await this.generateTicketNumber();
    const requesterName = requester?.name || 'Platform member';
    return this.create({
      userId: input.userId,
      status: 'open',
      name: `Support ticket ${ticketNumber}`,
      title: input.title,
      description: input.description,
      ticketNumber,
      category: input.category || 'General',
      priority: input.priority || 'medium',
      history: [{ action: 'created', toStatus: 'open', changedBy: input.userId, changedAt: new Date() }],
      metadata: {
        requesterName,
        requesterEmail: input.requesterEmail,
        priority: input.priority || 'medium',
        category: input.category || 'General',
        conversation: [
          {
            authorId: input.userId,
            authorName: requesterName,
            role: 'user',
            message: input.description,
            text: input.description,
            timestamp: new Date().toISOString(),
            readByRequester: true,
          },
        ],
      },
    });
  }

  async reply(
    id: string,
    input: { authorId: string; authorName?: string; role: string; message: string }
  ) {
    const item = await this.findById(id);
    const metadata: Record<string, any> = { ...(item.metadata || {}) };
    const conversation = Array.isArray(metadata.conversation) ? [...metadata.conversation] : [];
    conversation.push({
      authorId: input.authorId,
      authorName: input.authorName,
      role: input.role,
      message: input.message,
      text: input.message,
      timestamp: new Date().toISOString(),
      readByRequester: input.role === 'user',
    });
    metadata.conversation = conversation;
    metadata.lastReplyBy = input.role;

    const reopened = item.status === 'closed' && input.role === 'user';
    const status = reopened ? 'open' : item.status;
    const history = reopened
      ? [
          ...(Array.isArray(item.history) ? item.history : []),
          {
            action: 'reopened',
            fromStatus: 'closed',
            toStatus: 'open',
            changedBy: input.authorId,
            changedAt: new Date(),
          },
        ]
      : undefined;

    const updated = await SupportModel.findByIdAndUpdate(
      id,
      {
        $set: {
          metadata,
          lastReplyAt: new Date(),
          ...(reopened ? { status, closedAt: null } : {}),
          ...(history ? { history } : {}),
        },
      },
      { returnDocument: 'after' }
    ).exec();
    if (!updated) {
      throw new AppError('Support record not found to reply', 404);
    }
    return updated;
  }

  async setStatus(
    id: string,
    input: { status: string; note?: string; changedBy: string; role: string }
  ) {
    const item = await this.findById(id);
    if (item.status === input.status) return item;
    const update: Record<string, any> = {
      $set: {
        status: input.status,
        ...(input.status === 'closed' ? { closedAt: new Date() } : { closedAt: null }),
      },
      $push: {
        history: {
          action: input.status === 'closed' ? 'closed' : 'status_changed',
          fromStatus: item.status,
          toStatus: input.status,
          changedBy: input.changedBy,
          changedAt: new Date(),
          note: input.note,
        },
      },
    };
    const updated = await SupportModel.findByIdAndUpdate(id, update, { returnDocument: 'after' }).exec();
    if (!updated) {
      throw new AppError('Support record not found to update', 404);
    }
    return updated;
  }

  async markRepliesRead(id: string): Promise<void> {
    const item = await this.findById(id);
    const metadata: Record<string, any> = { ...(item.metadata || {}) };
    if (!Array.isArray(metadata.conversation)) return;
    metadata.conversation = metadata.conversation.map((entry: Record<string, any>) =>
      entry.role === 'user' ? entry : { ...entry, readByRequester: true }
    );
    await SupportModel.findByIdAndUpdate(id, { $set: { metadata } }).exec();
  }

  async getCounters(role: 'user' | 'trainer' | 'admin', userId?: string): Promise<SupportCounters> {
    const query = role === 'admin' ? {} : { userId };
    const tickets = await SupportModel.find(query).select('status metadata').exec();
    let unreadReplies = 0;
    for (const ticket of tickets) {
      const conversation = ticket.metadata?.conversation;
      if (!Array.isArray(conversation)) continue;
      unreadReplies += conversation.filter(
        (entry: Record<string, any>) => entry.role !== 'user' && entry.readByRequester !== true
      ).length;
    }
    return {
      total: tickets.length,
      open: tickets.filter((ticket) => isOpenStatus(ticket.status)).length,
      pending: tickets.filter((ticket) => ticket.status === 'pending').length,
      closed: tickets.filter((ticket) => ticket.status === 'closed').length,
      unreadReplies: role === 'admin' ? 0 : unreadReplies,
    };
  }

  async create(data: Partial<ISupport>) {
    const payload: Record<string, any> = { ...data };
    if (!payload.ticketNumber) payload.ticketNumber = await this.generateTicketNumber();
    if (!Array.isArray(payload.history)) {
      payload.history = [
        { action: 'created', toStatus: payload.status || 'open', changedAt: new Date() },
      ];
    }
    return SupportModel.create(payload);
  }

  async update(id: string, data: Partial<ISupport>) {
    const item = await SupportModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Support record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await SupportModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Support record not found to delete', 404);
    }
    return item;
  }
}

export const supportService = new SupportService();
