import { MealsModel } from '../models/meals.model';
import { IMeals } from '../types/meals.types';
import { AppError } from '../../../shared/errors/AppError';

export class MealsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return MealsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await MealsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Meals record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IMeals>) {
    return MealsModel.create(data);
  }

  async update(id: string, data: Partial<IMeals>) {
    const item = await MealsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Meals record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await MealsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Meals record not found to delete', 404);
    }
    return item;
  }
}

export const mealsService = new MealsService();
