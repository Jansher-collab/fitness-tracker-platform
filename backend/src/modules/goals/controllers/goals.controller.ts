import { Request, Response, NextFunction } from 'express';
import { goalsService } from '../services/goals.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated } from '../../../utils/scoping';
import { AppError } from '../../../shared/errors/AppError';
import { deriveGoalMetadata } from '../../../utils/goalProgress';

function localDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeGoalBody(
  rawBody: Record<string, any> = {},
  existingMetadata: Record<string, any> = {}
): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const key of ['name', 'title', 'description', 'status']) {
    if (rawBody[key] !== undefined) cleaned[key] = rawBody[key];
  }

  const metadata: Record<string, any> = {
    ...(existingMetadata && typeof existingMetadata === 'object' ? existingMetadata : {}),
    ...(rawBody.metadata && typeof rawBody.metadata === 'object' ? rawBody.metadata : {}),
  };
  delete metadata.isPlatformTemplate;
  delete metadata.userId;
  delete metadata.ownerId;

  const derived = deriveGoalMetadata(metadata, {});
  derived.history = Array.isArray(metadata.history) ? metadata.history : [];
  cleaned.metadata = derived;
  if (derived.completed && cleaned.status !== 'paused') cleaned.status = 'completed';
  return cleaned;
}

export class GoalsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      const scopeClause = await applyScopedListFilter(req, query, {
        hasTrainerField: false,
        allowTrainerClientUserId: false,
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
      const data = await goalsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Goals records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await goalsService.findById(id);
      await assertScopedItemAccess(req, data, {
        hasTrainerField: false,
        allowTrainerClientUserId: false,
      });
      sendSuccess(res, data, 'Goals retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const clean = normalizeGoalBody(req.body, {});
      if (user.role !== 'admin' || !req.body.userId) {
        clean.userId = user.userId;
      } else {
        clean.userId = String(req.body.userId);
      }
      const data = await goalsService.create(clean);
      sendSuccess(res, data, 'Goals created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await goalsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: false });
      const clean = normalizeGoalBody(req.body, (item.metadata as Record<string, any>) || {});
      const data = await goalsService.update(id, clean);
      sendSuccess(res, data, 'Goals updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /** Appends a progress entry to the goal history and recomputes derived fields. */
  async updateProgress(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await goalsService.findById(id);
      await assertScopedItemAccess(req, item, {
        hasTrainerField: false,
        allowTrainerClientUserId: false,
      });

      const rawValue = req.body?.value;
      const value = typeof rawValue === 'number' ? rawValue : Number(rawValue);
      if (rawValue === undefined || rawValue === null || !Number.isFinite(value) || value < 0) {
        throw new AppError('A valid non-negative progress value is required.', 400);
      }

      const existing: Record<string, any> = (item.metadata as Record<string, any>) || {};
      const history = Array.isArray(existing.history) ? [...existing.history] : [];
      const date = req.body?.date ? String(req.body.date).slice(0, 10) : localDateKey();
      const note = req.body?.note ? String(req.body.note).trim() : '';
      const duplicate = history.some(
        (entry) =>
          String(entry?.date) === date &&
          Number(entry?.value) === value &&
          String(entry?.note || '') === note
      );
      if (!duplicate) {
        history.push({
          date,
          value,
          note,
          recordedAt: new Date().toISOString(),
        });
      }

      const metadata = deriveGoalMetadata(
        { ...existing, currentValue: value, history },
        existing
      );
      const status = metadata.completed
        ? 'completed'
        : item.status === 'paused'
          ? 'paused'
          : 'active';
      const data = await goalsService.update(id, { status, metadata });
      sendSuccess(res, data, 'Goal progress updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await goalsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: false });
      const data = await goalsService.remove(id);
      sendSuccess(res, data, 'Goals deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const goalsController = new GoalsController();
