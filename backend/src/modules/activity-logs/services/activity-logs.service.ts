import { ActivityLogsModel } from '../models/activity-logs.model';
import { IActivityLogs } from '../types/activity-logs.types';
import { AppError } from '../../../shared/errors/AppError';

export class ActivityLogsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return ActivityLogsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await ActivityLogsModel.findById(id).exec();
    if (!item) {
      throw new AppError('ActivityLogs record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IActivityLogs>) {
    return ActivityLogsModel.create(data);
  }

  async update(id: string, data: Partial<IActivityLogs>) {
    const item = await ActivityLogsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('ActivityLogs record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await ActivityLogsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('ActivityLogs record not found to delete', 404);
    }
    return item;
  }
}

export const activityLogsService = new ActivityLogsService();
