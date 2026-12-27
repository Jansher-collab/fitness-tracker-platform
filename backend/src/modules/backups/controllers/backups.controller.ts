import { Request, Response, NextFunction } from 'express';
import { backupsService } from '../services/backups.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';

export class BackupsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const data = await backupsService.findAll({}, { skip, limit });
      sendSuccess(res, data, 'Backups records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await backupsService.findById(id);
      sendSuccess(res, data, 'Backups retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.body?.triggerRealSnapshot) {
        const snapshot = await backupsService.createRealSnapshot({
          triggeredBy: req.user?.email || 'Admin Console',
          label: req.body?.name,
          type: req.body?.metadata?.type || 'manual',
        });
        sendSuccess(res, snapshot, 'Database snapshot created successfully', 201);
        return;
      }
      const data = await backupsService.create(req.body);
      sendSuccess(res, data, 'Backups created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async createSnapshot(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await backupsService.createRealSnapshot({
        triggeredBy: req.user?.email || 'Admin Console',
        label: req.body?.name,
        type: req.body?.type || 'manual',
      });
      sendSuccess(res, data, 'Real MongoDB snapshot archive generated successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async download(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const { filePath, fileName } = await backupsService.resolveDownloadFile(id);
      res.download(filePath, fileName);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await backupsService.update(id, req.body);
      sendSuccess(res, data, 'Backups updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await backupsService.remove(id);
      sendSuccess(res, data, 'Backups deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const backupsController = new BackupsController();
