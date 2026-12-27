import { ReviewsModel } from '../models/reviews.model';
import { IReviews } from '../types/reviews.types';
import { AppError } from '../../../shared/errors/AppError';

export class ReviewsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return ReviewsModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await ReviewsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Reviews record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IReviews>) {
    return ReviewsModel.create(data);
  }

  async update(id: string, data: Partial<IReviews>) {
    const item = await ReviewsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Reviews record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await ReviewsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Reviews record not found to delete', 404);
    }
    return item;
  }
}

export const reviewsService = new ReviewsService();
