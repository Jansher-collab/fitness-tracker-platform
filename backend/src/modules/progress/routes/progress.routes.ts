import { Router } from 'express';
import { progressController } from '../controllers/progress.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { createProgressSchema, updateProgressSchema } from '../validators/progress.validation';

export const progressRouter = Router();

progressRouter.use(authenticate);

progressRouter.get('/', (req, res, next) => progressController.getAll(req, res, next));
progressRouter.get('/:id', (req, res, next) => progressController.getById(req, res, next));
progressRouter.post('/', validate(createProgressSchema), (req, res, next) => progressController.create(req, res, next));
progressRouter.patch('/:id', validate(updateProgressSchema), (req, res, next) => progressController.update(req, res, next));
progressRouter.delete('/:id', (req, res, next) => progressController.remove(req, res, next));

export default progressRouter;
