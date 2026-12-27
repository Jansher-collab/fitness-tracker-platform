import { ContentModel } from '../models/content.model';
import { IContent } from '../types/content.types';
import { AppError } from '../../../shared/errors/AppError';

export class ContentService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return ContentModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await ContentModel.findById(id).exec();
    if (!item) {
      throw new AppError('Content record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IContent>) {
    return ContentModel.create(data);
  }

  async update(id: string, data: Partial<IContent>) {
    const item = await ContentModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Content record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await ContentModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Content record not found to delete', 404);
    }
    return item;
  }
}

export const contentService = new ContentService();
