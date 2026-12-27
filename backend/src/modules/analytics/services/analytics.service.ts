import { AnalyticsModel } from '../models/analytics.model';
import { IAnalytics } from '../types/analytics.types';
import { AppError } from '../../../shared/errors/AppError';

export class AnalyticsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return AnalyticsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await AnalyticsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Analytics record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IAnalytics>) {
    return AnalyticsModel.create(data);
  }

  async update(id: string, data: Partial<IAnalytics>) {
    const item = await AnalyticsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Analytics record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await AnalyticsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Analytics record not found to delete', 404);
    }
    return item;
  }
}

export const analyticsService = new AnalyticsService();
