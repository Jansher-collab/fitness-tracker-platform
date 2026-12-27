import { WorkoutsModel } from '../models/workouts.model';
import { IWorkouts } from '../types/workouts.types';
import { AppError } from '../../../shared/errors/AppError';

export class WorkoutsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return WorkoutsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await WorkoutsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Workouts record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IWorkouts>) {
    return WorkoutsModel.create(data);
  }

  async update(id: string, data: Partial<IWorkouts>) {
    const item = await WorkoutsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Workouts record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await WorkoutsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Workouts record not found to delete', 404);
    }
    return item;
  }
}

export const workoutsService = new WorkoutsService();
