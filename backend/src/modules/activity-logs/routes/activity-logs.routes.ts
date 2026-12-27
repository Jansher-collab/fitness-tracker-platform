import { Router } from 'express';
import { activityLogsController } from '../controllers/activity-logs.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import { createActivityLogsSchema, updateActivityLogsSchema } from '../validators/activity-logs.validation';

export const activityLogsRouter = Router();

activityLogsRouter.get('/', authenticate, requireRole('admin'), (req, res, next) => activityLogsController.getAll(req, res, next));
activityLogsRouter.get('/:id', authenticate, requireRole('admin'), (req, res, next) => activityLogsController.getById(req, res, next));
activityLogsRouter.post('/', authenticate, requireRole('admin'), validate(createActivityLogsSchema), (req, res, next) => activityLogsController.create(req, res, next));
activityLogsRouter.patch('/:id', authenticate, requireRole('admin'), validate(updateActivityLogsSchema), (req, res, next) => activityLogsController.update(req, res, next));
activityLogsRouter.delete('/:id', authenticate, requireRole('admin'), (req, res, next) => activityLogsController.remove(req, res, next));

export default activityLogsRouter;
