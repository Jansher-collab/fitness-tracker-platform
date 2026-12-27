import { Request, Response, NextFunction } from 'express';
import { rolesService } from '../services/roles.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';

export class RolesController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const data = await rolesService.findAll({}, { skip, limit });
      sendSuccess(res, data, 'Roles records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await rolesService.findById(id);
      sendSuccess(res, data, 'Roles retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await rolesService.create(req.body);
      sendSuccess(res, data, 'Roles created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await rolesService.update(id, req.body);
      sendSuccess(res, data, 'Roles updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await rolesService.remove(id);
      sendSuccess(res, data, 'Roles deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const rolesController = new RolesController();
