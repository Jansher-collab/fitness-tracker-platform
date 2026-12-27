import { PaymentsModel } from '../models/payments.model';
import { IPayments } from '../types/payments.types';
import { AppError } from '../../../shared/errors/AppError';

export class PaymentsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return PaymentsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await PaymentsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Payments record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IPayments>) {
    return PaymentsModel.create(data);
  }

  async update(id: string, data: Partial<IPayments>) {
    const item = await PaymentsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Payments record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await PaymentsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Payments record not found to delete', 404);
    }
    return item;
  }
}

export const paymentsService = new PaymentsService();
