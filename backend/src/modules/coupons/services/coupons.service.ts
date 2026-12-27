import { CouponsModel } from '../models/coupons.model';
import { ICoupons } from '../types/coupons.types';
import { AppError } from '../../../shared/errors/AppError';

export class CouponsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return CouponsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await CouponsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Coupons record not found', 404);
    }
    return item;
  }

  async create(data: Partial<ICoupons>) {
    return CouponsModel.create(data);
  }

  async update(id: string, data: Partial<ICoupons>) {
    const item = await CouponsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Coupons record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await CouponsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Coupons record not found to delete', 404);
    }
    return item;
  }
}

export const couponsService = new CouponsService();
