import { UsersModel } from '../models/users.model';
import { IUsers } from '../types/users.types';
import { AppError } from '../../../shared/errors/AppError';

export class UsersService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return UsersModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await UsersModel.findById(id).exec();
    if (!item) {
      throw new AppError('Users record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IUsers>) {
    return UsersModel.create(data);
  }

  async update(id: string, data: Partial<IUsers>) {
    const item = await UsersModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Users record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await UsersModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Users record not found to delete', 404);
    }
    return item;
  }
}

export const usersService = new UsersService();
