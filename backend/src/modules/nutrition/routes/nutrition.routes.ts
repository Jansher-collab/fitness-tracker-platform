import { Router } from 'express';
import { nutritionController } from '../controllers/nutrition.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { createNutritionSchema, updateNutritionSchema } from '../validators/nutrition.validation';

export const nutritionRouter = Router();

nutritionRouter.use(authenticate);

nutritionRouter.get('/', (req, res, next) => nutritionController.getAll(req, res, next));
nutritionRouter.get('/:id', (req, res, next) => nutritionController.getById(req, res, next));
nutritionRouter.post('/', validate(createNutritionSchema), (req, res, next) => nutritionController.create(req, res, next));
nutritionRouter.patch('/:id', validate(updateNutritionSchema), (req, res, next) => nutritionController.update(req, res, next));
nutritionRouter.delete('/:id', (req, res, next) => nutritionController.remove(req, res, next));

export default nutritionRouter;
