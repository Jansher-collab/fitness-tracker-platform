import { Request, Response, NextFunction } from 'express';
import { settingsService } from '../services/settings.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';

export class SettingsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> =
        !req.user || req.user.role !== 'admin' ? { status: { $nin: ['inactive', 'hidden', 'deleted'] } } : {};
      const data = await settingsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Settings records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await settingsService.findById(id);
      if (
        (!req.user || req.user.role !== 'admin') &&
        ['inactive', 'hidden', 'deleted'].includes(String(data.status || '').toLowerCase())
      ) {
        throw new AppError('Setting is not available', 404);
      }
      sendSuccess(res, data, 'Settings retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await settingsService.create(req.body);
      sendSuccess(res, data, 'Settings created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await settingsService.update(id, req.body);
      sendSuccess(res, data, 'Settings updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await settingsService.remove(id);
      sendSuccess(res, data, 'Settings deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const settingsController = new SettingsController();
