import { Router } from 'express';
import { reportsController } from '../controllers/reports.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { createReportsSchema, updateReportsSchema } from '../validators/reports.validation';

export const reportsRouter = Router();

reportsRouter.use(authenticate);

reportsRouter.get('/', (req, res, next) => reportsController.getAll(req, res, next));
reportsRouter.get('/:id', (req, res, next) => reportsController.getById(req, res, next));
reportsRouter.post('/', validate(createReportsSchema), (req, res, next) => reportsController.create(req, res, next));
reportsRouter.patch('/:id', validate(updateReportsSchema), (req, res, next) => reportsController.update(req, res, next));
reportsRouter.delete('/:id', (req, res, next) => reportsController.remove(req, res, next));

export default reportsRouter;
