import { TrainersModel } from '../models/trainers.model';
import { ITrainers } from '../types/trainers.types';
import { AppError } from '../../../shared/errors/AppError';

export class TrainersService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return TrainersModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await TrainersModel.findById(id).exec();
    if (!item) {
      throw new AppError('Trainers record not found', 404);
    }
    return item;
  }

  async create(data: Partial<ITrainers>) {
    return TrainersModel.create(data);
  }

  async update(id: string, data: Partial<ITrainers>) {
    const item = await TrainersModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Trainers record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await TrainersModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Trainers record not found to delete', 404);
    }
    return item;
  }
}

export const trainersService = new TrainersService();
