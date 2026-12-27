import { SubscriptionsModel } from '../models/subscriptions.model';
import { ISubscriptions } from '../types/subscriptions.types';
import { AppError } from '../../../shared/errors/AppError';

export class SubscriptionsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return SubscriptionsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await SubscriptionsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Subscriptions record not found', 404);
    }
    return item;
  }

  async create(data: Partial<ISubscriptions>) {
    return SubscriptionsModel.create(data);
  }

  async updateMany(filter: Record<string, any>, update: Record<string, any>) {
    return SubscriptionsModel.updateMany(filter, update).exec();
  }

  async update(id: string, data: Partial<ISubscriptions>) {
    const item = await SubscriptionsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Subscriptions record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await SubscriptionsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Subscriptions record not found to delete', 404);
    }
    return item;
  }
}

export const subscriptionsService = new SubscriptionsService();
