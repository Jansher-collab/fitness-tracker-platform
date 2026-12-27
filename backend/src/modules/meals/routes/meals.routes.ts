import { Router } from 'express';
import { mealsController } from '../controllers/meals.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { createMealsSchema, updateMealsSchema } from '../validators/meals.validation';

export const mealsRouter = Router();

mealsRouter.use(authenticate);

mealsRouter.get('/', (req, res, next) => mealsController.getAll(req, res, next));
mealsRouter.get('/:id', (req, res, next) => mealsController.getById(req, res, next));
mealsRouter.post('/', validate(createMealsSchema), (req, res, next) => mealsController.create(req, res, next));
mealsRouter.patch('/:id', validate(updateMealsSchema), (req, res, next) => mealsController.update(req, res, next));
mealsRouter.delete('/:id', (req, res, next) => mealsController.remove(req, res, next));

export default mealsRouter;
