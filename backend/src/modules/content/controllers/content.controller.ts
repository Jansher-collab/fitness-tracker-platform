import { Request, Response, NextFunction } from 'express';
import { contentService } from '../services/content.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';

export class ContentController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};

      if (req.query.category && req.query.category !== 'all') {
        query['metadata.category'] = { $regex: `^${String(req.query.category).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' };
      }
      if (!req.user || req.user.role !== 'admin') {
        query.status = { $nin: ['draft', 'archived', 'hidden', 'deleted'] };
      } else if (req.query.status && req.query.status !== 'all') {
        query.status = req.query.status;
      }
      if (req.query.search) {
        const searchRegex = { $regex: String(req.query.search), $options: 'i' };
        query.$or = [
          { name: searchRegex },
          { title: searchRegex },
          { description: searchRegex },
          { 'metadata.category': searchRegex },
          { 'metadata.author': searchRegex },
        ];
      }

      const data = await contentService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Content records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await contentService.findById(id);
      if (
        (!req.user || req.user.role !== 'admin') &&
        ['draft', 'archived', 'hidden', 'deleted'].includes(String(data.status || '').toLowerCase())
      ) {
        throw new AppError('Content item is not available', 404);
      }
      sendSuccess(res, data, 'Content retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await contentService.create(req.body);
      sendSuccess(res, data, 'Content created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await contentService.update(id, req.body);
      sendSuccess(res, data, 'Content updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await contentService.remove(id);
      sendSuccess(res, data, 'Content deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const contentController = new ContentController();
