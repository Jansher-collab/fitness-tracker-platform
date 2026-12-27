import { ProgressModel } from '../models/progress.model';
import { IProgress } from '../types/progress.types';
import { AppError } from '../../../shared/errors/AppError';

export class ProgressService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return ProgressModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await ProgressModel.findById(id).exec();
    if (!item) {
      throw new AppError('Progress record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IProgress>) {
    return ProgressModel.create(data);
  }

  async update(id: string, data: Partial<IProgress>) {
    const item = await ProgressModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Progress record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await ProgressModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Progress record not found to delete', 404);
    }
    return item;
  }
}

export const progressService = new ProgressService();
