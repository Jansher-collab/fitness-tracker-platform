import { SettingsModel } from '../models/settings.model';
import { ISettings } from '../types/settings.types';
import { AppError } from '../../../shared/errors/AppError';

export class SettingsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return SettingsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await SettingsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Settings record not found', 404);
    }
    return item;
  }

  async create(data: Partial<ISettings>) {
    return SettingsModel.create(data);
  }

  async update(id: string, data: Partial<ISettings>) {
    const item = await SettingsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Settings record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await SettingsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Settings record not found to delete', 404);
    }
    return item;
  }
}

export const settingsService = new SettingsService();
