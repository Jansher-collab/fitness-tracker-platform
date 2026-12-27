import { Router } from 'express';
import { notificationsController } from '../controllers/notifications.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import { createNotificationsSchema, updateNotificationsSchema } from '../validators/notifications.validation';

export const notificationsRouter = Router();

notificationsRouter.use(authenticate);

notificationsRouter.get('/', (req, res, next) => notificationsController.getAll(req, res, next));
notificationsRouter.patch('/mark-all-read', (req, res, next) => notificationsController.markAllRead(req, res, next));
notificationsRouter.get('/:id', (req, res, next) => notificationsController.getById(req, res, next));
notificationsRouter.post('/broadcast', authenticate, requireRole('admin'), validate(createNotificationsSchema), (req, res, next) => {
  req.body = {
    ...req.body,
    metadata: { ...(req.body?.metadata || {}), isBroadcast: true },
  };
  notificationsController.create(req, res, next);
});
notificationsRouter.post('/', validate(createNotificationsSchema), (req, res, next) => notificationsController.create(req, res, next));
notificationsRouter.patch('/:id', validate(updateNotificationsSchema), (req, res, next) => notificationsController.update(req, res, next));
notificationsRouter.delete('/:id', (req, res, next) => notificationsController.remove(req, res, next));

export default notificationsRouter;
