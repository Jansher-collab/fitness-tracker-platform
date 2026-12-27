import { ExercisesModel } from '../models/exercises.model';
import { IExercises } from '../types/exercises.types';
import { AppError } from '../../../shared/errors/AppError';

export class ExercisesService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return ExercisesModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await ExercisesModel.findById(id).exec();
    if (!item) {
      throw new AppError('Exercises record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IExercises>) {
    return ExercisesModel.create(data);
  }

  async update(id: string, data: Partial<IExercises>) {
    const item = await ExercisesModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Exercises record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await ExercisesModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Exercises record not found to delete', 404);
    }
    return item;
  }
}

export const exercisesService = new ExercisesService();
