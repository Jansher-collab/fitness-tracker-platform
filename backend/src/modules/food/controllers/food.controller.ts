import { Request, Response, NextFunction } from 'express';
import { foodService } from '../services/food.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';
import { ensureAuthenticated } from '../../../utils/scoping';

function buildFoodCategoryRegex(rawCategory: string): RegExp {
  const norm = rawCategory.trim().toLowerCase();
  if (norm === 'protein' || norm === 'proteins') {
    return /^protein/i;
  }
  if (norm === 'carbohydrates' || norm === 'carbs' || norm === 'grains & breads') {
    return /^(carb|grains)/i;
  }
  if (norm === 'fats' || norm === 'snacks & healthy fats') {
    return /^(fat|snacks)/i;
  }
  if (norm === 'dairy' || norm === 'dairy & eggs') {
    return /^dairy/i;
  }
  if (norm === 'vegetable' || norm === 'vegetables') {
    return /^vegetable/i;
  }
  if (norm === 'fruit' || norm === 'fruits') {
    return /^fruit/i;
  }
  return new RegExp(`^${rawCategory.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
}

export class FoodController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};

      // The shared Admin-managed catalog is public. Owner-created custom foods
      // are only visible to their owner (or an admin) — never to unauthenticated
      // callers or other users.
      let scopeClause: Record<string, any> | undefined;
      if (!req.user) {
        scopeClause = {
          $or: [
            { userId: { $exists: false } },
            { userId: null },
            { 'metadata.isSharedFood': true },
          ],
        };
      } else if (req.user.role !== 'admin') {
        scopeClause = {
          $or: [
            { userId: req.user.userId },
            { userId: { $exists: false } },
            { userId: null },
            { 'metadata.isSharedFood': true },
          ],
        };
      }

      if (req.query.userId) {
        if (!req.user || (req.user.role !== 'admin' && String(req.query.userId) !== req.user.userId)) {
          throw new AppError('Forbidden: Cannot query foods belonging to another user', 403);
        }
        query.userId = req.query.userId;
      }
      if (req.query.category && req.query.category !== 'all') {
        query['metadata.category'] = buildFoodCategoryRegex(String(req.query.category));
      }
      if (req.query.difficulty) query['metadata.difficulty'] = req.query.difficulty;
      if (req.query.muscleGroup) query['metadata.muscleGroup'] = req.query.muscleGroup;

      if (req.query.status && req.query.status !== 'all') query.status = req.query.status;
      if (req.query.search) {
        const searchClause = {
          $or: [
            { name: { $regex: String(req.query.search), $options: 'i' } },
            { title: { $regex: String(req.query.search), $options: 'i' } },
            { description: { $regex: String(req.query.search), $options: 'i' } },
            { 'metadata.category': { $regex: String(req.query.search), $options: 'i' } },
          ],
        };
        if (scopeClause) {
          query.$and = [scopeClause, searchClause];
        } else {
          Object.assign(query, searchClause);
        }
      } else if (scopeClause) {
        Object.assign(query, scopeClause);
      }

      const data = await foodService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Food records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await foodService.findById(id);
      if (data.userId && (!req.user || req.user.role !== 'admin')) {
        const isOwner = Boolean(req.user && data.userId.toString() === req.user.userId);
        const isShared = Boolean((data.metadata as any)?.isSharedFood);
        if (!isOwner && !isShared) {
          throw new AppError('Forbidden: You do not have permission to access this food', 403);
        }
      }
      sendSuccess(res, data, 'Food retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const body = { ...req.body };
      if (user.role !== 'admin') {
        body.userId = user.userId;
        delete body.trainerId;
        delete body.adminId;
        if (body.metadata && typeof body.metadata === 'object') {
          body.metadata = { ...body.metadata };
          delete body.metadata.isSharedFood;
          delete body.metadata.isVerified;
          delete body.metadata.isPlatformTemplate;
        }
      }
      const data = await foodService.create(body);
      sendSuccess(res, data, 'Food created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const existing = await foodService.findById(id);

      const body = { ...req.body };
      if (user.role !== 'admin') {
        if (!existing.userId || existing.userId.toString() !== user.userId) {
          throw new AppError('Forbidden: You do not own this record', 403);
        }
        delete body.userId;
        delete body.trainerId;
        delete body.adminId;
        if (body.metadata && typeof body.metadata === 'object') {
          body.metadata = { ...body.metadata };
          delete body.metadata.isSharedFood;
          delete body.metadata.isVerified;
          delete body.metadata.isPlatformTemplate;
        }
      }

      const data = await foodService.update(id, body);
      sendSuccess(res, data, 'Food updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const existing = await foodService.findById(id);

      if (user.role !== 'admin') {
        if (!existing.userId || existing.userId.toString() !== user.userId) {
          throw new AppError('Forbidden: You do not own this record', 403);
        }
      }

      const data = await foodService.remove(id);
      sendSuccess(res, data, 'Food deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const foodController = new FoodController();
