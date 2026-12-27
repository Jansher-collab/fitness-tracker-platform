import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { progressService } from '../services/progress.service';
import { ProgressModel } from '../models/progress.model';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import {
  applyScopedListFilter,
  assertScopedItemAccess,
  ensureAuthenticated,
  isTrainerAssignedToClient,
} from '../../../utils/scoping';
import { AppError } from '../../../shared/errors/AppError';

const MEASUREMENT_FIELDS = ['weight', 'waist', 'chest', 'hips', 'biceps', 'waistCm', 'bodyFatPercentage'];

function normalizeProgressBody(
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
  // Ownership and platform-template flags are never client-controlled.
  delete metadata.isPlatformTemplate;
  delete metadata.userId;
  delete metadata.ownerId;

  if (metadata.recordType === 'measurement') {
    if (metadata.date) metadata.date = String(metadata.date).slice(0, 10);
    for (const field of MEASUREMENT_FIELDS) {
      if (metadata[field] === undefined || metadata[field] === null || metadata[field] === '') {
        continue;
      }
      const parsed = Number(metadata[field]);
      if (!Number.isFinite(parsed) || parsed < 0) {
        throw new AppError(`Invalid measurement value for ${field}.`, 400);
      }
      metadata[field] = parsed;
    }
  }

  cleaned.metadata = metadata;
  return cleaned;
}

export class ProgressController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      await applyScopedListFilter(req, query, { allowTrainerClientUserId: true });

      if (req.query.status) query.status = req.query.status;
      if (req.query.recordType) query['metadata.recordType'] = req.query.recordType;
      if (req.query.search) {
        query.$or = [
          { name: { $regex: String(req.query.search), $options: 'i' } },
          { title: { $regex: String(req.query.search), $options: 'i' } },
          { description: { $regex: String(req.query.search), $options: 'i' } },
        ];
      }

      const data = await progressService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Progress records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await progressService.findById(id);
      await assertScopedItemAccess(req, data, { allowTrainerClientUserId: true });
      sendSuccess(res, data, 'Progress retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const clean = normalizeProgressBody(req.body);

      if (user.role === 'user' || !req.body.userId) {
        clean.userId = user.userId;
      } else if (user.role === 'trainer' && req.body.userId) {
        if (String(req.body.userId) !== user.userId) {
          const assigned = await isTrainerAssignedToClient(user.userId, String(req.body.userId));
          if (!assigned) {
            throw new AppError('Forbidden: Client is not assigned to this trainer', 403);
          }
        }
        clean.userId = String(req.body.userId);
        clean.trainerId = user.userId;
      } else {
        clean.userId = String(req.body.userId);
      }
      if (user.role === 'admin' && req.body.trainerId) {
        clean.trainerId = String(req.body.trainerId);
      }

      const duplicateQuery: Record<string, any> = {
        userId: clean.userId,
        'metadata.recordType': clean.metadata.recordType,
      };
      if (clean.metadata.recordType === 'measurement' && clean.metadata.date) {
        duplicateQuery['metadata.date'] = clean.metadata.date;
      } else if (clean.metadata.recordType === 'transformation' && clean.metadata.date) {
        duplicateQuery['metadata.date'] = clean.metadata.date;
        if (clean.metadata.milestone) duplicateQuery['metadata.milestone'] = clean.metadata.milestone;
      } else {
        duplicateQuery._id = new mongoose.Types.ObjectId();
      }
      if (await ProgressModel.exists(duplicateQuery)) {
        throw new AppError('A record for this date already exists.', 409);
      }

      const data = await progressService.create(clean);
      sendSuccess(res, data, 'Progress created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await progressService.findById(id);
      await assertScopedItemAccess(req, item, { allowTrainerClientUserId: true });
      const clean = normalizeProgressBody(req.body, (item.metadata as Record<string, any>) || {});
      const data = await progressService.update(id, clean);
      sendSuccess(res, data, 'Progress updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await progressService.findById(id);
      await assertScopedItemAccess(req, item, { allowTrainerClientUserId: true });
      const data = await progressService.remove(id);
      sendSuccess(res, data, 'Progress deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const progressController = new ProgressController();
