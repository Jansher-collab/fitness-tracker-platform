import { CommunityModel } from '../models/community.model';
import { ICommunity } from '../types/community.types';
import { AppError } from '../../../shared/errors/AppError';

export class CommunityService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return CommunityModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await CommunityModel.findById(id).exec();
    if (!item) {
      throw new AppError('Community record not found', 404);
    }
    return item;
  }

  async create(data: Partial<ICommunity>) {
    return CommunityModel.create(data);
  }

  async update(id: string, data: Partial<ICommunity>) {
    const item = await CommunityModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Community record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await CommunityModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Community record not found to delete', 404);
    }
    return item;
  }
}

export const communityService = new CommunityService();
