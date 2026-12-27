import { NotificationsModel } from '../models/notifications.model';
import { INotifications } from '../types/notifications.types';
import { AppError } from '../../../shared/errors/AppError';

export class NotificationsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return NotificationsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await NotificationsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Notifications record not found', 404);
    }
    return item;
  }

  async create(data: Partial<INotifications>) {
    return NotificationsModel.create(data);
  }

  async update(id: string, data: Partial<INotifications>) {
    const item = await NotificationsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Notifications record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await NotificationsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Notifications record not found to delete', 404);
    }
    return item;
  }
}

export const notificationsService = new NotificationsService();
