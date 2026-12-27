import { PermissionsModel } from '../models/permissions.model';
import { IPermissions } from '../types/permissions.types';
import { AppError } from '../../../shared/errors/AppError';

export class PermissionsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return PermissionsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await PermissionsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Permissions record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IPermissions>) {
    return PermissionsModel.create(data);
  }

  async update(id: string, data: Partial<IPermissions>) {
    const item = await PermissionsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Permissions record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await PermissionsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Permissions record not found to delete', 404);
    }
    return item;
  }
}

export const permissionsService = new PermissionsService();
