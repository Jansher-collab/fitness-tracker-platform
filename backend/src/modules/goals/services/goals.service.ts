import { GoalsModel } from '../models/goals.model';
import { IGoals } from '../types/goals.types';
import { AppError } from '../../../shared/errors/AppError';

export class GoalsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return GoalsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await GoalsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Goals record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IGoals>) {
    return GoalsModel.create(data);
  }

  async update(id: string, data: Partial<IGoals>) {
    const item = await GoalsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Goals record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await GoalsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Goals record not found to delete', 404);
    }
    return item;
  }
}

export const goalsService = new GoalsService();
