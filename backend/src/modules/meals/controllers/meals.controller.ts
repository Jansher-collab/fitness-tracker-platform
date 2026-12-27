import { Request, Response, NextFunction } from 'express';
import { mealsService } from '../services/meals.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated, isTrainerAssignedToClient, stripProtectedScopedFields } from '../../../utils/scoping';
import { AppError } from '../../../shared/errors/AppError';

export class MealsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      const andClauses: Record<string, any>[] = [];

      const scopeClause = await applyScopedListFilter(req, query, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });
      if (scopeClause) andClauses.push(scopeClause);

      if (req.query.status) query.status = req.query.status;
      if (req.query.search) {
        andClauses.push({
          $or: [
            { name: { $regex: String(req.query.search), $options: 'i' } },
            { title: { $regex: String(req.query.search), $options: 'i' } },
            { description: { $regex: String(req.query.search), $options: 'i' } },
          ],
        });
      }
      if (andClauses.length > 0) query.$and = andClauses;

      const data = await mealsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Meals records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await mealsService.findById(id);
      await assertScopedItemAccess(req, data, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });
      sendSuccess(res, data, 'Meals retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const body = { ...req.body };
      if (user.role === 'trainer') {
        body.trainerId = user.userId;
        if (!body.userId) {
          body.userId = user.userId;
        } else if (String(body.userId) !== user.userId) {
          const assigned = await isTrainerAssignedToClient(user.userId, String(body.userId));
          if (!assigned) {
            throw new AppError('Forbidden: Client is not assigned to this trainer', 403);
          }
        }
      } else if (user.role === 'user') {
        body.userId = user.userId;
        delete body.trainerId;
        delete body.adminId;
        if (body.metadata && typeof body.metadata === 'object') {
          body.metadata = { ...body.metadata };
          delete body.metadata.isPlatformTemplate;
        }
      }
      if (user.role === 'trainer') {
        delete body.adminId;
        if (body.metadata && typeof body.metadata === 'object') {
          body.metadata = { ...body.metadata };
          delete body.metadata.isPlatformTemplate;
        }
      }
      const data = await mealsService.create(body);
      sendSuccess(res, data, 'Meals created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await mealsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: true });
      const data = await mealsService.update(id, stripProtectedScopedFields(req, req.body));
      sendSuccess(res, data, 'Meals updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await mealsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: true });
      const data = await mealsService.remove(id);
      sendSuccess(res, data, 'Meals deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const mealsController = new MealsController();
