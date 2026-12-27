import { Request, Response, NextFunction } from 'express';
import { activityLogsService } from '../services/activity-logs.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';

export class ActivityLogsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      const andClauses: Record<string, any>[] = [];

      if (req.query.module && req.query.module !== 'all' && req.query.module !== 'All Modules') {
        const modRegex = { $regex: String(req.query.module), $options: 'i' };
        andClauses.push({
          $or: [{ 'metadata.module': modRegex }, { name: modRegex }, { title: modRegex }],
        });
      }

      if (req.query.status && req.query.status !== 'all') {
        query.status = req.query.status;
      }

      if (req.query.search) {
        const searchRegex = { $regex: String(req.query.search), $options: 'i' };
        andClauses.push({
          $or: [
            { name: searchRegex },
            { title: searchRegex },
            { description: searchRegex },
            { 'metadata.module': searchRegex },
            { 'metadata.actor': searchRegex },
            { 'metadata.action': searchRegex },
          ],
        });
      }

      if (andClauses.length > 0) {
        query.$and = andClauses;
      }

      const data = await activityLogsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'ActivityLogs records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await activityLogsService.findById(id);
      sendSuccess(res, data, 'ActivityLogs retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const payload = { ...req.body };
      if (req.user?.userId) {
        payload.adminId = req.user.userId;
      }
      const data = await activityLogsService.create(payload);
      sendSuccess(res, data, 'ActivityLogs created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await activityLogsService.update(id, req.body);
      sendSuccess(res, data, 'ActivityLogs updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await activityLogsService.remove(id);
      sendSuccess(res, data, 'ActivityLogs deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const activityLogsController = new ActivityLogsController();
