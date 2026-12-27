import { Router } from 'express';
import { adminsController } from '../controllers/admins.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { createAdminsSchema, updateAdminsSchema } from '../validators/admins.validation';
import { authenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';

export const adminsRouter = Router();

// Platform governance: Admin endpoints require authentication and admin role authorization
adminsRouter.use(authenticate, requireRole('admin'));

adminsRouter.get('/', (req, res, next) => adminsController.getAll(req, res, next));
adminsRouter.get('/dashboard-overview', (req, res, next) => adminsController.getDashboardOverview(req, res, next));
adminsRouter.get('/revenue-analytics', (req, res, next) => adminsController.getRevenueAnalytics(req, res, next));
adminsRouter.get('/platform-reports', (req, res, next) => adminsController.getPlatformReports(req, res, next));
adminsRouter.get('/:id', (req, res, next) => adminsController.getById(req, res, next));
adminsRouter.post('/', validate(createAdminsSchema), (req, res, next) => adminsController.create(req, res, next));
adminsRouter.patch('/:id', validate(updateAdminsSchema), (req, res, next) => adminsController.update(req, res, next));
adminsRouter.delete('/:id', (req, res, next) => adminsController.remove(req, res, next));

export default adminsRouter;
