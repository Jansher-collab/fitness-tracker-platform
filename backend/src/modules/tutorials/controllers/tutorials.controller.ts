import { Request, Response, NextFunction } from 'express';
import { tutorialsService } from '../services/tutorials.service';
import { extractYouTubeVideoId } from '../validators/tutorials.validation';
import { ITutorial } from '../types/tutorials.types';
import { AppError } from '../../../shared/errors/AppError';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isAdmin(req: Request): boolean {
  return req.user?.role === 'admin';
}

function idParam(req: Request): string {
  const raw = req.params.id;
  return Array.isArray(raw) ? raw[0] : raw;
}

function sanitizeWriteBody(req: Request): Partial<ITutorial> {
  const body = req.body || {};
  const videoId = extractYouTubeVideoId(body.videoUrl);
  if (!videoId) throw new AppError('Invalid YouTube link or video ID.', 400, true, 'INVALID_VIDEO_URL');

  const data: Partial<ITutorial> = {
    title: body.title,
    description: body.description || '',
    category: body.category,
    videoId,
    sourceUrl: videoId,
    metadata: body.metadata,
  };
  if (body.audience) data.audience = body.audience;
  if (body.status) data.status = body.status;
  return data;
}

export class TutorialsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const audience = req.query.audience === 'fitness' ? 'fitness' : 'public';
      const showAll = String(req.query.all || '') === 'true';
      const mine = String(req.query.mine || '') === 'true';
      const query: Record<string, any> = { audience };

      if (audience === 'public') {
        if (!(isAdmin(req) && showAll)) query.status = 'published';
      } else if (isAdmin(req) && showAll) {
        // Admin sees pending, approved and rejected submissions.
      } else if (req.user?.role === 'trainer' && mine) {
        query.submittedBy = req.user.userId;
      } else {
        query.status = 'approved';
      }

      if (req.query.category) {
        query.category = { $regex: `^${escapeRegex(String(req.query.category))}$`, $options: 'i' };
      }
      if (req.query.status && isAdmin(req)) query.status = String(req.query.status);
      if (req.query.search) {
        const term = escapeRegex(String(req.query.search).trim());
        query.$or = [
          { title: { $regex: term, $options: 'i' } },
          { description: { $regex: term, $options: 'i' } },
          { category: { $regex: term, $options: 'i' } },
        ];
      }

      const { skip, limit } = getPaginationOptions(req.query as any);
      const [items, total] = await Promise.all([
        tutorialsService.findAll(query, { skip, limit }),
        tutorialsService.count(query),
      ]);
      sendSuccess(res, items, 'Tutorials retrieved', 200, { total, page: Math.floor(skip / limit) + 1, limit });
    } catch (error) {
      next(error);
    }
  }

  async getPending(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query as any);
      const query = { audience: 'fitness', status: 'pending' };
      const [items, total] = await Promise.all([
        tutorialsService.findAll(query, { skip, limit }),
        tutorialsService.count(query),
      ]);
      sendSuccess(res, items, 'Pending tutorial submissions retrieved', 200, { total });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const item = await tutorialsService.findById(idParam(req));
      const visible = item.audience === 'public'
        ? item.status === 'published'
        : item.status === 'approved';
      const owner = Boolean(req.user && item.submittedBy?.toString() === req.user.userId);
      if (!isAdmin(req) && !visible && !owner) {
        throw new AppError('Tutorial not found', 404);
      }
      sendSuccess(res, item, 'Tutorial retrieved');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = sanitizeWriteBody(req);
      const role = req.user!.role;

      if (role === 'trainer') {
        // Trainers can only contribute fitness tutorials; the audience is
        // forced here so a client cannot publish public tutorials.
        data.audience = 'fitness';
        data.status = 'pending';
        data.submittedBy = req.user!.userId;
        delete data.reviewedBy;
        delete data.reviewedAt;
      } else {
        data.audience = data.audience || 'public';
        if (data.audience === 'fitness') {
          data.status = data.status === 'approved' ? 'approved' : 'pending';
        } else {
          data.status = data.status === 'unpublished' ? 'unpublished' : 'published';
        }
        data.adminId = req.user!.userId;
        data.submittedBy = undefined;
      }

      const item = await tutorialsService.create(data);
      sendSuccess(res, item, 'Tutorial created', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const existing = await tutorialsService.findById(idParam(req));
      const data = sanitizeWriteBody(req);
      if (data.audience && data.audience !== existing.audience) {
        throw new AppError('Tutorial audience cannot be changed.', 400, true, 'AUDIENCE_IMMUTABLE');
      }
      if (existing.audience === 'fitness') {
        data.status = data.status === 'approved' || data.status === 'rejected' || data.status === 'pending'
          ? data.status
          : 'pending';
      } else {
        data.status = data.status === 'unpublished' ? 'unpublished' : 'published';
      }
      data.reviewedBy = req.user!.userId as any;
      data.reviewedAt = new Date() as any;
      if (data.status !== 'rejected') data.rejectionReason = '';

      const item = await tutorialsService.update(idParam(req), data);
      sendSuccess(res, item, 'Tutorial updated');
    } catch (error) {
      next(error);
    }
  }

  async review(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const existing = await tutorialsService.findById(idParam(req));
      if (existing.audience !== 'fitness') {
        throw new AppError('Only fitness tutorial submissions can be reviewed.', 400, true, 'INVALID_REVIEW_TARGET');
      }
      const approved = req.body.decision === 'approve';
      const item = await tutorialsService.update(idParam(req), {
        status: approved ? 'approved' : 'rejected',
        rejectionReason: approved ? '' : String(req.body.reason || '').trim(),
        reviewedBy: req.user!.userId as any,
        reviewedAt: new Date() as any,
      });
      sendSuccess(res, item, approved ? 'Tutorial approved' : 'Tutorial rejected');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await tutorialsService.remove(idParam(req));
      sendSuccess(res, { id: req.params.id }, 'Tutorial deleted');
    } catch (error) {
      next(error);
    }
  }
}

export const tutorialsController = new TutorialsController();
