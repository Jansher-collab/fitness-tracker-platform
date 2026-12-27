import { Request, Response, NextFunction } from 'express';
import { analyticsService } from '../services/analytics.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated, stripProtectedScopedFields } from '../../../utils/scoping';

export class AnalyticsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      await applyScopedListFilter(req, query, { allowTrainerClientUserId: true });
      const data = await analyticsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Analytics records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await analyticsService.findById(id);
      await assertScopedItemAccess(req, data, { allowTrainerClientUserId: true });
      sendSuccess(res, data, 'Analytics retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const body = { ...req.body };
      if (user.role !== 'admin' || !body.userId) {
        body.userId = user.userId;
      }
      const data = await analyticsService.create(body);
      sendSuccess(res, data, 'Analytics created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await analyticsService.findById(id);
      await assertScopedItemAccess(req, item);
      const data = await analyticsService.update(id, stripProtectedScopedFields(req, req.body));
      sendSuccess(res, data, 'Analytics updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await analyticsService.findById(id);
      await assertScopedItemAccess(req, item);
      const data = await analyticsService.remove(id);
      sendSuccess(res, data, 'Analytics deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const analyticsController = new AnalyticsController();
