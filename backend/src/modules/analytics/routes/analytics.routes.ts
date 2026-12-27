import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { createAnalyticsSchema, updateAnalyticsSchema } from '../validators/analytics.validation';

export const analyticsRouter = Router();

analyticsRouter.use(authenticate);

analyticsRouter.get('/', (req, res, next) => analyticsController.getAll(req, res, next));
analyticsRouter.get('/:id', (req, res, next) => analyticsController.getById(req, res, next));
analyticsRouter.post('/', validate(createAnalyticsSchema), (req, res, next) => analyticsController.create(req, res, next));
analyticsRouter.patch('/:id', validate(updateAnalyticsSchema), (req, res, next) => analyticsController.update(req, res, next));
analyticsRouter.delete('/:id', (req, res, next) => analyticsController.remove(req, res, next));

export default analyticsRouter;
