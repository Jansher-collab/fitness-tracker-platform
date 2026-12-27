import { TutorialsModel, TutorialDocument } from '../models/tutorials.model';
import { ITutorial } from '../types/tutorials.types';
import { AppError } from '../../../shared/errors/AppError';

export class TutorialsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return TutorialsModel.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip(options.skip || 0)
      .limit(options.limit || 50)
      .lean()
      .exec();
  }

  async count(query: Record<string, any> = {}) {
    return TutorialsModel.countDocuments(query).exec();
  }

  async findById(id: string): Promise<TutorialDocument> {
    const item = await TutorialsModel.findById(id).exec();
    if (!item) throw new AppError('Tutorial not found', 404);
    return item;
  }

  async create(data: Partial<ITutorial>) {
    return TutorialsModel.create(data);
  }

  async update(id: string, data: Partial<ITutorial>) {
    const item = await TutorialsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) throw new AppError('Tutorial not found to update', 404);
    return item;
  }

  async remove(id: string) {
    const item = await TutorialsModel.findByIdAndDelete(id).exec();
    if (!item) throw new AppError('Tutorial not found to delete', 404);
    return item;
  }
}

export const tutorialsService = new TutorialsService();
