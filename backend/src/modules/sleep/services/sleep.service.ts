import { SleepModel } from '../models/sleep.model';
import { ISleep } from '../types/sleep.types';
import { AppError } from '../../../shared/errors/AppError';

export class SleepService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return SleepModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await SleepModel.findById(id).exec();
    if (!item) {
      throw new AppError('Sleep record not found', 404);
    }
    return item;
  }

  async create(data: Partial<ISleep>) {
    return SleepModel.create(data);
  }

  async update(id: string, data: Partial<ISleep>) {
    const item = await SleepModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Sleep record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await SleepModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Sleep record not found to delete', 404);
    }
    return item;
  }
}

export const sleepService = new SleepService();
