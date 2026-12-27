import { Router } from 'express';
import { workoutsController } from '../controllers/workouts.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { createWorkoutsSchema, updateWorkoutsSchema } from '../validators/workouts.validation';

export const workoutsRouter = Router();

workoutsRouter.use(authenticate);

workoutsRouter.get('/', (req, res, next) => workoutsController.getAll(req, res, next));
workoutsRouter.get('/:id', (req, res, next) => workoutsController.getById(req, res, next));
workoutsRouter.post('/', validate(createWorkoutsSchema), (req, res, next) => workoutsController.create(req, res, next));
workoutsRouter.patch('/:id', validate(updateWorkoutsSchema), (req, res, next) => workoutsController.update(req, res, next));
workoutsRouter.delete('/:id', (req, res, next) => workoutsController.remove(req, res, next));

export default workoutsRouter;
