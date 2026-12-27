import { AuditLogsModel } from '../models/audit-logs.model';
import { IAuditLogs } from '../types/audit-logs.types';
import { AppError } from '../../../shared/errors/AppError';

export class AuditLogsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return AuditLogsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await AuditLogsModel.findById(id).exec();
    if (!item) {
      throw new AppError('AuditLogs record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IAuditLogs>) {
    return AuditLogsModel.create(data);
  }

  async update(id: string, data: Partial<IAuditLogs>) {
    const item = await AuditLogsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('AuditLogs record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await AuditLogsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('AuditLogs record not found to delete', 404);
    }
    return item;
  }
}

export const auditLogsService = new AuditLogsService();
