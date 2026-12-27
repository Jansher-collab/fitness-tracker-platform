import { Router } from 'express';
import { couponsController } from '../controllers/coupons.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import { createCouponsSchema, updateCouponsSchema } from '../validators/coupons.validation';

export const couponsRouter = Router();

couponsRouter.get('/', authenticate, requireRole('admin'), (req, res, next) => couponsController.getAll(req, res, next));
couponsRouter.get('/:id', authenticate, requireRole('admin'), (req, res, next) => couponsController.getById(req, res, next));
couponsRouter.post('/', authenticate, requireRole('admin'), validate(createCouponsSchema), (req, res, next) => couponsController.create(req, res, next));
couponsRouter.patch('/:id', authenticate, requireRole('admin'), validate(updateCouponsSchema), (req, res, next) => couponsController.update(req, res, next));
couponsRouter.delete('/:id', authenticate, requireRole('admin'), (req, res, next) => couponsController.remove(req, res, next));

export default couponsRouter;
