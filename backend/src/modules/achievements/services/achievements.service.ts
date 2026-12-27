import { AchievementsModel } from '../models/achievements.model';
import { IAchievements } from '../types/achievements.types';
import { AppError } from '../../../shared/errors/AppError';

export class AchievementsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return AchievementsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await AchievementsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Achievements record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IAchievements>) {
    return AchievementsModel.create(data);
  }

  async update(id: string, data: Partial<IAchievements>) {
    const item = await AchievementsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Achievements record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await AchievementsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Achievements record not found to delete', 404);
    }
    return item;
  }
}

export const achievementsService = new AchievementsService();
