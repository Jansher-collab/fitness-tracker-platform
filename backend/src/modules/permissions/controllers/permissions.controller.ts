import { Request, Response, NextFunction } from 'express';
import { permissionsService } from '../services/permissions.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';

export class PermissionsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const data = await permissionsService.findAll({}, { skip, limit });
      sendSuccess(res, data, 'Permissions records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await permissionsService.findById(id);
      sendSuccess(res, data, 'Permissions retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await permissionsService.create(req.body);
      sendSuccess(res, data, 'Permissions created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await permissionsService.update(id, req.body);
      sendSuccess(res, data, 'Permissions updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await permissionsService.remove(id);
      sendSuccess(res, data, 'Permissions deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const permissionsController = new PermissionsController();
