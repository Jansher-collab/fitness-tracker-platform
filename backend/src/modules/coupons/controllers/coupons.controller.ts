import { Request, Response, NextFunction } from 'express';
import { couponsService } from '../services/coupons.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';

export class CouponsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const data = await couponsService.findAll({}, { skip, limit });
      sendSuccess(res, data, 'Coupons records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await couponsService.findById(id);
      sendSuccess(res, data, 'Coupons retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await couponsService.create(req.body);
      sendSuccess(res, data, 'Coupons created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await couponsService.update(id, req.body);
      sendSuccess(res, data, 'Coupons updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await couponsService.remove(id);
      sendSuccess(res, data, 'Coupons deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const couponsController = new CouponsController();
