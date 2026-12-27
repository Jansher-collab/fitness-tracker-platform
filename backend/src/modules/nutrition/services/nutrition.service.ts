import { NutritionModel } from '../models/nutrition.model';
import { INutrition } from '../types/nutrition.types';
import { AppError } from '../../../shared/errors/AppError';

export class NutritionService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return NutritionModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await NutritionModel.findById(id).exec();
    if (!item) {
      throw new AppError('Nutrition record not found', 404);
    }
    return item;
  }

  async create(data: Partial<INutrition>) {
    return NutritionModel.create(data);
  }

  async update(id: string, data: Partial<INutrition>) {
    const item = await NutritionModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Nutrition record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await NutritionModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Nutrition record not found to delete', 404);
    }
    return item;
  }
}

export const nutritionService = new NutritionService();
