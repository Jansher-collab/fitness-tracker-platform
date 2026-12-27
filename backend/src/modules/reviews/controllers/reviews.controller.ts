import { Request, Response, NextFunction } from 'express';
import { reviewsService } from '../services/reviews.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';
import { ensureAuthenticated } from '../../../utils/scoping';
import { UsersModel } from '../../users/models/users.model';

function extractTrainerReplyUpdate(rawBody: Record<string, any> = {}, existingMeta: Record<string, any> = {}) {
  const trainerReply =
    rawBody['metadata.trainerReply'] !== undefined
      ? rawBody['metadata.trainerReply']
      : rawBody.metadata?.trainerReply;
  const repliedAt =
    rawBody['metadata.repliedAt'] !== undefined
      ? rawBody['metadata.repliedAt']
      : rawBody.metadata?.repliedAt;

  if (typeof trainerReply !== 'string' || !trainerReply.trim()) {
    throw new AppError('Trainers can only update a non-empty trainerReply on their reviews', 403);
  }

  return {
    metadata: {
      ...existingMeta,
      trainerReply: trainerReply.trim(),
      repliedAt: typeof repliedAt === 'string' && repliedAt ? repliedAt : new Date().toISOString(),
    },
  };
}

function sanitizeUserReviewUpdate(rawBody: Record<string, any> = {}, existingMeta: Record<string, any> = {}) {
  const cleaned: Record<string, any> = {};
  const mergedMetadata: Record<string, any> = { ...existingMeta };

  for (const [key, value] of Object.entries(rawBody || {})) {
    if (key === 'userId' || key === 'trainerId' || key === 'adminId' || key === 'status') {
      continue;
    }
    if (key.startsWith('metadata.')) {
      const subKey = key.slice('metadata.'.length);
      if (!subKey || subKey === 'trainerReply' || subKey === 'repliedAt' || subKey === 'sessionVerified') {
        continue;
      }
      mergedMetadata[subKey] = value;
    } else if (key === 'metadata' && value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [metaKey, metaValue] of Object.entries(value)) {
        if (metaKey === 'trainerReply' || metaKey === 'repliedAt' || metaKey === 'sessionVerified') {
          continue;
        }
        mergedMetadata[metaKey] = metaValue;
      }
    } else {
      cleaned[key] = value;
    }
  }

  return {
    ...cleaned,
    metadata: mergedMetadata,
  };
}

export class ReviewsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};

      if (req.query.trainerId) {
        query.trainerId = req.query.trainerId;
      } else if (req.user && req.user.role === 'trainer') {
        query.trainerId = req.user.userId;
      }

      if (req.query.userId) query.userId = req.query.userId;
      if (!req.user || req.user.role !== 'admin') {
        query.status = { $nin: ['hidden', 'deleted'] };
      } else if (req.query.status) {
        query.status = req.query.status;
      }

      const data = await reviewsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Reviews records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await reviewsService.findById(id);
      if (
        (!req.user || req.user.role !== 'admin') &&
        ['hidden', 'deleted'].includes(String(data.status || '').toLowerCase())
      ) {
        throw new AppError('Review is not available', 404);
      }
      sendSuccess(res, data, 'Reviews retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      if (user.role === 'trainer') {
        throw new AppError('Forbidden: Trainers cannot author reviews', 403);
      }

      const body: Record<string, any> = { ...req.body };
      delete body.adminId;

      if (user.role === 'user') {
        body.userId = user.userId;
        body.status = 'approved';
        const trainerId = String(body.trainerId || body.metadata?.trainerId || '').trim();
        if (!trainerId) {
          throw new AppError('A target trainerId is required to submit a review', 400);
        }
        const approvedTrainer = await UsersModel.findOne({
          _id: trainerId,
          role: 'trainer',
          trainerStatus: 'approved',
          status: 'active',
        })
          .select('fullName name')
          .lean();
        if (!approvedTrainer) {
          throw new AppError('Selected trainer is not available for reviews', 404);
        }
        body.trainerId = trainerId;
        const reviewer = await UsersModel.findById(user.userId).select('fullName name avatar').lean();
        const meta: Record<string, any> = {
          ...(body.metadata && typeof body.metadata === 'object' ? body.metadata : {}),
        };
        delete meta.trainerReply;
        delete meta.repliedAt;
        if (meta.rating !== undefined) {
          const rating = Number(meta.rating);
          if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
            throw new AppError('Review rating must be between 1 and 5', 400);
          }
          meta.rating = Math.round(rating * 10) / 10;
        }
        meta.trainerName = meta.trainerName || (approvedTrainer as any).fullName || (approvedTrainer as any).name;
        meta.reviewerName = (reviewer as any)?.fullName || (reviewer as any)?.name || user.email;
        meta.clientName = meta.reviewerName;
        meta.date = meta.date || new Date().toISOString().slice(0, 10);
        body.metadata = meta;
      }

      const data = await reviewsService.create(body);
      sendSuccess(res, data, 'Reviews created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await reviewsService.findById(id);
      const existingMeta = (item.metadata as Record<string, any>) || {};

      let updatePayload: Record<string, any>;
      if (user.role === 'admin') {
        updatePayload = req.body;
      } else if (user.role === 'trainer') {
        const isAssignedTrainer = Boolean(item.trainerId && item.trainerId.toString() === user.userId);
        if (!isAssignedTrainer) {
          throw new AppError('Forbidden: You can only reply to reviews addressed to you', 403);
        }
        updatePayload = extractTrainerReplyUpdate(req.body || {}, existingMeta);
      } else {
        const isOwnerUser = Boolean(item.userId && item.userId.toString() === user.userId);
        if (!isOwnerUser) {
          throw new AppError('Forbidden: You do not own this record', 403);
        }
        updatePayload = sanitizeUserReviewUpdate(req.body || {}, existingMeta);
      }

      const data = await reviewsService.update(id, updatePayload);
      sendSuccess(res, data, 'Reviews updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await reviewsService.findById(id);

      if (user.role !== 'admin') {
        const isOwnerUser = Boolean(item.userId && item.userId.toString() === user.userId);
        if (!isOwnerUser) {
          throw new AppError('Forbidden: Only the review author or an administrator can delete this review', 403);
        }
      }

      const data = await reviewsService.remove(id);
      sendSuccess(res, data, 'Reviews deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const reviewsController = new ReviewsController();
