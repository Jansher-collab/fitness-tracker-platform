import { Request, Response, NextFunction } from 'express';
import { auditLogsService } from '../services/audit-logs.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';

export class AuditLogsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const data = await auditLogsService.findAll({}, { skip, limit });
      sendSuccess(res, data, 'AuditLogs records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await auditLogsService.findById(id);
      sendSuccess(res, data, 'AuditLogs retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await auditLogsService.create(req.body);
      sendSuccess(res, data, 'AuditLogs created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await auditLogsService.update(id, req.body);
      sendSuccess(res, data, 'AuditLogs updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await auditLogsService.remove(id);
      sendSuccess(res, data, 'AuditLogs deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const auditLogsController = new AuditLogsController();
