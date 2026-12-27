import { SearchModel } from '../models/search.model';
import { ISearch } from '../types/search.types';
import { AppError } from '../../../shared/errors/AppError';

export class SearchService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return SearchModel.find(query).sort({ createdAt: -1, _id: -1 }).skip(options.skip || 0).limit(options.limit || 20).exec();
  }

  async findById(id: string) {
    const item = await SearchModel.findById(id).exec();
    if (!item) {
      throw new AppError('Search record not found', 404);
    }
    return item;
  }

  async create(data: Partial<ISearch>) {
    return SearchModel.create(data);
  }

  async update(id: string, data: Partial<ISearch>) {
    const item = await SearchModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Search record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await SearchModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Search record not found to delete', 404);
    }
    return item;
  }
}

export const searchService = new SearchService();
