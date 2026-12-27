import { Request, Response, NextFunction } from 'express';
import { trainersService } from '../services/trainers.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';

export class TrainersController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      if (req.query.userId) query.userId = req.query.userId;
      if (req.query.trainerId) query.trainerId = req.query.trainerId;
      if (req.query.status && req.query.status !== 'all') query.status = req.query.status;
      if (req.query.trainerStatus && req.query.trainerStatus !== 'all') {
        query['metadata.trainerStatus'] = req.query.trainerStatus;
      }

      // Non-admin callers only see approved/active coaches, except trainers inspecting their own dossier
      if (!req.user || req.user.role === 'user') {
        query.status = 'active';
      } else if (req.user.role === 'trainer') {
        const queryingOwnDossier =
          req.query.userId === req.user.userId || req.query.trainerId === req.user.userId;
        if (!queryingOwnDossier) {
          query.status = 'active';
        }
      }

      if (req.query.search) {
        query.$or = [
          { name: { $regex: String(req.query.search), $options: 'i' } },
          { title: { $regex: String(req.query.search), $options: 'i' } },
          { description: { $regex: String(req.query.search), $options: 'i' } },
          { 'metadata.specialty': { $regex: String(req.query.search), $options: 'i' } },
        ];
      }
      const data = await trainersService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Trainers records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await trainersService.findById(id);
      const isAdmin = req.user?.role === 'admin';
      const isSelfTrainer =
        req.user?.role === 'trainer' &&
        (data.userId?.toString() === req.user.userId || data.trainerId?.toString() === req.user.userId);
      if (!isAdmin && !isSelfTrainer && data.status !== 'active') {
        throw new AppError('Forbidden: Trainer dossier is not publicly active', 403);
      }
      sendSuccess(res, data, 'Trainers retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }
      if (req.user.role !== 'admin' && req.user.role !== 'trainer') {
        throw new AppError('Forbidden: Only trainers or administrators can create trainer dossiers', 403);
      }
      const body = { ...req.body };
      if (req.user.role === 'trainer') {
        body.userId = req.user.userId;
        body.trainerId = req.user.userId;
        // Trainers cannot self-approve accreditation status
        delete body.status;
        if (body.metadata && typeof body.metadata === 'object') {
          delete body.metadata.trainerStatus;
        }
      }
      const data = await trainersService.create(body);
      sendSuccess(res, data, 'Trainers created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }
      const id = req.params.id as string;
      const existing = await trainersService.findById(id);
      if (req.user.role !== 'admin') {
        const ownsRecord =
          req.user.role === 'trainer' &&
          (existing.userId?.toString() === req.user.userId ||
            existing.trainerId?.toString() === req.user.userId);
        if (!ownsRecord) {
          throw new AppError('Forbidden: You do not own this trainer dossier', 403);
        }
      }

      const updateBody = { ...req.body };
      if (req.user.role !== 'admin') {
        delete updateBody.status;
        if (updateBody.metadata && typeof updateBody.metadata === 'object') {
          delete updateBody.metadata.trainerStatus;
        }
      }

      const data = await trainersService.update(id, updateBody);
      sendSuccess(res, data, 'Trainers updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }
      const id = req.params.id as string;
      const existing = await trainersService.findById(id);
      if (req.user.role !== 'admin') {
        const ownsRecord =
          req.user.role === 'trainer' &&
          (existing.userId?.toString() === req.user.userId ||
            existing.trainerId?.toString() === req.user.userId);
        if (!ownsRecord) {
          throw new AppError('Forbidden: You do not own this trainer dossier', 403);
        }
      }
      const data = await trainersService.remove(id);
      sendSuccess(res, data, 'Trainers deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const trainersController = new TrainersController();
