import { Request, Response, NextFunction } from 'express';
import { achievementsService } from '../services/achievements.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated } from '../../../utils/scoping';
import { deriveAchievementStates } from '../../../utils/achievementProgress';

export class AchievementsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const user = ensureAuthenticated(req);
      const query: Record<string, any> = {};
      const scopeClause = await applyScopedListFilter(req, query, {
        hasTrainerField: false,
        allowTrainerClientUserId: false,
        allowPlatformTemplates: true,
      });
      if (req.query.status) query.status = req.query.status;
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
      const data = await achievementsService.findAll(query, { skip, limit });
      const derived = await deriveAchievementStates(user.userId, data);
      sendSuccess(res, derived.achievements, 'Achievements records retrieved successfully', 200, {
        summary: derived.summary,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const user = ensureAuthenticated(req);
      const data = await achievementsService.findById(id);
      await assertScopedItemAccess(req, data, {
        hasTrainerField: false,
        allowTrainerClientUserId: false,
        allowPlatformTemplates: true,
      });
      const derived = await deriveAchievementStates(user.userId, [data]);
      sendSuccess(res, derived.achievements[0] || data, 'Achievements retrieved successfully', 200, {
        summary: derived.summary,
      });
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
      const data = await achievementsService.create(body);
      sendSuccess(res, data, 'Achievements created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await achievementsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: false });
      const data = await achievementsService.update(id, req.body);
      sendSuccess(res, data, 'Achievements updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await achievementsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: false });
      const data = await achievementsService.remove(id);
      sendSuccess(res, data, 'Achievements deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const achievementsController = new AchievementsController();
