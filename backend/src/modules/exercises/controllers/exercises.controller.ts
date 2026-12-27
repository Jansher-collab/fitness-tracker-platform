import { Request, Response, NextFunction } from 'express';
import { exercisesService } from '../services/exercises.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';
import { ensureAuthenticated } from '../../../utils/scoping';

export class ExercisesController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};

      let scopeClause: Record<string, any> | undefined;
      if (!req.user) {
        scopeClause = {
          $or: [
            { userId: { $exists: false } },
            { userId: null },
            { 'metadata.isSharedExercise': true },
          ],
        };
      } else if (req.user.role !== 'admin') {
        scopeClause = {
          $or: [
            { userId: req.user.userId },
            { userId: { $exists: false } },
            { userId: null },
            { 'metadata.isSharedExercise': true },
          ],
        };
      }

      if (req.query.userId) {
        if (!req.user || (req.user.role !== 'admin' && String(req.query.userId) !== req.user.userId)) {
          throw new AppError('Forbidden: Cannot query exercises belonging to another user', 403);
        }
        query.userId = req.query.userId;
      }
      if (req.query.category && req.query.category !== 'all') query['metadata.category'] = req.query.category;
      if (req.query.difficulty && req.query.difficulty !== 'all') query['metadata.difficulty'] = req.query.difficulty;
      if (req.query.muscleGroup && req.query.muscleGroup !== 'all') query['metadata.muscleGroup'] = req.query.muscleGroup;

      if (req.query.status && req.query.status !== 'all') query.status = req.query.status;
      if (req.query.search) {
        const searchClause = {
          $or: [
            { name: { $regex: String(req.query.search), $options: 'i' } },
            { title: { $regex: String(req.query.search), $options: 'i' } },
            { description: { $regex: String(req.query.search), $options: 'i' } },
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

      const data = await exercisesService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Exercises records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await exercisesService.findById(id);
      if (data.userId && (!req.user || req.user.role !== 'admin')) {
        const isOwner = Boolean(req.user && data.userId.toString() === req.user.userId);
        const isShared = Boolean((data.metadata as any)?.isSharedExercise);
        if (!isOwner && !isShared) {
          throw new AppError('Forbidden: You do not have permission to access this exercise', 403);
        }
      }
      sendSuccess(res, data, 'Exercises retrieved successfully');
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
          delete body.metadata.isSharedExercise;
          delete body.metadata.isPlatformTemplate;
        }
      }
      const data = await exercisesService.create(body);
      sendSuccess(res, data, 'Exercises created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await exercisesService.findById(id);

      const body = { ...req.body };
      if (user.role !== 'admin') {
        if (!item.userId || item.userId.toString() !== user.userId) {
          throw new AppError('Forbidden: You do not own this record', 403);
        }
        delete body.userId;
        delete body.trainerId;
        delete body.adminId;
        if (body.metadata && typeof body.metadata === 'object') {
          body.metadata = { ...body.metadata };
          delete body.metadata.isSharedExercise;
          delete body.metadata.isPlatformTemplate;
        }
      }

      const data = await exercisesService.update(id, body);
      sendSuccess(res, data, 'Exercises updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await exercisesService.findById(id);

      if (user.role !== 'admin') {
        if (!item.userId || item.userId.toString() !== user.userId) {
          throw new AppError('Forbidden: You do not own this record', 403);
        }
      }

      const data = await exercisesService.remove(id);
      sendSuccess(res, data, 'Exercises deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const exercisesController = new ExercisesController();
