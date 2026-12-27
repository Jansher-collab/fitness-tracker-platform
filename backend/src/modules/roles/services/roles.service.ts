import { RolesModel } from '../models/roles.model';
import { IRoles } from '../types/roles.types';
import { AppError } from '../../../shared/errors/AppError';

export class RolesService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return RolesModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await RolesModel.findById(id).exec();
    if (!item) {
      throw new AppError('Roles record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IRoles>) {
    return RolesModel.create(data);
  }

  async update(id: string, data: Partial<IRoles>) {
    const item = await RolesModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Roles record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await RolesModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Roles record not found to delete', 404);
    }
    return item;
  }
}

export const rolesService = new RolesService();
