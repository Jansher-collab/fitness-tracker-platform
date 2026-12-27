import { WaterModel } from '../models/water.model';
import { IWater } from '../types/water.types';
import { AppError } from '../../../shared/errors/AppError';

export class WaterService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return WaterModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await WaterModel.findById(id).exec();
    if (!item) {
      throw new AppError('Water record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IWater>) {
    return WaterModel.create(data);
  }

  async update(id: string, data: Partial<IWater>) {
    const item = await WaterModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Water record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await WaterModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Water record not found to delete', 404);
    }
    return item;
  }
}

export const waterService = new WaterService();
