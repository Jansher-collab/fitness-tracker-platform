import { ChallengesModel } from '../models/challenges.model';
import { IChallenges } from '../types/challenges.types';
import { AppError } from '../../../shared/errors/AppError';

export class ChallengesService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return ChallengesModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await ChallengesModel.findById(id).exec();
    if (!item) {
      throw new AppError('Challenges record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IChallenges>) {
    return ChallengesModel.create(data);
  }

  async update(id: string, data: Partial<IChallenges>) {
    const item = await ChallengesModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Challenges record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await ChallengesModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Challenges record not found to delete', 404);
    }
    return item;
  }
}

export const challengesService = new ChallengesService();
