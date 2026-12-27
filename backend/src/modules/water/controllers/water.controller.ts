import { Request, Response, NextFunction } from 'express';
import { waterService } from '../services/water.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated, stripProtectedScopedFields } from '../../../utils/scoping';

export class WaterController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      const scopeClause = await applyScopedListFilter(req, query, {
        hasTrainerField: false,
        allowTrainerClientUserId: true,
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
      const data = await waterService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Water records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await waterService.findById(id);
      await assertScopedItemAccess(req, data, {
        hasTrainerField: false,
        allowTrainerClientUserId: true,
      });
      sendSuccess(res, data, 'Water retrieved successfully');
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
      const data = await waterService.create(body);
      sendSuccess(res, data, 'Water created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await waterService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: false });
      const data = await waterService.update(id, stripProtectedScopedFields(req, req.body));
      sendSuccess(res, data, 'Water updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await waterService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: false });
      const data = await waterService.remove(id);
      sendSuccess(res, data, 'Water deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const waterController = new WaterController();
