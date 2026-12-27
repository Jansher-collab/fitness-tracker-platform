import { FoodModel } from '../models/food.model';
import { IFood } from '../types/food.types';
import { AppError } from '../../../shared/errors/AppError';

export class FoodService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return FoodModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await FoodModel.findById(id).exec();
    if (!item) {
      throw new AppError('Food record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IFood>) {
    return FoodModel.create(data);
  }

  async update(id: string, data: Partial<IFood>) {
    const item = await FoodModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Food record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await FoodModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Food record not found to delete', 404);
    }
    return item;
  }
}

export const foodService = new FoodService();
