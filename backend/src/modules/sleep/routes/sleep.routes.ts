import { Router } from 'express';
import { sleepController } from '../controllers/sleep.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { createSleepSchema, updateSleepSchema } from '../validators/sleep.validation';

export const sleepRouter = Router();

sleepRouter.use(authenticate);

sleepRouter.get('/', (req, res, next) => sleepController.getAll(req, res, next));
sleepRouter.get('/:id', (req, res, next) => sleepController.getById(req, res, next));
sleepRouter.post('/', validate(createSleepSchema), (req, res, next) => sleepController.create(req, res, next));
sleepRouter.patch('/:id', validate(updateSleepSchema), (req, res, next) => sleepController.update(req, res, next));
sleepRouter.delete('/:id', (req, res, next) => sleepController.remove(req, res, next));

export default sleepRouter;
