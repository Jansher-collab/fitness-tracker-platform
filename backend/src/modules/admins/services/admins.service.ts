import { AdminsModel } from '../models/admins.model';
import { IAdmins } from '../types/admins.types';
import { AppError } from '../../../shared/errors/AppError';

export class AdminsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return AdminsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await AdminsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Admins record not found', 404);
    }
    return item;
  }

  async create(_data: Partial<IAdmins>) {
    throw new AppError('Platform governance enforces exactly one authorized administrator account. Additional admin accounts cannot be created.', 403);
  }

  async update(id: string, data: Partial<IAdmins>) {
    const item = await AdminsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Admins record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await AdminsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Admins record not found to delete', 404);
    }
    return item;
  }
}

export const adminsService = new AdminsService();
