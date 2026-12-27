import { Request, Response, NextFunction } from 'express';
import { workoutsService } from '../services/workouts.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated, isTrainerAssignedToClient, stripProtectedScopedFields } from '../../../utils/scoping';
import { AppError } from '../../../shared/errors/AppError';

export class WorkoutsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      const andClauses: Record<string, any>[] = [];

      const scopeClause = await applyScopedListFilter(req, query, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
        allowPlatformTemplates: true,
      });
      if (scopeClause) andClauses.push(scopeClause);

      if (req.query.status && req.query.status !== 'all') query.status = req.query.status;
      if (req.query.category && req.query.category !== 'all') {
        query['metadata.category'] = { $regex: `^${String(req.query.category).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' };
      }
      if (req.query.difficulty && req.query.difficulty !== 'all') {
        query['metadata.difficulty'] = { $regex: `^${String(req.query.difficulty).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' };
      }
      if (req.query.search) {
        andClauses.push({
          $or: [
            { name: { $regex: String(req.query.search), $options: 'i' } },
            { title: { $regex: String(req.query.search), $options: 'i' } },
            { description: { $regex: String(req.query.search), $options: 'i' } },
          ],
        });
      }

      if (andClauses.length > 0) {
        query.$and = andClauses;
      }

      const data = await workoutsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Workouts records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await workoutsService.findById(id);
      await assertScopedItemAccess(req, data, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
        allowPlatformTemplates: true,
      });
      sendSuccess(res, data, 'Workouts retrieved successfully');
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
      const data = await workoutsService.create(body);
      sendSuccess(res, data, 'Workouts created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await workoutsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: true });
      const data = await workoutsService.update(id, stripProtectedScopedFields(req, req.body));
      sendSuccess(res, data, 'Workouts updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await workoutsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: true });
      const data = await workoutsService.remove(id);
      sendSuccess(res, data, 'Workouts deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const workoutsController = new WorkoutsController();
