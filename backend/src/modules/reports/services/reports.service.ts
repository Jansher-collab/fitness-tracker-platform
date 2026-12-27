import { ReportsModel } from '../models/reports.model';
import { IReports } from '../types/reports.types';
import { AppError } from '../../../shared/errors/AppError';

export class ReportsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return ReportsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await ReportsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Reports record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IReports>) {
    return ReportsModel.create(data);
  }

  async update(id: string, data: Partial<IReports>) {
    const item = await ReportsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Reports record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await ReportsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Reports record not found to delete', 404);
    }
    return item;
  }
}

export const reportsService = new ReportsService();
