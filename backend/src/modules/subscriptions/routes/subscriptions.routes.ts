import { NextFunction, Request, Response, Router } from 'express';
import { subscriptionsController } from '../controllers/subscriptions.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate, optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import { createSubscriptionsSchema, updateSubscriptionsSchema } from '../validators/subscriptions.validation';

export const subscriptionsRouter = Router();

/** Catalog tier writes are admin-only; personal membership writes remain scoped by the controller. */
const requireAdminForCatalogWrite = (req: Request, res: Response, next: NextFunction): void => {
  const meta = req.body?.metadata || {};
  const isCatalogWrite = Boolean(meta.isTierDefinition || meta.isPlanCatalog);
  if (isCatalogWrite) {
    requireRole('admin')(req, res, next);
    return;
  }
  next();
};

subscriptionsRouter.get('/', optionalAuthenticate, (req, res, next) => subscriptionsController.getAll(req, res, next));
subscriptionsRouter.post('/:id/subscribe', authenticate, (req, res, next) => subscriptionsController.subscribe(req, res, next));
subscriptionsRouter.get('/:id', optionalAuthenticate, (req, res, next) => subscriptionsController.getById(req, res, next));
subscriptionsRouter.post('/', authenticate, requireAdminForCatalogWrite, validate(createSubscriptionsSchema), (req, res, next) => subscriptionsController.create(req, res, next));
subscriptionsRouter.patch('/:id', authenticate, requireAdminForCatalogWrite, validate(updateSubscriptionsSchema), (req, res, next) => subscriptionsController.update(req, res, next));
subscriptionsRouter.delete('/:id', authenticate, requireAdminForCatalogWrite, (req, res, next) => subscriptionsController.remove(req, res, next));

export default subscriptionsRouter;
