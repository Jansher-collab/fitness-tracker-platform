import { Router } from 'express';
import { goalsController } from '../controllers/goals.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import {
  createGoalsSchema,
  updateGoalsSchema,
  updateGoalProgressSchema,
} from '../validators/goals.validation';

export const goalsRouter = Router();

goalsRouter.use(authenticate);

goalsRouter.get('/', (req, res, next) => goalsController.getAll(req, res, next));
goalsRouter.get('/:id', (req, res, next) => goalsController.getById(req, res, next));
goalsRouter.post('/', validate(createGoalsSchema), (req, res, next) => goalsController.create(req, res, next));
goalsRouter.patch('/:id/progress', validate(updateGoalProgressSchema), (req, res, next) =>
  goalsController.updateProgress(req, res, next)
);
goalsRouter.patch('/:id', validate(updateGoalsSchema), (req, res, next) => goalsController.update(req, res, next));
goalsRouter.delete('/:id', (req, res, next) => goalsController.remove(req, res, next));

export default goalsRouter;
